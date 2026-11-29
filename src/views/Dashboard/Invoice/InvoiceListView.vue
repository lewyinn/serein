<script setup lang="ts">
import { PhCheckCircle, PhHandCoins, PhMagnifyingGlass, PhPlus, PhWarning } from '@phosphor-icons/vue'
import { refDebounced } from '@vueuse/core'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import InvoiceTable from '@/components/domain/invoice/InvoiceTable.vue'
import StatCard from '@/components/shared/StatCard.vue'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { useInvoicesQuery } from '@/composables/invoice/useInvoiceQueries'
import { useProjectsQuery } from '@/composables/project/useProjectQueries'
import { parseApiDate, toApiDate } from '@/lib/dates'
import { INVOICE_STATUS_LABEL, INVOICE_STATUS_ORDER } from '@/lib/invoice-status'
import type { InvoiceFilters, InvoiceStatus } from '@/types/invoice'

const route = useRoute()
const router = useRouter()
const { can } = usePermission()

const LIMIT = 50
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const filters = computed<InvoiceFilters>(() => {
  const q = route.query
  const status = str(q.status)
  const page = Number(str(q.page))
  return {
    status: INVOICE_STATUS_ORDER.includes(status as InvoiceStatus) ? (status as InvoiceStatus) : undefined,
    project_id: str(q.project_id),
    from: str(q.from),
    to: str(q.to),
    q: str(q.q),
    page: Number.isInteger(page) && page > 1 ? page : undefined,
    limit: LIMIT,
  }
})
function setFilters(next: InvoiceFilters) {
  const query: Record<string, string> = {}
  for (const [k, v] of Object.entries(next)) {
    if (k === 'limit') continue
    if (v !== undefined && v !== '' && !(k === 'page' && Number(v) <= 1)) query[k] = String(v)
  }
  void router.replace({ query })
}
const patch = (p: Partial<InvoiceFilters>) => setFilters({ ...filters.value, ...p, page: undefined })

const invoicesQuery = useInvoicesQuery(filters)
const projectsQuery = useProjectsQuery()

const rows = computed(() => invoicesQuery.data.value?.data ?? [])
const total = computed(() => invoicesQuery.data.value?.pagination.total_rows ?? 0)
const summary = computed(() => invoicesQuery.data.value?.summary ?? {
  outstanding_total: 0,
  overdue_total: 0,
  paid_this_month: 0,
})

usePageHeader('Invoice', () => `${total.value} invoice`)

const statusOptions = INVOICE_STATUS_ORDER.map((s) => ({ label: INVOICE_STATUS_LABEL[s], value: s }))
const projectOptions = computed(() =>
  (projectsQuery.data.value ?? []).map((p) => ({ label: p.name, value: p.id })),
)

const search = ref(filters.value.q ?? '')
const searchDebounced = refDebounced(search, 300)
watch(searchDebounced, (q) => {
  if ((q.trim() || undefined) !== filters.value.q) patch({ q: q.trim() || undefined })
})

const range = computed<Array<Date | null> | null>({
  get: () => {
    const from = parseApiDate(filters.value.from)
    return from ? [from, parseApiDate(filters.value.to)] : null
  },
  set: (v) => {
    const [from, to] = v ?? []
    if (from && !to) return
    patch({ from: from ? toApiDate(from) : undefined, to: to ? toApiDate(to) : undefined })
  },
})
const hasFilters = computed(() => !!(filters.value.status || filters.value.project_id || filters.value.from || filters.value.q))
</script>

<template>
  <div class="flex flex-col gap-4">
    <ul class="grid gap-4 sm:grid-cols-3">
      <li><StatCard label="Piutang" :icon="PhHandCoins" :value="summary.outstanding_total" /></li>
      <li><StatCard label="Jatuh tempo" :icon="PhWarning" :value="summary.overdue_total" /></li>
      <li><StatCard label="Lunas bulan ini" :icon="PhCheckCircle" :value="summary.paid_this_month" /></li>
    </ul>

    <div class="flex flex-wrap items-center gap-3">
      <IconField class="min-w-0 flex-1 basis-60">
        <InputIcon><PhMagnifyingGlass class="size-4" aria-hidden="true" /></InputIcon>
        <InputText v-model="search" placeholder="Cari nomor, pelanggan, pengirim…" aria-label="Cari invoice" fluid />
      </IconField>
      <Select
        :model-value="filters.status ?? null"
        :options="statusOptions"
        option-label="label"
        option-value="value"
        placeholder="Semua status"
        show-clear
        aria-label="Filter status"
        class="w-40"
        @update:model-value="patch({ status: $event ?? undefined })"
      />
      <Select
        :model-value="filters.project_id ?? null"
        :options="projectOptions"
        option-label="label"
        option-value="value"
        placeholder="Semua project"
        show-clear
        filter
        filter-placeholder="Cari project"
        aria-label="Filter project"
        class="w-48"
        @update:model-value="patch({ project_id: $event ?? undefined })"
      />
      <DatePicker v-model="range" selection-mode="range" :manual-input="false" date-format="d M yy" placeholder="Tanggal terbit" show-button-bar aria-label="Rentang tanggal terbit" class="w-56" />
      <Button v-if="hasFilters" label="Reset" text severity="secondary" @click="search = ''; setFilters({})" />
      <Button v-if="can('invoice.write')" label="Invoice baru" class="ml-auto" @click="router.push('/dashboard/invoices/new')">
        <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
      </Button>
    </div>

    <div class="min-w-0 overflow-x-auto">
      <InvoiceTable
        :rows="rows"
        :loading="invoicesQuery.isPending.value"
        :total-records="total"
        :page="filters.page ?? 1"
        :limit="LIMIT"
        @page="setFilters({ ...filters, page: $event })"
        @select="router.push(`/dashboard/invoices/${$event.id}`)"
      />
    </div>
  </div>
</template>
