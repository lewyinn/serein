<script setup lang="ts">
import Card from 'primevue/card'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import SelectButton from 'primevue/selectbutton'
import Tag from 'primevue/tag'
import { computed, ref } from 'vue'

import { formatSigned, type MoneyKind } from '@/lib/money'
import { scopeTag } from '@/lib/tags'

const view = ref<'overview' | 'personal' | 'business'>('overview')
const views = [
  { label: 'Overview', value: 'overview' },
  { label: 'Personal', value: 'personal' },
  { label: 'Bisnis', value: 'business' },
]

interface Row {
  id: number
  desc: string
  meta: string
  scope: 'personal' | 'business'
  kind: MoneyKind
  amount: number
}

const personal: Row[] = [
  { id: 1, desc: 'Gaji November', meta: 'BCA', scope: 'personal', kind: 'income', amount: 12500000 },
  { id: 2, desc: 'Makan siang', meta: 'GoPay', scope: 'personal', kind: 'expense', amount: 45000 },
  { id: 3, desc: 'Listrik rumah', meta: 'BCA', scope: 'personal', kind: 'expense', amount: 450000 },
  { id: 4, desc: 'Bensin', meta: 'Cash', scope: 'personal', kind: 'expense', amount: 120000 },
]
const business: Row[] = [
  { id: 5, desc: 'Pembayaran INV/2026/11/0007', meta: 'Studio Rapi · BCA', scope: 'business', kind: 'income', amount: 7500000 },
  { id: 6, desc: 'Langganan hosting', meta: 'Studio Rapi · Kartu kredit', scope: 'business', kind: 'expense', amount: 350000 },
  { id: 7, desc: 'Lisensi font', meta: 'Studio Rapi · BCA', scope: 'business', kind: 'expense', amount: 600000 },
  { id: 8, desc: 'Uang muka proyek', meta: 'Studio Rapi · BCA', scope: 'business', kind: 'income', amount: 3000000 },
]
const byView: Record<typeof view.value, Row[]> = {
  overview: [personal[0]!, business[0]!, business[1]!, personal[1]!],
  personal,
  business,
}
const visibleRows = computed(() => byView[view.value])
const amountClass = (kind: string) => (kind === 'income' ? 'text-income' : 'text-expense')
</script>

<template>
  <Card>
    <template #content>
      <div class="flex flex-col gap-4">
        <SelectButton v-model="view" :options="views" option-label="label" option-value="value" :allow-empty="false" aria-label="Pilih dashboard" />
        <DataTable :value="visibleRows" data-key="id" size="small">
          <Column header="Transaksi">
            <template #body="{ data }">
              <div class="flex flex-col">
                <span>{{ data.desc }}</span>
                <span class="text-caption text-tertiary">{{ data.meta }}</span>
              </div>
            </template>
          </Column>
          <Column header="Tipe">
            <template #body="{ data }">
              <Tag :severity="scopeTag(data.scope).severity" :value="scopeTag(data.scope).label" />
            </template>
          </Column>
          <Column header="Nominal" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
            <template #body="{ data }">
              <span :class="['num font-semibold', amountClass(data.kind)]">{{ formatSigned(data.amount, data.kind) }}</span>
            </template>
          </Column>
        </DataTable>
      </div>
    </template>
  </Card>
</template>
