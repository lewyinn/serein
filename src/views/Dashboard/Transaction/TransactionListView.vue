<script setup lang="ts">
import { PhDownloadSimple, PhFunnel, PhMagnifyingGlass, PhPlus } from '@phosphor-icons/vue'
import { refDebounced } from '@vueuse/core'
import Button from 'primevue/button'
import Chip from 'primevue/chip'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Popover from 'primevue/popover'
import { computed, ref, watch } from 'vue'
import { useContactsQuery } from '@/composables/bizops/useBizOpsQueries'
import { useProjectsQuery } from '@/composables/project/useProjectQueries'
import { useRoute, useRouter } from 'vue-router'

import TransactionDrawer from '@/components/domain/transaction/TransactionDrawer.vue'
import TransactionFilterPanel from '@/components/domain/transaction/TransactionFilterPanel.vue'
import TransactionTable from '@/components/domain/transaction/TransactionTable.vue'
import { useAccountsQuery } from '@/composables/account/useAccountQueries'
import { useCategoriesQuery } from '@/composables/category/useCategoryQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { useTransactionsQuery } from '@/composables/transaction/useTransactionQueries'
import { formatDate } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import { transactionKindTag, transactionStatusTag } from '@/lib/tags'
import { transactionService } from '@/services/transaction.service'
import { useUiStore } from '@/stores/ui'
import type { Scope } from '@/types/common'
import type { Transaction, TransactionFilters, TransactionKind, TransactionStatus } from '@/types/transaction'

type QueryValue = string | null | undefined | Array<string | null>
type RawQuery = Record<string, QueryValue>

const SCOPES: Scope[] = ['personal', 'business']
const KINDS: TransactionKind[] = ['income', 'expense', 'transfer']
const STATUSES: TransactionStatus[] = ['posted', 'pending', 'skipped']
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TEXT_KEYS = ['account_id', 'category_id', 'project_id', 'contact_id', 'q'] as const

function firstQuery(value: QueryValue): string | undefined {
  const v = Array.isArray(value) ? value[0] : value
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined
}

function pickQuery<T extends string>(value: QueryValue, allowed: readonly T[]): T | undefined {
  const v = firstQuery(value)
  return v && (allowed as readonly string[]).includes(v) ? (v as T) : undefined
}

function filtersFromQuery(query: RawQuery): TransactionFilters {
  const out: TransactionFilters = {}
  const scope = pickQuery(query.scope, SCOPES)
  const kind = pickQuery(query.kind, KINDS)
  const status = pickQuery(query.status, STATUSES)
  if (scope) out.scope = scope
  if (kind) out.kind = kind
  if (status) out.status = status
  for (const key of TEXT_KEYS) {
    const v = firstQuery(query[key])
    if (v) out[key] = v
  }
  const from = firstQuery(query.from)
  const to = firstQuery(query.to)
  if (from && DATE_RE.test(from)) out.from = from
  if (to && DATE_RE.test(to)) out.to = to
  const p = Number(firstQuery(query.page))
  if (Number.isInteger(p) && p > 1) out.page = p
  return out
}

function filtersToQuery(value: TransactionFilters): Record<string, string> {
  const query: Record<string, string> = {}
  for (const [key, val] of Object.entries(value)) {
    if (val === undefined || val === null || val === '') continue
    if (key === 'limit' || key === 'sort') continue
    if (key === 'page' && Number(val) <= 1) continue
    query[key] = String(val)
  }
  return query
}

function activeFilterCount(value: TransactionFilters): number {
  return Object.entries(value).filter(
    ([key, val]) => !['q', 'page', 'limit', 'sort', 'scope'].includes(key) && val !== undefined && val !== '',
  ).length
}

const route = useRoute()
const router = useRouter()
const ui = useUiStore()
const { can } = usePermission()
const toast = useAppToast()

const LIMIT = 50
const isBusinessMode = computed(() => route.path.startsWith('/dashboard/business'))
const modeScope = computed<Scope>(() => (isBusinessMode.value ? 'business' : 'personal'))

const filters = computed<TransactionFilters>(() => ({
  ...filtersFromQuery(route.query as RawQuery),
  scope: modeScope.value,
  limit: LIMIT,
}))

const txQuery = useTransactionsQuery(filters)
const accountsQuery = useAccountsQuery()
const categoriesQuery = useCategoriesQuery()

const accountNames = computed(() =>
  Object.fromEntries((accountsQuery.data.value ?? []).map((a) => [a.id, a.name])),
)
const categoryNames = computed(() =>
  Object.fromEntries((categoriesQuery.data.value ?? []).map((c) => [c.id, c.name])),
)
const projectsQuery = useProjectsQuery()
const projectNames = computed<Record<string, string>>(() =>
  Object.fromEntries((projectsQuery.data.value ?? []).map((p) => [p.id, p.name])),
)
const contactsQuery = useContactsQuery()
const contactNames = computed<Record<string, string>>(() =>
  Object.fromEntries((contactsQuery.data.value ?? []).map((c) => [c.id, c.name])),
)

const rows = computed(() => txQuery.data.value?.data ?? [])
const total = computed(() => txQuery.data.value?.pagination.total_rows ?? 0)
const page = computed(() => filters.value.page ?? 1)
const summary = computed(() => txQuery.data.value?.summary ?? { income_total: 0, expense_total: 0, net: 0 })

usePageHeader(
  () => (isBusinessMode.value ? 'Transaksi Bisnis' : 'Transaksi Pribadi'),
  () => `${total.value} transaksi`,
)

function setFilters(next: TransactionFilters) {
  void router.replace({ query: filtersToQuery(next) })
}

const search = ref(filters.value.q ?? '')
const searchDebounced = refDebounced(search, 300)
watch(searchDebounced, (q) => {
  if ((q.trim() || undefined) !== filters.value.q) setFilters({ ...filters.value, q: q.trim() || undefined, page: undefined })
})
watch(
  () => filters.value.q,
  (q) => {
    if ((q ?? '') !== search.value.trim()) search.value = q ?? ''
  },
)

const filterPopover = ref<InstanceType<typeof Popover> | null>(null)
const filterCount = computed(() => activeFilterCount(filters.value))
function applyFilters(next: TransactionFilters) {
  filterPopover.value?.hide()
  setFilters({ ...next, page: undefined })
}

const chips = computed(() => {
  const f = filters.value
  const out: Array<{ key: keyof TransactionFilters | 'range'; label: string }> = []
  if (f.kind) out.push({ key: 'kind', label: transactionKindTag(f.kind).label })
  if (f.status) out.push({ key: 'status', label: transactionStatusTag(f.status).label })
  if (f.account_id) out.push({ key: 'account_id', label: `Akun: ${accountNames.value[f.account_id] ?? f.account_id}` })
  if (f.category_id) out.push({ key: 'category_id', label: `Kategori: ${categoryNames.value[f.category_id] ?? f.category_id}` })
  if (f.project_id) out.push({ key: 'project_id', label: `Project: ${projectNames.value[f.project_id] ?? 'terpilih'}` })
  if (f.contact_id) out.push({ key: 'contact_id', label: `Kontak: ${contactNames.value[f.contact_id] ?? 'terpilih'}` })
  if (f.from || f.to) {
    const label = f.from === f.to ? formatDate(f.from) : `${formatDate(f.from)} – ${formatDate(f.to)}`
    out.push({ key: 'range', label })
  }
  return out
})
function removeChip(key: keyof TransactionFilters | 'range') {
  const next = { ...filters.value, page: undefined }
  if (key === 'range') {
    next.from = undefined
    next.to = undefined
  } else {
    next[key] = undefined as never
  }
  setFilters(next)
}

function onPage(p: number) {
  setFilters({ ...filters.value, page: p })
}

const exporting = ref(false)
async function exportCsv() {
  exporting.value = true
  try {
    const blob = await transactionService.exportCsv(filters.value)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'serein-transaksi.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast.success('CSV diunduh')
  } catch (err) {
    toast.error('Gagal mengekspor CSV', err instanceof Error ? err.message : undefined)
  } finally {
    exporting.value = false
  }
}

const selectedId = ref<string | null>(null)
const selectedTx = computed(() => rows.value.find((t) => t.id === selectedId.value) ?? null)

function onTxUpdated(_updated: Transaction) {}
function onTxDeleted(_id: string) {}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center gap-3">
      <IconField class="min-w-0 flex-1 basis-60">
        <InputIcon><PhMagnifyingGlass class="size-4" aria-hidden="true" /></InputIcon>
        <InputText v-model="search" placeholder="Cari deskripsi, kategori, bisnis…" aria-label="Cari transaksi" fluid />
      </IconField>
      <Button
        label="Filter"
        severity="secondary"
        outlined
        :badge="filterCount ? String(filterCount) : undefined"
        badge-severity="contrast"
        :aria-label="filterCount ? `Filter, ${filterCount} aktif` : 'Filter'"
        aria-haspopup="dialog"
        @click="filterPopover?.toggle($event)"
      >
        <template #icon><PhFunnel class="size-4" aria-hidden="true" /></template>
      </Button>
      <Button
        label="Ekspor CSV"
        severity="secondary"
        outlined
        :loading="exporting"
        @click="exportCsv"
      >
        <template #icon><PhDownloadSimple class="size-4" aria-hidden="true" /></template>
      </Button>
      <Button v-if="can('finance.write')" label="Catat" @click="ui.openQuickAdd()">
        <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
      </Button>
    </div>

    <Popover ref="filterPopover" aria-label="Filter transaksi">
      <TransactionFilterPanel :filters="filters" :business-filters="isBusinessMode" @apply="applyFilters" @cancel="filterPopover?.hide()" />
    </Popover>

    <div v-if="chips.length" class="flex flex-wrap items-center gap-2" aria-label="Filter aktif">
      <Chip v-for="c in chips" :key="c.key" :label="c.label" removable @remove="removeChip(c.key)" />
      <Button label="Hapus semua" text size="small" severity="secondary" @click="setFilters({ q: filters.q })" />
    </div>

    <dl class="grid grid-cols-3 gap-3 rounded-card border border-border bg-surface-muted p-3 text-label">
      <div class="flex min-w-0 flex-col">
        <dt class="text-tertiary">Pemasukan</dt>
        <dd class="num truncate font-semibold text-income">{{ formatRupiah(summary.income_total) }}</dd>
      </div>
      <div class="flex min-w-0 flex-col">
        <dt class="text-tertiary">Pengeluaran</dt>
        <dd class="num truncate font-semibold text-expense">{{ formatRupiah(summary.expense_total) }}</dd>
      </div>
      <div class="flex min-w-0 flex-col">
        <dt class="text-tertiary">Net</dt>
        <dd class="num truncate font-semibold">{{ formatRupiah(summary.net) }}</dd>
      </div>
    </dl>

    <div class="min-w-0 overflow-x-auto" role="region" aria-label="Daftar transaksi" tabindex="0">
      <TransactionTable
        :rows="rows"
        :loading="txQuery.isPending.value"
        :total-records="total"
        :page="page"
        :limit="LIMIT"
        @page="onPage"
        @select="selectedId = $event.id"
      />
    </div>

    <TransactionDrawer :transaction-id="selectedId" :transaction="selectedTx" @close="selectedId = null" @updated="onTxUpdated" @deleted="onTxDeleted" />
  </div>
</template>
