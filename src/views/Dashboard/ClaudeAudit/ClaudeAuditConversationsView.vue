<script setup lang="ts">
import {
  PhArrowCounterClockwise,
  PhArrowsLeftRight,
  PhArrowSquareOut,
  PhChatText,
  PhCheck,
  PhClock,
  PhCopy,
  PhMagnifyingGlass,
  PhShieldWarning,
  PhWarning,
} from '@phosphor-icons/vue'
import Avatar from 'primevue/avatar'
import Button from 'primevue/button'
import Card from 'primevue/card'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Paginator, { type PageState } from 'primevue/paginator'
import Select from 'primevue/select'
import SelectButton from 'primevue/selectbutton'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import ToggleSwitch from 'primevue/toggleswitch'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import ClaudeChatInspectorDialog from '@/components/domain/claude-audit/ClaudeChatInspectorDialog.vue'
import ClaudeDateTimeRangeBar from '@/components/domain/claude-audit/ClaudeDateTimeRangeBar.vue'
import ClaudeRiskTag from '@/components/domain/claude-audit/ClaudeRiskTag.vue'
import ClaudeSummaryFilterCards from '@/components/domain/claude-audit/ClaudeSummaryFilterCards.vue'
import { useSetClaudeReviewedMutation } from '@/composables/claude-audit/useClaudeAuditMutations'
import {
  useClaudeAuditConversationsQuery,
  useClaudeAuditOverviewQuery,
} from '@/composables/claude-audit/useClaudeAuditQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import type {
  ClaudeConversationItem,
  ClaudeFinding,
  ClaudeFindingCategory,
  ClaudeRiskLevel,
} from '@/types/claude-audit'

usePageHeader('Log Percakapan Claude', 'Telusuri percakapan per member dan rentang tanggal-jam WIB dengan tampilan perbandingan temuan yang mudah dibaca')

const route = useRoute()
const toast = useAppToast()
const { can } = usePermission()
const canWrite = computed(() => can('finance.write'))

const page = ref(1)
const limit = ref(15)
const search = ref('')
const memberUuid = ref<string>(typeof route.query.member === 'string' ? route.query.member : 'ALL')
const categoryFilter = ref<'ALL' | ClaudeFindingCategory>('ALL')
const riskFilter = ref<'ALL' | ClaudeRiskLevel>(
  route.query.risk === 'DANGER' || route.query.risk === 'WARNING' || route.query.risk === 'SAFE'
    ? route.query.risk
    : 'ALL',
)
const onlyUnreviewed = ref(route.query.reviewed === 'unreviewed')
const deltaOnly = ref(false)
const fromIso = ref<string | undefined>(undefined)
const toIso = ref<string | undefined>(undefined)
const inspectedUuid = ref<string | null>(null)

watch(
  () => route.query,
  (q) => {
    if (typeof q.member === 'string') memberUuid.value = q.member
    if (q.risk === 'DANGER' || q.risk === 'WARNING' || q.risk === 'SAFE') riskFilter.value = q.risk
    if (q.reviewed === 'unreviewed') onlyUnreviewed.value = true
    page.value = 1
  },
)

watch([search, memberUuid, categoryFilter, riskFilter, onlyUnreviewed, deltaOnly, fromIso, toIso], () => {
  page.value = 1
})

const overviewQuery = useClaudeAuditOverviewQuery()
const convsQuery = useClaudeAuditConversationsQuery(() => ({
  page: page.value,
  limit: limit.value,
  member_uuid: memberUuid.value === 'ALL' ? undefined : memberUuid.value,
  category: categoryFilter.value === 'ALL' ? undefined : categoryFilter.value,
  risk_level: riskFilter.value,
  reviewed: onlyUnreviewed.value ? 'unreviewed' : 'all',
  delta_only: deltaOnly.value || undefined,
  q: search.value.trim() || undefined,
  from: fromIso.value,
  to: toIso.value,
}))
const reviewMut = useSetClaudeReviewedMutation()

const memberOptions = computed(() => [
  { label: `Semua Member (${overviewQuery.data.value?.members.length ?? 0})`, value: 'ALL' },
  ...(overviewQuery.data.value?.members ?? []).map((m) => ({
    label: `${m.display_name} (${m.display_email})`,
    value: m.account_uuid,
  })),
])

const categoryOptions: Array<{ label: string; value: 'ALL' | ClaudeFindingCategory }> = [
  { label: 'Semua Jenis Temuan', value: 'ALL' },
  { label: 'Sharing Akun · Tabrakan Sesi Zig-Zag', value: 'CONCURRENT_SESSION' },
  { label: 'Penolakan Keamanan AI (Refusal)', value: 'AI_REFUSAL' },
  { label: 'Kebocoran Kredensial / Rahasia (DLP)', value: 'SECRET_LEAK' },
  { label: 'Upaya Jailbreak / Bypass Sistem', value: 'JAILBREAK' },
  { label: 'Malware / Exploit / Carding', value: 'MALWARE_EXPLOIT' },
  { label: 'Aktivitas Non-Stop 24 Jam', value: 'NONSTOP_ACTIVITY' },
  { label: 'Lonjakan Otomasi Bot (Burst)', value: 'BURST_RATE' },
  { label: 'Kata Kunci Terlarang Kustom', value: 'CUSTOM_KEYWORD' },
]

const CATEGORY_LABELS: Record<string, string> = {
  CONCURRENT_SESSION: 'Sharing Akun · Zig-Zag',
  AI_REFUSAL: 'Penolakan AI',
  SECRET_LEAK: 'Kredensial Bocor',
  JAILBREAK: 'Jailbreak',
  MALWARE_EXPLOIT: 'Keamanan / Exploit',
  NSFW_SEVERE: 'Pelanggaran Berat AUP',
  NONSTOP_ACTIVITY: 'Non-Stop 24 Jam',
  BURST_RATE: 'Lonjakan Bot',
  CUSTOM_KEYWORD: 'Kata Kunci Terlarang',
}

const riskOptions = [
  { label: 'Semua', value: 'ALL' },
  { label: 'Danger', value: 'DANGER' },
  { label: 'Warning', value: 'WARNING' },
  { label: 'Aman', value: 'SAFE' },
]

const rows = computed(() => convsQuery.data.value?.data ?? [])
const totalRows = computed(() => convsQuery.data.value?.pagination.total_rows ?? 0)
const summary = computed(
  () =>
    convsQuery.data.value?.summary ?? {
      total_count: 0,
      danger_count: 0,
      warning_count: 0,
      safe_count: 0,
      unreviewed_count: 0,
    },
)

const hasActiveFilter = computed(
  () =>
    Boolean(search.value.trim()) ||
    memberUuid.value !== 'ALL' ||
    categoryFilter.value !== 'ALL' ||
    riskFilter.value !== 'ALL' ||
    onlyUnreviewed.value ||
    deltaOnly.value ||
    Boolean(fromIso.value) ||
    Boolean(toIso.value),
)

function resetAllFilters() {
  search.value = ''
  memberUuid.value = 'ALL'
  categoryFilter.value = 'ALL'
  riskFilter.value = 'ALL'
  onlyUnreviewed.value = false
  deltaOnly.value = false
  fromIso.value = undefined
  toIso.value = undefined
}

function selectSummaryQuick(mode: 'all' | 'danger' | 'warning' | 'unreviewed') {
  if (mode === 'all') {
    riskFilter.value = 'ALL'
    onlyUnreviewed.value = false
  } else if (mode === 'danger') {
    riskFilter.value = 'DANGER'
    onlyUnreviewed.value = false
  } else if (mode === 'warning') {
    riskFilter.value = 'WARNING'
    onlyUnreviewed.value = false
  } else {
    riskFilter.value = 'ALL'
    onlyUnreviewed.value = true
  }
}

const activeSummary = computed(() => {
  if (onlyUnreviewed.value) return riskFilter.value === 'ALL' ? 'unreviewed' : null
  if (riskFilter.value === 'ALL') return 'all'
  if (riskFilter.value === 'DANGER') return 'danger'
  if (riskFilter.value === 'WARNING') return 'warning'
  return null
})

function onPageChange(state: PageState) {
  page.value = state.page + 1
  limit.value = state.rows
}

function initialsOf(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? '')
      .join('') || 'M'
  )
}

function formatWibClock(iso: string): string {
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) return iso
  return new Date(ms).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function uniqueCategories(findings: ClaudeFinding[]): string[] {
  const seen = new Set<string>()
  for (const f of findings) {
    seen.add(CATEGORY_LABELS[f.category] ?? f.category)
  }
  return [...seen]
}

function cardSurfaceClass(row: ClaudeConversationItem): string {
  const base = 'flex flex-col gap-3.5 rounded-card border p-4 transition-colors'
  if (row.reviewed) return `${base} border-border bg-surface opacity-75 hover:opacity-100`
  if (row.risk_level === 'DANGER') return `${base} border-expense bg-surface shadow-xs`
  if (row.risk_level === 'WARNING') return `${base} border-warning bg-surface shadow-xs`
  return `${base} border-border bg-surface hover:border-border-strong`
}

async function toggleReviewed(item: ClaudeConversationItem) {
  try {
    const next = !item.reviewed
    await reviewMut.mutateAsync({ uuid: item.conv_uuid, reviewed: next })
    toast.success(next ? 'Ditandai selesai ditinjau' : 'Status tinjauan dibuka kembali')
  } catch (err) {
    toast.error('Gagal memperbarui status tinjauan', err instanceof Error ? err.message : undefined)
  }
}

async function copyWarning(item: ClaudeConversationItem) {
  const f = item.findings.find((fn) => fn.evidence_text)
  if (!f?.evidence_text) return
  try {
    await navigator.clipboard.writeText(f.evidence_text)
    toast.success('Bukti teguran disalin ke clipboard')
  } catch {
    toast.error('Gagal menyalin bukti teguran')
  }
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <ClaudeSummaryFilterCards :summary="summary" :active="activeSummary" @select="selectSummaryQuick" />

    <Card>
      <template #content>
        <div class="flex flex-col gap-3.5">
          <div class="grid gap-3 lg:grid-cols-12">
            <div class="lg:col-span-5">
              <IconField>
                <InputIcon><PhMagnifyingGlass class="size-4" aria-hidden="true" /></InputIcon>
                <InputText
                  v-model="search"
                  placeholder="Cari judul chat, isi prompt, nama member, atau temuan…"
                  aria-label="Cari percakapan Claude"
                  fluid
                />
              </IconField>
            </div>

            <div class="lg:col-span-4">
              <Select
                v-model="memberUuid"
                :options="memberOptions"
                option-label="label"
                option-value="value"
                aria-label="Filter member Claude"
                fluid
              />
            </div>

            <div class="lg:col-span-3">
              <Select
                v-model="categoryFilter"
                :options="categoryOptions"
                option-label="label"
                option-value="value"
                aria-label="Filter jenis temuan"
                fluid
              />
            </div>
          </div>

          <ClaudeDateTimeRangeBar v-model:from="fromIso" v-model:to="toIso" />

          <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <div class="flex flex-wrap items-center gap-4">
              <SelectButton
                v-model="riskFilter"
                :options="riskOptions"
                option-label="label"
                option-value="value"
                :allow-empty="false"
                size="small"
                aria-label="Filter tingkat risiko"
              />

              <div class="flex items-center gap-2">
                <ToggleSwitch v-model="onlyUnreviewed" input-id="flt-unrev" />
                <label for="flt-unrev" class="cursor-pointer text-label text-secondary">Belum ditinjau</label>
              </div>

              <div class="flex items-center gap-2">
                <ToggleSwitch v-model="deltaOnly" input-id="flt-delta" />
                <label for="flt-delta" class="cursor-pointer text-label text-secondary">Hanya dari impor terakhir</label>
              </div>
            </div>

            <div class="flex items-center gap-3">
              <Button
                v-if="hasActiveFilter"
                size="small"
                severity="secondary"
                text
                label="Reset Filter"
                @click="resetAllFilters"
              >
                <template #icon><PhArrowCounterClockwise class="size-3.5" aria-hidden="true" /></template>
              </Button>
              <span class="num font-mono text-caption text-tertiary">
                Menampilkan {{ rows.length }} dari {{ totalRows.toLocaleString('id-ID') }}
              </span>
            </div>
          </div>
        </div>
      </template>
    </Card>

    <div v-if="convsQuery.isFetching.value && rows.length === 0" class="flex flex-col gap-3">
      <Skeleton v-for="n in 4" :key="n" height="8.5rem" />
    </div>

    <Card v-else-if="rows.length === 0">
      <template #content>
        <div class="flex flex-col items-center gap-2.5 py-12 text-center">
          <PhChatText class="size-8 text-tertiary" aria-hidden="true" />
          <p class="text-body font-medium text-ink">Tidak ada percakapan yang sesuai filter</p>
          <p class="text-caption text-secondary">Coba longgarkan rentang tanggal/jam atau tekan Reset Filter.</p>
          <Button v-if="hasActiveFilter" size="small" severity="secondary" outlined label="Reset Semua Filter" @click="resetAllFilters" />
        </div>
      </template>
    </Card>

    <div v-else class="flex flex-col gap-3">
      <article v-for="row in rows" :key="row.conv_uuid" :class="cardSurfaceClass(row)">
        <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <ClaudeRiskTag :risk="row.risk_level" />
              <Tag v-for="cat in uniqueCategories(row.findings)" :key="cat" :value="cat" severity="secondary" />
              <Tag v-if="row.is_new_in_latest" value="Chat Baru" severity="info" />
              <Tag v-else-if="row.has_new_activity_in_latest" value="Berlanjut" severity="secondary" />
              <Tag v-if="row.reviewed" value="Sudah Ditinjau" severity="success" />
            </div>

            <h2 class="mt-2 text-h2 font-semibold leading-snug text-ink">{{ row.name }}</h2>
          </div>

          <div class="flex shrink-0 flex-wrap items-center gap-1.5">
            <Button
              v-if="row.findings.some((f) => Boolean(f.evidence_text))"
              size="small"
              severity="secondary"
              outlined
              label="Salin Teguran"
              @click="copyWarning(row)"
            >
              <template #icon><PhCopy class="size-3.5" aria-hidden="true" /></template>
            </Button>

            <Button
              v-if="canWrite"
              size="small"
              :severity="row.reviewed ? 'success' : 'secondary'"
              :outlined="!row.reviewed"
              :label="row.reviewed ? 'Ditinjau' : 'Selesai'"
              @click="toggleReviewed(row)"
            >
              <template #icon><PhCheck class="size-3.5" aria-hidden="true" /></template>
            </Button>

            <Button size="small" label="Buka Chat" @click="inspectedUuid = row.conv_uuid">
              <template #icon><PhArrowSquareOut class="size-3.5" aria-hidden="true" /></template>
            </Button>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 border-y border-border py-2 text-caption text-secondary">
          <div class="flex items-center gap-2">
            <Avatar
              :label="initialsOf(row.owner_name)"
              shape="circle"
              class="size-6 bg-accent-soft text-caption font-semibold text-accent-ink"
            />
            <span class="font-semibold text-ink">{{ row.owner_name }}</span>
            <span class="text-tertiary">({{ row.owner_email }})</span>
          </div>

          <div class="num flex flex-wrap items-center gap-2 font-mono text-caption text-secondary">
            <span class="inline-flex items-center gap-1">
              <PhClock class="size-3.5 text-tertiary" aria-hidden="true" />
              {{ formatWibClock(row.created_at) }} → {{ formatWibClock(row.updated_at) }} WIB
            </span>
            <span class="text-tertiary">·</span>
            <span>{{ row.message_count }} pesan ({{ row.human_prompt_count }} prompt)</span>
            <span class="text-tertiary">·</span>
            <span>~{{ row.estimated_tokens.toLocaleString('id-ID') }} tok</span>
            <template v-if="row.model">
              <span class="text-tertiary">·</span>
              <span class="text-tertiary">{{ row.model }}</span>
            </template>
          </div>
        </div>

        <div v-if="row.findings.length === 0" class="rounded-control border border-border bg-surface-muted px-3.5 py-2.5">
          <p class="text-caption font-medium text-tertiary">Prompt Awal Member</p>
          <p class="mt-0.5 line-clamp-2 text-body text-secondary">
            {{ row.first_human_preview || 'Percakapan ini hanya berisi timestamp atau lampiran tanpa teks.' }}
          </p>
        </div>

        <div v-else class="flex flex-col gap-2.5">
          <div
            v-for="f in row.findings.slice(0, 3)"
            :key="f.id"
            :class="[
              'flex flex-col gap-2 rounded-control border p-3',
              f.level === 'DANGER' ? 'border-expense bg-expense-soft' : 'border-warning bg-warning-soft',
            ]"
          >
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div class="flex items-start gap-2">
                <component
                  :is="f.category === 'CONCURRENT_SESSION' ? PhArrowsLeftRight : f.level === 'DANGER' ? PhShieldWarning : PhWarning"
                  :class="['mt-0.5 size-4 shrink-0', f.level === 'DANGER' ? 'text-expense' : 'text-warning']"
                  aria-hidden="true"
                />
                <div>
                  <p :class="['text-label font-semibold', f.level === 'DANGER' ? 'text-expense' : 'text-warning']">
                    {{ f.title }}
                  </p>
                  <p class="text-caption text-secondary">{{ f.description }}</p>
                </div>
              </div>

              <Button
                v-if="f.related_conversation_uuid"
                size="small"
                severity="secondary"
                outlined
                class="h-7 text-caption"
                label="Buka Room Sebelah"
                @click="inspectedUuid = f.related_conversation_uuid"
              />
            </div>

            <div
              v-if="f.current_message_preview && f.related_message_preview"
              class="grid gap-2 pt-1 md:grid-cols-2"
            >
              <div class="rounded-control border border-border bg-canvas p-2.5">
                <p class="font-mono text-caption uppercase text-tertiary">Room Ini · {{ row.name }}</p>
                <p class="mt-1 line-clamp-2 text-caption text-ink">{{ f.current_message_preview }}</p>
              </div>
              <div class="rounded-control border border-warning bg-canvas p-2.5">
                <p class="font-mono text-caption uppercase text-warning">
                  Room Sebelah · {{ f.related_conversation_name || 'Percakapan Lain' }}
                </p>
                <p class="mt-1 line-clamp-2 text-caption text-ink">{{ f.related_message_preview }}</p>
              </div>
            </div>

            <div
              v-else-if="f.current_message_preview || row.first_human_preview"
              class="rounded-control border border-border bg-canvas px-3 py-2 text-caption text-secondary"
            >
              <span class="font-semibold text-tertiary">Cuplikan Pesan:</span>
              {{ f.current_message_preview || row.first_human_preview }}
            </div>
          </div>

          <p v-if="row.findings.length > 3" class="px-1 text-caption text-tertiary">
            +{{ row.findings.length - 3 }} temuan lainnya tersedia di dalam tampilan Buka Chat.
          </p>
        </div>
      </article>

      <Paginator
        v-if="totalRows > limit"
        :first="(page - 1) * limit"
        :rows="limit"
        :total-records="totalRows"
        :rows-per-page-options="[15, 25, 50]"
        @page="onPageChange"
      />
    </div>

    <ClaudeChatInspectorDialog v-model:conv-uuid="inspectedUuid" />
  </div>
</template>
