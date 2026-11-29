<script setup lang="ts">
import Column from 'primevue/column'
import DataTable, { type DataTablePageEvent } from 'primevue/datatable'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import { computed } from 'vue'

import { formatDate, formatRelativeDay, toApiDate } from '@/lib/dates'
import { groupStatus, INVOICE_STATUS_LABEL, sortByStatusGroup } from '@/lib/invoice-status'
import { formatRupiah } from '@/lib/money'
import { invoiceStatusTag, OVERDUE_TAG } from '@/lib/tags'
import type { Invoice } from '@/types/invoice'

const props = withDefaults(
  defineProps<{
    rows: Invoice[]
    loading: boolean
    totalRecords: number
    page: number
    limit: number
    showProject?: boolean
  }>(),
  { showProject: true },
)
const emit = defineEmits<{ page: [page: number]; select: [row: Invoice] }>()

const showSkeleton = computed(() => props.loading && !props.rows.length)
const value = computed(() =>
  showSkeleton.value
    ? (Array.from({ length: 5 }, (_, i) => ({ id: `sk-${i}`, _group: 'skeleton' })) as unknown as Array<Invoice & { _group: string }>)
    : sortByStatusGroup(props.rows).map((r) => ({ ...r, _group: groupStatus(r) })),
)
const columns = computed(() => (props.showProject ? 8 : 7))
const today = toApiDate(new Date())
const isLate = (inv: Invoice) => inv.is_overdue || (['sent', 'partially_paid'].includes(inv.status) && inv.due_date < today)

function onPage(event: DataTablePageEvent) {
  emit('page', event.page + 1)
}
</script>

<template>
  <DataTable
    :value="value"
    data-key="id"
    lazy
    paginator
    :rows="limit"
    :first="(page - 1) * limit"
    :total-records="totalRecords"
    :row-hover="!showSkeleton"
    row-group-mode="subheader"
    group-rows-by="_group"
    :pt="{ rowGroupHeaderCell: { colspan: columns }, bodyRow: { class: showSkeleton ? '' : 'cursor-pointer' } }"
    paginator-template="PrevPageLink PageLinks NextPageLink CurrentPageReport"
    current-page-report-template="{first}–{last} dari {totalRecords}"
    @page="onPage"
    @row-click="!showSkeleton && emit('select', $event.data as Invoice)"
  >
    <template #groupheader="{ data }">
      <Skeleton v-if="showSkeleton" width="8rem" />
      <span v-else class="font-semibold">{{ INVOICE_STATUS_LABEL[data._group as keyof typeof INVOICE_STATUS_LABEL] }}</span>
    </template>
    <template #empty>
      <p class="py-6 text-center text-label text-tertiary">Tidak ada invoice untuk filter ini.</p>
    </template>

    <Column header="Nomor">
      <template #body="{ data: inv }">
        <Skeleton v-if="showSkeleton" width="7rem" />
        <span v-else class="num whitespace-nowrap font-mono text-label">{{ inv.number ?? 'DRAFT' }}</span>
      </template>
    </Column>
    <Column header="Customer">
      <template #body="{ data: inv }">
        <Skeleton v-if="showSkeleton" width="8rem" />
        <div v-else class="flex min-w-0 flex-col">
          <span class="truncate">{{ inv.customer?.name || '—' }}</span>
          <span v-if="inv.customer?.company" class="truncate text-caption text-tertiary">{{ inv.customer.company }}</span>
        </div>
      </template>
    </Column>
    <Column v-if="showProject" header="Project">
      <template #body="{ data: inv }">
        <span v-if="!showSkeleton" class="truncate text-label text-secondary">{{ inv.project_name || '—' }}</span>
      </template>
    </Column>
    <Column header="Terbit">
      <template #body="{ data: inv }">
        <span v-if="!showSkeleton" class="num whitespace-nowrap text-label text-secondary">{{ formatDate(inv.issue_date) }}</span>
      </template>
    </Column>
    <Column header="Jatuh tempo">
      <template #body="{ data: inv }">
        <span v-if="!showSkeleton" :class="['whitespace-nowrap text-label', isLate(inv) ? 'text-expense' : 'text-secondary']" v-tooltip.top="formatDate(inv.due_date)">
          {{ ['paid', 'void', 'draft'].includes(inv.status) ? formatDate(inv.due_date) : formatRelativeDay(inv.due_date) }}
        </span>
      </template>
    </Column>
    <Column header="Total" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
      <template #body="{ data: inv }">
        <Skeleton v-if="showSkeleton" width="6rem" class="ml-auto" />
        <span v-else class="num whitespace-nowrap font-semibold">{{ formatRupiah(inv.total) }}</span>
      </template>
    </Column>
    <Column header="Sisa" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
      <template #body="{ data: inv }">
        <span v-if="!showSkeleton" :class="['num whitespace-nowrap', inv.amount_due > 0 && inv.status !== 'void' ? '' : 'text-tertiary']">
          {{ inv.status === 'void' || inv.status === 'draft' ? '—' : formatRupiah(inv.amount_due) }}
        </span>
      </template>
    </Column>
    <Column header="Status">
      <template #body="{ data: inv }">
        <div v-if="!showSkeleton" class="flex flex-wrap gap-1">
          <Tag :severity="invoiceStatusTag(inv.status).severity" :value="invoiceStatusTag(inv.status).label" />
          <Tag v-if="inv.is_overdue && inv.status !== 'overdue'" :severity="OVERDUE_TAG.severity" :value="OVERDUE_TAG.label" />
        </div>
      </template>
    </Column>
  </DataTable>
</template>
