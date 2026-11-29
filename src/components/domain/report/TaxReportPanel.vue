<script setup lang="ts">
import { PhBank, PhClockCounterClockwise, PhReceipt } from '@phosphor-icons/vue'
import Card from 'primevue/card'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Tag from 'primevue/tag'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import StatCard from '@/components/shared/StatCard.vue'
import { formatDate } from '@/lib/dates'
import { formatPercent, formatRupiah } from '@/lib/money'
import { invoiceStatusTag } from '@/lib/tags'
import type { Money } from '@/types/common'
import type { TaxReport, TaxReportRow } from '@/types/report'

const props = defineProps<{ report: TaxReport | null; loading?: boolean }>()

interface Section {
  key: string
  title: string
  hint: string
  rows: TaxReportRow[]
  total: Money
}

const sections = computed<Section[]>(() => {
  const r = props.report
  if (!r) return []
  return [
    { key: 'collected', title: 'PPN dipungut', hint: 'Dari invoice yang sudah lunas. Perlu disetor.', rows: r.collected, total: r.total_collected },
    { key: 'withheld', title: 'PPh dipotong klien', hint: 'Dipotong klien saat membayar. Minta bukti potongnya.', rows: r.withheld, total: r.total_withheld },
    { key: 'projected', title: 'Proyeksi dari invoice belum lunas', hint: 'Pajak yang akan muncul saat invoice ini dibayar.', rows: r.projected, total: r.total_projected },
  ]
})
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="grid gap-4 sm:grid-cols-3">
      <StatCard label="PPN dipungut" :icon="PhReceipt" :value="report?.total_collected" :loading="loading" hint="Dari invoice lunas" />
      <StatCard label="PPh dipotong klien" :icon="PhBank" :value="report?.total_withheld" :loading="loading" hint="Dari invoice lunas" />
      <StatCard
        label="Proyeksi pajak"
        :icon="PhClockCounterClockwise"
        :value="report?.total_projected"
        :loading="loading"
        :hint="`${report?.projected_pending ?? 0} invoice belum lunas`"
      />
    </div>

    <Card v-for="s in sections" :key="s.key">
      <template #title>
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <div class="flex flex-col">
            <h3 class="text-h2">{{ s.title }}</h3>
            <span class="text-caption font-normal text-tertiary">{{ s.hint }}</span>
          </div>
          <span class="num text-label text-ink">{{ formatRupiah(s.total) }}</span>
        </div>
      </template>
      <template #content>
        <div class="min-w-0 overflow-x-auto">
          <DataTable :value="s.rows" :data-key="(row: TaxReportRow) => `${row.invoice_id}-${row.tax_name}`" size="small">
            <template #empty>
              <p class="py-4 text-center text-label text-tertiary">Tidak ada data di periode ini.</p>
            </template>
            <Column header="Invoice">
              <template #body="{ data: row }">
                <div class="flex flex-col gap-0.5">
                  <RouterLink :to="`/dashboard/invoices/${row.invoice_id}`" class="num whitespace-nowrap rounded-control font-mono text-label text-ink underline underline-offset-2">
                    {{ row.invoice_number || 'DRAFT' }}
                  </RouterLink>
                  <span class="whitespace-nowrap text-caption text-tertiary">{{ formatDate(row.issue_date) }}</span>
                </div>
              </template>
            </Column>
            <Column header="Klien">
              <template #body="{ data: row }">
                <div class="flex min-w-0 flex-col gap-0.5">
                  <span class="truncate text-label">{{ row.customer_name || '—' }}</span>
                  <span class="num whitespace-nowrap text-caption text-tertiary">NPWP {{ row.customer_npwp || '—' }}</span>
                </div>
              </template>
            </Column>
            <Column header="Pajak">
              <template #body="{ data: row }">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="whitespace-nowrap text-label">{{ row.tax_name }} <span class="num text-tertiary">{{ formatPercent(row.rate, 2) }}</span></span>
                  <Tag v-if="s.key === 'projected'" :severity="invoiceStatusTag(row.status).severity" :value="invoiceStatusTag(row.status).label" />
                </div>
              </template>
            </Column>
            <Column header="DPP" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
              <template #body="{ data: row }">
                <span class="num whitespace-nowrap text-label text-secondary">{{ formatRupiah(row.dpp) }}</span>
              </template>
            </Column>
            <Column header="Nominal" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
              <template #body="{ data: row }">
                <span class="num whitespace-nowrap text-label font-semibold">{{ formatRupiah(row.amount) }}</span>
              </template>
            </Column>
          </DataTable>
        </div>
      </template>
    </Card>
  </div>
</template>
