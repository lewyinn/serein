<script setup lang="ts">
import { PhCheckCircle, PhFileText, PhHourglass, PhMagnifyingGlass, PhPlus, PhReceipt } from '@phosphor-icons/vue'
import { refDebounced } from '@vueuse/core'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import SelectButton from 'primevue/selectbutton'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { QUOTATION_STATUS, QUOTATION_STATUS_ORDER, quotationStatusTag } from '@/components/domain/quotation/quotation-status'
import EmptyState from '@/components/shared/EmptyState.vue'
import QueryErrorState from '@/components/shared/QueryErrorState.vue'
import StatCard from '@/components/shared/StatCard.vue'
import { useWorkspace } from '@/composables/business/useWorkspace'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { useQuotationsQuery } from '@/composables/quotation/useQuotationQueries'
import { formatDate } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import type { Quotation, QuotationStatus } from '@/types/quotation'

const route = useRoute()
const router = useRouter()
const { can } = usePermission()
const ws = useWorkspace()

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const status = computed<QuotationStatus | 'all'>(() => {
  const s = str(route.query.status)
  return QUOTATION_STATUS_ORDER.includes(s as QuotationStatus) ? (s as QuotationStatus) : 'all'
})
const q = computed(() => str(route.query.q))
function setQuery(patch: Record<string, string | undefined>) {
  const next: Record<string, string> = {}
  for (const [k, v] of Object.entries({ status: status.value === 'all' ? undefined : status.value, q: q.value, ...patch })) {
    if (v) next[k] = v
  }
  void router.replace({ query: next })
}

// Status difilter di klien agar jumlah per status tetap terlihat di chip.
const listQuery = useQuotationsQuery(() => ({ q: q.value }))
const all = computed(() => listQuery.data.value ?? [])
const rows = computed(() => (status.value === 'all' ? all.value : all.value.filter((r) => r.status === status.value)))

const countOf = (s: QuotationStatus) => all.value.filter((r) => r.status === s).length
const statusOptions = computed(() => [
  { label: `Semua (${all.value.length})`, value: 'all' },
  ...QUOTATION_STATUS_ORDER.map((s) => ({ label: `${QUOTATION_STATUS[s].label} (${countOf(s)})`, value: s })),
])

const sumOf = (list: Quotation[]) => list.reduce((sum, r) => sum + r.total, 0)
const pending = computed(() => all.value.filter((r) => r.status === 'sent'))
const accepted = computed(() => all.value.filter((r) => r.status === 'accepted'))
const invoiced = computed(() => all.value.filter((r) => r.status === 'invoiced'))

usePageHeader('Quotation', () => `${ws.kind.value === 'business' ? (ws.activeBusiness.value?.name ?? 'Bisnis') : 'Semua bisnis'} · ${all.value.length} quotation`)

const search = ref(q.value ?? '')
const searchDebounced = refDebounced(search, 300)
watch(searchDebounced, (val) => {
  if ((val.trim() || undefined) !== q.value) setQuery({ q: val.trim() || undefined })
})

const showSkeleton = computed(() => listQuery.isPending.value && !all.value.length)
const tableValue = computed(() =>
  showSkeleton.value ? (Array.from({ length: 5 }, (_, i) => ({ id: `sk-${i}` })) as unknown as Quotation[]) : rows.value,
)
function open(row: Quotation) {
  if (!showSkeleton.value) void router.push(`/dashboard/quotations/${row.id}`)
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <ul class="grid gap-4 sm:grid-cols-3">
      <li><StatCard label="Menunggu jawaban" :icon="PhHourglass" :value="sumOf(pending)" :hint="`${pending.length} quotation terkirim`" :loading="showSkeleton" /></li>
      <li><StatCard label="Diterima, belum ditagih" :icon="PhCheckCircle" :value="sumOf(accepted)" :hint="`${accepted.length} quotation`" :loading="showSkeleton" /></li>
      <li><StatCard label="Sudah jadi invoice" :icon="PhReceipt" :value="sumOf(invoiced)" :hint="`${invoiced.length} quotation`" :loading="showSkeleton" /></li>
    </ul>

    <div class="flex flex-wrap items-center gap-3">
      <IconField class="min-w-0 flex-1 basis-60">
        <InputIcon><PhMagnifyingGlass class="size-4" aria-hidden="true" /></InputIcon>
        <InputText v-model="search" placeholder="Cari nomor atau klien…" aria-label="Cari quotation" fluid />
      </IconField>
      <Button v-if="can('invoice.write')" label="Quotation baru" class="ml-auto" @click="router.push('/dashboard/quotations/new')">
        <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
      </Button>
    </div>

    <div class="min-w-0 overflow-x-auto">
      <SelectButton
        :model-value="status"
        :options="statusOptions"
        option-label="label"
        option-value="value"
        :allow-empty="false"
        size="small"
        aria-label="Filter status"
        @update:model-value="setQuery({ status: $event === 'all' ? undefined : $event })"
      />
    </div>

    <QueryErrorState v-if="listQuery.isError.value" :error="listQuery.error.value" @retry="listQuery.refetch()" />

    <EmptyState
      v-else-if="!showSkeleton && !all.length && !q"
      :icon="PhFileText"
      title="Belum ada quotation"
      description="Buat penawaran harga untuk klien. Setelah disetujui, ubah jadi invoice dengan sekali klik."
      :action-label="can('invoice.write') ? 'Buat quotation' : undefined"
      @action="router.push('/dashboard/quotations/new')"
    />

    <div v-else class="min-w-0 overflow-x-auto">
      <DataTable
        :value="tableValue"
        data-key="id"
        :row-hover="!showSkeleton"
        :pt="{ bodyRow: { class: showSkeleton ? '' : 'cursor-pointer' } }"
        paginator
        :rows="25"
        :always-show-paginator="false"
        paginator-template="PrevPageLink PageLinks NextPageLink CurrentPageReport"
        current-page-report-template="{first}–{last} dari {totalRecords}"
        @row-click="open($event.data as Quotation)"
      >
        <template #empty>
          <p class="py-6 text-center text-label text-tertiary">Tidak ada quotation untuk filter ini.</p>
        </template>
        <Column header="Nomor">
          <template #body="{ data: row }">
            <Skeleton v-if="showSkeleton" width="7rem" />
            <RouterLink v-else :to="`/dashboard/quotations/${row.id}`" class="num whitespace-nowrap rounded-control font-mono text-label hover:text-accent" @click.stop>
              {{ row.number ?? 'DRAFT' }}
            </RouterLink>
          </template>
        </Column>
        <Column header="Klien">
          <template #body="{ data: row }">
            <Skeleton v-if="showSkeleton" width="8rem" />
            <div v-else class="flex min-w-0 flex-col">
              <span class="truncate">{{ row.customer?.name || '—' }}</span>
              <span v-if="ws.kind.value !== 'business' && row.business_name" class="truncate text-caption text-tertiary">{{ row.business_name }}</span>
            </div>
          </template>
        </Column>
        <Column header="Tanggal">
          <template #body="{ data: row }">
            <span v-if="!showSkeleton" class="num whitespace-nowrap text-label text-secondary">{{ formatDate(row.issue_date) }}</span>
          </template>
        </Column>
        <Column header="Berlaku hingga">
          <template #body="{ data: row }">
            <span v-if="!showSkeleton" :class="['num whitespace-nowrap text-label', row.is_expired ? 'text-expense' : 'text-secondary']">{{ formatDate(row.valid_until) }}</span>
          </template>
        </Column>
        <Column header="Total" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
          <template #body="{ data: row }">
            <Skeleton v-if="showSkeleton" width="6rem" class="ml-auto" />
            <span v-else class="num whitespace-nowrap font-semibold">{{ formatRupiah(row.total) }}</span>
          </template>
        </Column>
        <Column header="Status">
          <template #body="{ data: row }">
            <Tag v-if="!showSkeleton" :severity="quotationStatusTag(row.status).severity" :value="quotationStatusTag(row.status).label" />
          </template>
        </Column>
      </DataTable>
    </div>
  </div>
</template>
