<script setup lang="ts">
import {
  PhArrowRight,
  PhClock,
  PhCopy,
  PhDatabase,
  PhFileArchive,
  PhFire,
  PhShieldCheck,
  PhShieldWarning,
  PhSparkle,
  PhUploadSimple,
  PhUsers,
  PhWarning,
} from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Message from 'primevue/message'
import ProgressBar from 'primevue/progressbar'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import ClaudeChatInspectorDialog from '@/components/domain/claude-audit/ClaudeChatInspectorDialog.vue'
import ClaudeDateTimeRangeBar from '@/components/domain/claude-audit/ClaudeDateTimeRangeBar.vue'
import ClaudeRiskTag from '@/components/domain/claude-audit/ClaudeRiskTag.vue'
import { useLoadClaudeDemoMutation } from '@/composables/claude-audit/useClaudeAuditMutations'
import { useClaudeAuditOverviewQuery } from '@/composables/claude-audit/useClaudeAuditQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { formatRelativeTime } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import type { ClaudeConversationItem, ClaudeHourBucket, ClaudeMember } from '@/types/claude-audit'

usePageHeader('Audit AI', 'Keamanan organisasi Claude Team, beban kuota member, dan sinkronisasi seat klien')

const router = useRouter()
const toast = useAppToast()
const { can } = usePermission()
const canWrite = computed(() => can('finance.write'))

const fromIso = ref<string | undefined>(undefined)
const toIso = ref<string | undefined>(undefined)

const overviewQuery = useClaudeAuditOverviewQuery(() => ({
  from: fromIso.value,
  to: toIso.value,
}))
const demoMut = useLoadClaudeDemoMutation()

const inspectedUuid = ref<string | null>(null)
const data = computed(() => overviewQuery.data.value)

const effectiveQuotaPct = computed(() => {
  const configured = data.value?.rules.heavy_quota_share_pct ?? 45
  const activeCount = data.value?.seat_billing.active_members_count ?? data.value?.members.length ?? 0
  if (activeCount < 2) return configured
  const fairFloor = Math.min(85, Math.floor(100 / activeCount) + 20)
  return Math.max(configured, fairFloor)
})
const minQuotaTokens = computed(() => data.value?.rules.heavy_min_tokens ?? 20000)

function highQuotaTooltip(m: ClaudeMember): string {
  return `Memakai ${m.quota_share_pct}% kuota tim (~${m.estimated_tokens.toLocaleString('id-ID')} token), melewati batas Fair-Use ≥ ${effectiveQuotaPct.value}% & ≥ ${minQuotaTokens.value.toLocaleString('id-ID')} token. Ini indikator pemakaian tinggi, bukan pelanggaran keamanan chat.`
}

const maxHourTotal = computed(() => {
  const buckets = data.value?.hourly_histogram ?? []
  return Math.max(1, ...buckets.map((b) => b.total))
})

function barHeightPct(bucket: ClaudeHourBucket): number {
  if (bucket.total === 0) return 6
  return Math.max(16, Math.round((bucket.total / maxHourTotal.value) * 100))
}

function barColorClass(bucket: ClaudeHourBucket): string {
  if (bucket.total === 0) return 'bg-surface-sunken'
  if (bucket.danger > 0) return 'bg-expense'
  if (bucket.warning > 0) return 'bg-warning'
  return 'bg-income'
}

function shieldSeverity(score: number): 'success' | 'warn' | 'danger' {
  if (score >= 80) return 'success'
  if (score >= 55) return 'warn'
  return 'danger'
}

async function handleLoadDemo() {
  try {
    const res = await demoMut.mutateAsync()
    toast.success(`Data contoh dimuat (${res.conversations_count} percakapan dianalisis)`)
  } catch (err) {
    toast.error('Gagal memuat data contoh', err instanceof Error ? err.message : undefined)
  }
}

async function copyAlertEvidence(item: ClaudeConversationItem) {
  const finding = item.findings.find((f) => f.evidence_text)
  if (!finding?.evidence_text) return
  try {
    await navigator.clipboard.writeText(finding.evidence_text)
    toast.success(`Bukti teguran untuk ${item.owner_name} disalin`)
  } catch {
    toast.error('Gagal menyalin bukti teguran')
  }
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div v-if="overviewQuery.isLoading.value" class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <Skeleton v-for="n in 4" :key="n" height="7.5rem" />
    </div>

    <Card v-else-if="!data?.has_data && !fromIso && !toIso">
      <template #content>
        <div class="mx-auto flex max-w-xl flex-col items-center gap-4 py-10 text-center">
          <div class="flex size-12 items-center justify-center rounded-card border border-border bg-surface-muted text-accent">
            <PhFileArchive class="size-6" aria-hidden="true" />
          </div>
          <div class="flex flex-col gap-1.5">
            <h2 class="text-h1 font-semibold text-ink">Belum Ada Data Audit Organisasi Claude</h2>
            <p class="text-body text-secondary">
              Unggah berkas ZIP ekspor data Claude Team apa adanya. Serein lalu memeriksa pelanggaran aturan pakai,
              sharing akun, kredensial yang bocor, dan status bayar seat klien.
            </p>
          </div>
          <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button label="Impor Data Claude" @click="router.push('/dashboard/claude-audit/settings')">
              <template #icon><PhUploadSimple class="size-4" aria-hidden="true" /></template>
            </Button>
            <Button
              v-if="canWrite"
              severity="secondary"
              outlined
              label="Muat Data Contoh (Demo)"
              :loading="demoMut.isPending.value"
              @click="handleLoadDemo"
            >
              <template #icon><PhSparkle class="size-4" aria-hidden="true" /></template>
            </Button>
          </div>
        </div>
      </template>
    </Card>

    <template v-else-if="data">
      <div class="flex flex-col gap-3">
        <div class="flex flex-wrap items-center justify-between gap-2 text-caption text-secondary">
          <span class="inline-flex items-center gap-1.5">
            <PhDatabase class="size-3.5 text-income" aria-hidden="true" />
            Tersimpan permanen di PostgreSQL
            <template v-if="data.latest_import">
              · Impor terakhir: <strong class="text-ink">{{ data.latest_import.source_label }}</strong> ({{
                formatRelativeTime(data.latest_import.created_at)
              }})
            </template>
          </span>
          <Button
            size="small"
            severity="secondary"
            text
            label="Unggah Ekspor Baru"
            @click="router.push('/dashboard/claude-audit/settings')"
          >
            <template #icon><PhUploadSimple class="size-3.5" aria-hidden="true" /></template>
          </Button>
        </div>

        <ClaudeDateTimeRangeBar v-model:from="fromIso" v-model:to="toIso" />
      </div>
      <Message v-if="data.seat_billing.overdue_active_count > 0" severity="error" :closable="false">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <span>
            <strong>{{ data.seat_billing.overdue_active_count }} member Claude masih aktif</strong> padahal tagihan
            Langganan Klien senilai
            <strong class="num font-mono">{{ formatRupiah(data.seat_billing.unpaid_seat_total) }}</strong> telah lewat
            jatuh tempo.
          </span>
          <Button
            size="small"
            severity="danger"
            outlined
            label="Cek Seat Menunggak"
            @click="router.push('/dashboard/claude-audit/members')"
          />
        </div>
      </Message>

      <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <template #content>
            <div class="flex flex-col gap-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1.5 text-caption font-semibold uppercase tracking-wider text-tertiary">
                  <PhShieldCheck class="size-4 text-accent" aria-hidden="true" />
                  Ban-Shield Score
                </span>
                <Tag :value="data.ban_shield_status" :severity="shieldSeverity(data.ban_shield_score)" />
              </div>
              <div class="flex items-baseline gap-1.5">
                <span class="num font-mono text-stat text-ink">{{ data.ban_shield_score }}</span>
                <span class="text-caption text-tertiary">/ 100</span>
              </div>
              <ProgressBar :value="data.ban_shield_score" :show-value="false" aria-label="Skor Ban-Shield" />
              <p class="text-caption text-secondary">
                {{ data.unreviewed_danger_count }} Danger & {{ data.unreviewed_warning_count }} Warning belum ditinjau
              </p>
            </div>
          </template>
        </Card>

        <Card>
          <template #content>
            <div class="flex flex-col gap-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1.5 text-caption font-semibold uppercase tracking-wider text-tertiary">
                  <PhShieldWarning class="size-4 text-expense" aria-hidden="true" />
                  Percakapan & Risiko
                </span>
                <span class="num font-mono text-caption text-secondary">{{ data.total_prompts.toLocaleString('id-ID') }} prompt</span>
              </div>
              <div class="num font-mono text-stat text-ink">{{ data.total_conversations.toLocaleString('id-ID') }}</div>
              <div class="flex flex-wrap items-center gap-1.5">
                <Button
                  size="small"
                  severity="danger"
                  outlined
                  class="h-7 px-2 text-caption"
                  :label="`${data.danger_count} Danger`"
                  @click="router.push('/dashboard/claude-audit/conversations?risk=DANGER')"
                />
                <Button
                  size="small"
                  severity="warn"
                  outlined
                  class="h-7 px-2 text-caption"
                  :label="`${data.warning_count} Warning`"
                  @click="router.push('/dashboard/claude-audit/conversations?risk=WARNING')"
                />
                <Tag severity="success" :value="`${data.safe_count} Aman`" />
              </div>
            </div>
          </template>
        </Card>

        <Card>
          <template #content>
            <div class="flex flex-col gap-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1.5 text-caption font-semibold uppercase tracking-wider text-tertiary">
                  <PhSparkle class="size-4 text-info" aria-hidden="true" />
                  Delta Impor Terakhir
                </span>
                <span v-if="data.latest_import" class="text-caption text-tertiary">
                  {{ formatRelativeTime(data.latest_import.created_at) }}
                </span>
              </div>
              <div class="flex items-baseline gap-2">
                <span class="num font-mono text-stat text-ink">+{{ data.delta_new_conversations }}</span>
                <span class="text-caption text-secondary">chat baru</span>
              </div>
              <p class="text-caption text-secondary">
                {{ data.delta_updated_convs }} chat lama berlanjut · ~{{ data.total_estimated_tokens.toLocaleString('id-ID') }}
                estimasi token
              </p>
            </div>
          </template>
        </Card>

        <Card>
          <template #content>
            <div class="flex flex-col gap-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1.5 text-caption font-semibold uppercase tracking-wider text-tertiary">
                  <PhUsers class="size-4 text-income" aria-hidden="true" />
                  Monetisasi Seat
                </span>
                <span class="num font-mono text-caption text-secondary">
                  {{ data.seat_billing.linked_count }}/{{ data.seat_billing.active_members_count }} tertaut
                </span>
              </div>
              <div class="num font-mono text-h1 font-semibold text-ink">
                {{ formatRupiah(data.seat_billing.monthly_seat_revenue) }}
              </div>
              <p class="text-caption text-secondary">
                Terkumpul <span class="num font-mono text-income">{{ formatRupiah(data.seat_billing.collected_seat_total) }}</span>
                · Nunggak <span class="num font-mono text-expense">{{ formatRupiah(data.seat_billing.unpaid_seat_total) }}</span>
              </p>
            </div>
          </template>
        </Card>
      </div>

      <Card>
        <template #title>
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2">
              <PhClock class="size-4.5 text-accent" aria-hidden="true" />
              <h2 class="text-h2 font-semibold text-ink">Distribusi Jam Aktif Prompt 24 Jam (WIB)</h2>
              <Tag severity="secondary" :value="`${data.active_hours_spread} / 24 jam aktif`" class="font-mono" />
            </div>
            <div class="flex flex-wrap items-center gap-3 text-caption text-secondary">
              <span class="inline-flex items-center gap-1.5">
                <span class="size-2.5 rounded-full bg-income" aria-hidden="true" /> Normal
              </span>
              <span class="inline-flex items-center gap-1.5">
                <span class="size-2.5 rounded-full bg-warning" aria-hidden="true" /> Tabrakan / Warning
              </span>
              <span class="inline-flex items-center gap-1.5">
                <span class="size-2.5 rounded-full bg-expense" aria-hidden="true" /> Danger
              </span>
            </div>
          </div>
        </template>
        <template #content>
          <div class="grid h-36 grid-cols-12 items-end gap-1.5 pt-2 sm:grid-cols-24">
            <div
              v-for="bucket in data.hourly_histogram"
              :key="bucket.hour"
              v-tooltip.top="`${String(bucket.hour).padStart(2, '0')}:00 WIB · ${bucket.total} prompt (${bucket.danger}D / ${bucket.warning}W)`"
              class="flex h-full flex-col items-center justify-end gap-1"
            >
              <div
                :style="{ height: `${barHeightPct(bucket)}%` }"
                :class="['w-full rounded-chip transition-all', barColorClass(bucket)]"
              />
              <span class="num font-mono text-caption text-tertiary">
                {{ String(bucket.hour).padStart(2, '0') }}
              </span>
            </div>
          </div>
        </template>
      </Card>

      <div class="grid gap-6 lg:grid-cols-12">
        <Card class="lg:col-span-7">
          <template #title>
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <PhWarning class="size-4.5 text-warning" aria-hidden="true" />
                <h2 class="text-h2 font-semibold text-ink">Antrean Temuan Prioritas</h2>
              </div>
              <Button
                text
                size="small"
                severity="secondary"
                label="Semua Log"
                @click="router.push('/dashboard/claude-audit/conversations')"
              >
                <template #icon><PhArrowRight class="size-4" aria-hidden="true" /></template>
              </Button>
            </div>
          </template>
          <template #content>
            <div v-if="data.priority_alerts.length === 0" class="py-8 text-center text-label text-tertiary">
              Seluruh percakapan berisiko telah selesai ditinjau.
            </div>
            <div v-else class="flex flex-col divide-y divide-border">
              <div
                v-for="alert in data.priority_alerts"
                :key="alert.conv_uuid"
                class="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-start"
              >
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <ClaudeRiskTag :risk="alert.risk_level" />
                    <span class="font-semibold text-ink">{{ alert.owner_name }}</span>
                    <span class="truncate text-caption text-tertiary">{{ alert.name }}</span>
                  </div>
                  <p v-if="alert.findings[0]" class="mt-1 text-caption text-secondary">
                    <strong class="text-ink">{{ alert.findings[0].title }}:</strong>
                    {{ alert.findings[0].description }}
                  </p>
                </div>
                <div class="flex shrink-0 items-center gap-1.5">
                  <Button
                    v-if="alert.findings.some((f) => f.evidence_text)"
                    v-tooltip.top="'Salin bukti teguran WA'"
                    text
                    rounded
                    size="small"
                    severity="secondary"
                    aria-label="Salin bukti teguran"
                    @click="copyAlertEvidence(alert)"
                  >
                    <template #icon><PhCopy class="size-4" aria-hidden="true" /></template>
                  </Button>
                  <Button
                    size="small"
                    severity="secondary"
                    outlined
                    label="Inspeksi"
                    @click="inspectedUuid = alert.conv_uuid"
                  />
                </div>
              </div>
            </div>
          </template>
        </Card>

        <Card class="lg:col-span-5">
          <template #title>
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <PhFire class="size-4.5 text-accent" aria-hidden="true" />
                <h2 class="text-h2 font-semibold text-ink">Porsi Kuota & Seat Member</h2>
              </div>
              <Button
                text
                size="small"
                severity="secondary"
                label="Kelola Seat"
                @click="router.push('/dashboard/claude-audit/members')"
              >
                <template #icon><PhArrowRight class="size-4" aria-hidden="true" /></template>
              </Button>
            </div>
          </template>
          <template #content>
            <div class="flex flex-col gap-3.5">
              <div
                v-for="m in data.members.slice(0, 6)"
                :key="m.account_uuid"
                class="flex flex-col gap-1.5 rounded-control border border-border bg-surface-muted p-3"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="truncate text-label font-semibold text-ink">{{ m.display_name }}</span>
                      <Tag
                        v-if="m.is_heavy_abuser"
                        v-tooltip.top="highQuotaTooltip(m)"
                        severity="warn"
                        value="Kuota Tinggi"
                      />
                    </div>
                    <span class="truncate text-caption text-tertiary">{{ m.display_email }}</span>
                  </div>
                  <ClaudeRiskTag :seat-status="m.seat_status" />
                </div>
                <ProgressBar :value="m.quota_share_pct" :show-value="false" aria-label="Porsi kuota token" />
                <div class="flex items-center justify-between text-caption text-secondary">
                  <span class="num font-mono">{{ m.quota_share_pct }}% trafik (~{{ m.estimated_tokens.toLocaleString('id-ID') }} tok)</span>
                  <span class="num font-mono">{{ m.danger_count }}D · {{ m.warning_count }}W</span>
                </div>
              </div>
            </div>
          </template>
        </Card>
      </div>
    </template>

    <ClaudeChatInspectorDialog v-model:conv-uuid="inspectedUuid" />
  </div>
</template>
