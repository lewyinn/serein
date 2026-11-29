<script setup lang="ts">
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Tag from 'primevue/tag'
import { computed } from 'vue'
import { useRouter } from 'vue-router'

import EmptyState from '@/components/shared/EmptyState.vue'
import { useInvoicesQuery } from '@/composables/invoice/useInvoiceQueries'
import { formatRelativeDay, toApiDate } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import { invoiceStatusTag } from '@/lib/tags'
import type { Invoice } from '@/types/invoice'

const router = useRouter()
const today = toApiDate(new Date())

const invQuery = useInvoicesQuery({ limit: 50 })
const data = computed(() =>
  (invQuery.data.value?.data ?? []).filter(
    (inv) => inv.status === 'sent' || inv.status === 'partially_paid' || inv.status === 'overdue',
  ),
)

function open(row: Invoice) {
  void router.push(`/dashboard/invoices/${row.id}`)
}
</script>

<template>
  <EmptyState
    v-if="!invQuery.isPending.value && data.length === 0"
    title="Semua invoice lunas"
    description="Tidak ada tagihan yang menunggu pembayaran."
  />
  <div v-else-if="data.length > 0" class="min-w-0 overflow-x-auto">
    <DataTable
      :value="data"
      data-key="id"
      size="small"
      row-hover
      :pt="{ bodyRow: { class: 'cursor-pointer' } }"
      @row-click="open($event.data as Invoice)"
    >
      <Column header="Nomor">
        <template #body="{ data: row }">
          <span class="whitespace-nowrap font-mono text-label">{{ row.number ?? 'DRAFT' }}</span>
        </template>
      </Column>
      <Column header="Klien">
        <template #body="{ data: row }">
          <span class="whitespace-nowrap">{{ row.customer?.name }}</span>
        </template>
      </Column>
      <Column header="Jatuh tempo">
        <template #body="{ data: row }">
          <span :class="['whitespace-nowrap text-label', row.due_date < today ? 'text-expense' : 'text-secondary']">
            {{ formatRelativeDay(row.due_date) }}
          </span>
        </template>
      </Column>
      <Column header="Sisa" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
        <template #body="{ data: row }">
          <span class="num whitespace-nowrap font-semibold">{{ formatRupiah(row.amount_due) }}</span>
        </template>
      </Column>
      <Column header="Status">
        <template #body="{ data: row }">
          <Tag :severity="invoiceStatusTag(row.status).severity" :value="invoiceStatusTag(row.status).label" class="whitespace-nowrap" />
        </template>
      </Column>
    </DataTable>
  </div>
</template>
