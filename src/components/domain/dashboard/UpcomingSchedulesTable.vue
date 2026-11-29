<script setup lang="ts">
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'

import EmptyState from '@/components/shared/EmptyState.vue'
import { formatDate, formatRelativeDay } from '@/lib/dates'
import { formatSigned, type MoneyKind } from '@/lib/money'
import type { UpcomingScheduleItem } from '@/types/dashboard'

defineProps<{ items: UpcomingScheduleItem[] }>()

const amountClass = (kind: string) => (kind === 'income' ? 'text-income' : kind === 'expense' ? 'text-expense' : 'text-transfer')
</script>

<template>
  <EmptyState
    v-if="items.length === 0"
    title="Tidak ada jadwal minggu ini"
    description="Buat jadwal untuk gaji, langganan, atau tagihan rutin agar tercatat otomatis."
  />
  <div v-else class="min-w-0 overflow-x-auto">
    <DataTable :value="items" data-key="schedule_id" size="small">
      <Column header="Tanggal">
        <template #body="{ data: row }">
          <div class="flex flex-col">
            <span class="whitespace-nowrap text-label">{{ formatRelativeDay(row.date) }}</span>
            <span class="whitespace-nowrap text-caption text-tertiary">{{ formatDate(row.date) }}</span>
          </div>
        </template>
      </Column>
      <Column header="Jadwal">
        <template #body="{ data: row }">
          <div class="flex flex-col">
            <span>{{ row.name }}</span>
            <span class="text-caption text-tertiary">{{ row.account_name }}</span>
          </div>
        </template>
      </Column>
      <Column header="Nominal" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
        <template #body="{ data: row }">
          <span :class="['num whitespace-nowrap font-semibold', amountClass(row.kind)]">{{ formatSigned(row.amount, row.kind as MoneyKind) }}</span>
        </template>
      </Column>
    </DataTable>
  </div>
</template>
