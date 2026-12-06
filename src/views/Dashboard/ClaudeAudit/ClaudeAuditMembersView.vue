<script setup lang="ts">
import { PhArrowSquareOut, PhClock, PhLinkSimple, PhPencilSimple, PhUsers } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import ProgressBar from 'primevue/progressbar'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import ClaudeChatInspectorDialog from '@/components/domain/claude-audit/ClaudeChatInspectorDialog.vue'
import ClaudeMemberSeatDialog from '@/components/domain/claude-audit/ClaudeMemberSeatDialog.vue'
import ClaudeRiskTag from '@/components/domain/claude-audit/ClaudeRiskTag.vue'
import {
  useClaudeAuditConversationsQuery,
  useClaudeAuditOverviewQuery,
} from '@/composables/claude-audit/useClaudeAuditQueries'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { formatDate, formatDateTime } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import type { ClaudeMember } from '@/types/claude-audit'

usePageHeader('Member & Langganan Seat', 'Skor penggunaan per member, Fair-Use kuota token, dan integrasi pembayaran seat klien')

const router = useRouter()
const { can } = usePermission()
const canWrite = computed(() => can('finance.write'))

const overviewQuery = useClaudeAuditOverviewQuery()
const members = computed(() => overviewQuery.data.value?.members ?? [])
const seatBilling = computed(() => overviewQuery.data.value?.seat_billing)
const rules = computed(() => overviewQuery.data.value?.rules)

const effectiveQuotaPct = computed(() => {
  const configured = rules.value?.heavy_quota_share_pct ?? 45
  const activeCount = seatBilling.value?.active_members_count ?? members.value.length
  if (activeCount < 2) return configured
  const fairFloor = Math.min(85, Math.floor(100 / activeCount) + 20)
  return Math.max(configured, fairFloor)
})
const minQuotaTokens = computed(() => rules.value?.heavy_min_tokens ?? 20000)

function highQuotaTooltip(m: ClaudeMember): string {
  return `Memakai ${m.quota_share_pct}% kuota tim (~${m.estimated_tokens.toLocaleString('id-ID')} token), melewati batas Fair-Use ≥ ${effectiveQuotaPct.value}% & ≥ ${minQuotaTokens.value.toLocaleString('id-ID')} token. Ini indikator pemakaian tinggi, bukan pelanggaran keamanan chat.`
}

const selectedUuid = ref<string>('')
const editingMember = ref<ClaudeMember | null>(null)
const inspectedConvUuid = ref<string | null>(null)

watch(
  members,
  (list) => {
    if (list.length > 0 && !list.some((m) => m.account_uuid === selectedUuid.value)) {
      selectedUuid.value = list[0]!.account_uuid
    }
  },
  { immediate: true },
)

const focusedMember = computed(() => members.value.find((m) => m.account_uuid === selectedUuid.value) ?? null)

const memberConvsQuery = useClaudeAuditConversationsQuery(() => ({
  member_uuid: selectedUuid.value || 'NONE',
  page: 1,
  limit: 12,
}))

const maxMemberHour = computed(() => {
  const hrs = focusedMember.value?.hourly_prompts ?? []
  return Math.max(1, ...hrs)
})

function memberHourPct(cnt: number): number {
  if (cnt === 0) return 8
  return Math.max(20, Math.round((cnt / maxMemberHour.value) * 100))
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div v-if="overviewQuery.isLoading.value" class="grid gap-4 md:grid-cols-4">
      <Skeleton v-for="n in 4" :key="n" height="6rem" />
    </div>

    <Card v-else-if="members.length === 0">
      <template #content>
        <div class="flex flex-col items-center gap-3 py-10 text-center">
          <PhUsers class="size-8 text-tertiary" aria-hidden="true" />
          <p class="text-body text-secondary">Belum ada direktori member yang diimpor pada workspace ini.</p>
          <Button label="Buka Halaman Impor" @click="router.push('/dashboard/claude-audit/settings')" />
        </div>
      </template>
    </Card>

    <template v-else>
      <div v-if="seatBilling" class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <template #content>
            <p class="text-caption font-semibold uppercase tracking-wider text-tertiary">Member Organisasi Aktif</p>
            <p class="num mt-1 font-mono text-stat text-ink">{{ seatBilling.active_members_count }}</p>
            <p class="mt-1 text-caption text-secondary">
              {{ seatBilling.linked_count }} tertaut · {{ seatBilling.unlinked_count }} belum tertaut
            </p>
          </template>
        </Card>

        <Card>
          <template #content>
            <p class="text-caption font-semibold uppercase tracking-wider text-tertiary">Nilai Seat Aktif / Siklus</p>
            <p class="num mt-1 font-mono text-h1 font-semibold text-ink">
              {{ formatRupiah(seatBilling.monthly_seat_revenue) }}
            </p>
            <p class="mt-1 text-caption text-secondary">Dari langganan klien berstatus aktif</p>
          </template>
        </Card>

        <Card>
          <template #content>
            <p class="text-caption font-semibold uppercase tracking-wider text-tertiary">Tunggakan Seat Aktif</p>
            <p class="num mt-1 font-mono text-h1 font-semibold text-expense">
              {{ formatRupiah(seatBilling.unpaid_seat_total) }}
            </p>
            <p class="mt-1 text-caption text-secondary">{{ seatBilling.overdue_active_count }} member nunggak masih aktif</p>
          </template>
        </Card>

        <Card>
          <template #content>
            <p class="text-caption font-semibold uppercase tracking-wider text-tertiary">Akumulasi Seat Lunas</p>
            <p class="num mt-1 font-mono text-h1 font-semibold text-income">
              {{ formatRupiah(seatBilling.collected_seat_total) }}
            </p>
            <p class="mt-1 text-caption text-secondary">Total pembayaran seat tercatat di Serein</p>
          </template>
        </Card>
      </div>

      <div class="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div class="flex flex-col gap-3 lg:col-span-5">
          <div
            v-for="m in members"
            :key="m.account_uuid"
            :class="[
              'flex flex-col gap-2.5 rounded-card border p-4 transition-colors',
              m.account_uuid === selectedUuid
                ? 'border-border-strong bg-surface-muted shadow-xs'
                : 'border-border bg-surface hover:bg-surface-muted',
            ]"
          >
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="truncate text-body font-semibold text-ink">{{ m.display_name }}</span>
                  <Tag
                    v-if="m.is_heavy_abuser"
                    v-tooltip.top="highQuotaTooltip(m)"
                    severity="warn"
                    value="Kuota Tinggi"
                  />
                </div>
                <p class="truncate text-caption text-tertiary">{{ m.display_email }}</p>
              </div>
              <ClaudeRiskTag :seat-status="m.seat_status" />
            </div>

            <ProgressBar :value="m.quota_share_pct" :show-value="false" aria-label="Porsi pemakaian token" />

            <div class="flex flex-wrap items-center justify-between gap-2 text-caption text-secondary">
              <span class="num font-mono">
                {{ m.quota_share_pct }}% kuota · {{ m.total_prompts }} prompt · {{ m.active_hours_count }}/24h
              </span>
              <span class="num font-mono">
                <strong class="text-expense">{{ m.danger_count }}D</strong> ·
                <strong class="text-warning">{{ m.warning_count }}W</strong>
              </span>
            </div>

            <div class="flex items-center justify-end gap-2 border-t border-border pt-2.5">
              <Button
                v-if="canWrite"
                size="small"
                severity="secondary"
                text
                label="Atur Seat"
                @click="editingMember = m"
              >
                <template #icon><PhPencilSimple class="size-3.5" aria-hidden="true" /></template>
              </Button>
              <Button
                size="small"
                :severity="m.account_uuid === selectedUuid ? 'contrast' : 'secondary'"
                :outlined="m.account_uuid !== selectedUuid"
                label="Detail Member"
                @click="selectedUuid = m.account_uuid"
              />
            </div>
          </div>
        </div>

        <div v-if="focusedMember" class="flex flex-col gap-4 lg:col-span-7">
          <Card>
            <template #title>
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <h2 class="text-h1 font-semibold text-ink">{{ focusedMember.display_name }}</h2>
                    <ClaudeRiskTag :seat-status="focusedMember.seat_status" />
                    <Tag
                      v-if="focusedMember.is_heavy_abuser"
                      v-tooltip.top="highQuotaTooltip(focusedMember)"
                      severity="warn"
                      value="Kuota Tinggi"
                    />
                    <Tag v-if="focusedMember.auto_matched_sub" severity="info" value="Cocok Otomatis" />
                  </div>
                  <p class="mt-0.5 font-mono text-caption text-tertiary">
                    {{ focusedMember.display_email }} · UUID {{ focusedMember.account_uuid }}
                  </p>
                </div>

                <div class="flex flex-wrap items-center gap-2">
                  <Button
                    v-if="canWrite"
                    size="small"
                    severity="secondary"
                    outlined
                    label="Ubah & Tautkan Seat"
                    @click="editingMember = focusedMember"
                  >
                    <template #icon><PhLinkSimple class="size-3.5" aria-hidden="true" /></template>
                  </Button>
                  <Button
                    size="small"
                    label="Buka di Log Chat"
                    @click="router.push({ path: '/dashboard/claude-audit/conversations', query: { member: focusedMember.account_uuid } })"
                  >
                    <template #icon><PhArrowSquareOut class="size-3.5" aria-hidden="true" /></template>
                  </Button>
                </div>
              </div>
            </template>

            <template #content>
              <div class="flex flex-col gap-4">
                <div class="rounded-control border border-border bg-surface-muted p-3.5">
                  <template v-if="focusedMember.subscription_id">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p class="text-label font-semibold text-ink">
                          {{ focusedMember.subscription_client }} · {{ focusedMember.subscription_name }}
                        </p>
                        <p class="text-caption text-secondary">
                          Tagihan berikutnya: {{ formatDate(focusedMember.next_due_on) }}
                        </p>
                      </div>
                      <div class="text-right">
                        <p class="num font-mono text-body font-semibold text-ink">
                          {{ formatRupiah(focusedMember.subscription_amount) }} / siklus
                        </p>
                        <p v-if="focusedMember.unpaid_amount > 0" class="num font-mono text-caption text-expense">
                          Tunggakan {{ formatRupiah(focusedMember.unpaid_amount) }} ({{ focusedMember.unpaid_count }} periode)
                        </p>
                        <p v-else class="num font-mono text-caption text-income">
                          Total terbayar {{ formatRupiah(focusedMember.paid_total) }}
                        </p>
                      </div>
                    </div>
                  </template>
                  <div v-else class="flex flex-wrap items-center justify-between gap-2 text-caption text-secondary">
                    <span>Akun Claude ini belum ditautkan ke catatan Langganan Klien di Serein.</span>
                    <Button
                      v-if="canWrite"
                      size="small"
                      severity="secondary"
                      outlined
                      label="Tautkan Sekarang"
                      @click="editingMember = focusedMember"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div class="rounded-control border border-border p-3">
                    <span class="text-caption text-tertiary">Percakapan</span>
                    <p class="num mt-0.5 font-mono text-h2 text-ink">{{ focusedMember.conversations_count }}</p>
                  </div>
                  <div class="rounded-control border border-border p-3">
                    <span class="text-caption text-tertiary">Total Prompt</span>
                    <p class="num mt-0.5 font-mono text-h2 text-ink">{{ focusedMember.total_prompts }}</p>
                  </div>
                  <div class="rounded-control border border-border p-3">
                    <span class="text-caption text-tertiary">Estimasi Token</span>
                    <p class="num mt-0.5 font-mono text-h2 text-ink">
                      {{ focusedMember.estimated_tokens.toLocaleString('id-ID') }}
                    </p>
                  </div>
                  <div class="rounded-control border border-border p-3">
                    <span class="text-caption text-tertiary">Insiden Risiko</span>
                    <p class="num mt-0.5 font-mono text-h2 text-ink">
                      {{ focusedMember.danger_count }}D / {{ focusedMember.warning_count }}W
                    </p>
                  </div>
                </div>

                <div class="border-t border-border pt-3">
                  <div class="mb-2 flex items-center gap-1.5 text-caption text-secondary">
                    <PhClock class="size-3.5 text-tertiary" aria-hidden="true" />
                    <span>Jam Aktif {{ focusedMember.display_name }} (00:00 – 23:00 WIB)</span>
                  </div>
                  <div class="grid h-16 grid-cols-12 items-end gap-1 pt-1 sm:grid-cols-24">
                    <div
                      v-for="(cnt, hr) in focusedMember.hourly_prompts"
                      :key="hr"
                      v-tooltip.top="`${String(hr).padStart(2, '0')}:00 WIB · ${cnt} prompt`"
                      class="flex h-full flex-col items-center justify-end gap-1"
                    >
                      <div
                        :style="{ height: `${memberHourPct(cnt)}%` }"
                        :class="['w-full rounded-chip', cnt > 0 ? 'bg-accent' : 'bg-surface-sunken']"
                      />
                      <span class="num font-mono text-caption text-tertiary">{{ String(hr).padStart(2, '0') }}</span>
                    </div>
                  </div>
                </div>

                <p v-if="focusedMember.notes" class="rounded-control border border-border bg-canvas px-3 py-2 text-caption text-secondary">
                  <strong class="text-ink">Catatan Owner:</strong> {{ focusedMember.notes }}
                </p>
              </div>
            </template>
          </Card>

          <Card>
            <template #title>
              <h3 class="text-h2 font-semibold text-ink">Riwayat Percakapan Terbaru {{ focusedMember.display_name }}</h3>
            </template>
            <template #content>
              <div v-if="(memberConvsQuery.data.value?.data.length ?? 0) === 0" class="py-6 text-center text-label text-tertiary">
                Member ini belum memiliki percakapan pada ekspor yang dimuat.
              </div>
              <div v-else class="flex flex-col divide-y divide-border">
                <div
                  v-for="c in memberConvsQuery.data.value?.data"
                  :key="c.conv_uuid"
                  class="flex items-center justify-between gap-3 py-3"
                >
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2">
                      <ClaudeRiskTag :risk="c.risk_level" />
                      <span class="truncate font-medium text-ink">{{ c.name }}</span>
                    </div>
                    <p class="mt-0.5 truncate text-caption text-secondary">
                      {{ c.first_human_preview || `${c.message_count} pesan` }}
                    </p>
                  </div>
                  <div class="flex shrink-0 items-center gap-2">
                    <span class="num hidden font-mono text-caption text-tertiary sm:inline">
                      {{ formatDateTime(c.updated_at) }}
                    </span>
                    <Button
                      size="small"
                      severity="secondary"
                      outlined
                      label="Inspeksi"
                      @click="inspectedConvUuid = c.conv_uuid"
                    />
                  </div>
                </div>
              </div>
            </template>
          </Card>
        </div>
      </div>
    </template>

    <ClaudeMemberSeatDialog v-model:member="editingMember" />
    <ClaudeChatInspectorDialog v-model:conv-uuid="inspectedConvUuid" />
  </div>
</template>
