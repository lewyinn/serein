<script setup lang="ts">
import { PhArrowsInLineVertical, PhCaretDown, PhCaretUpDown } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable, { type DataTablePageEvent } from 'primevue/datatable'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import { computed, ref } from 'vue'

import { categoryIcon } from '@/lib/category-icons'
import { formatDayHeader } from '@/lib/dates'
import { formatRupiah, formatSigned } from '@/lib/money'
import { scopeTag, transactionStatusTag } from '@/lib/tags'
import type { Transaction } from '@/types/transaction'

const props = defineProps<{
  rows: Transaction[]
  loading: boolean
  totalRecords: number
  page: number
  limit: number
}>()
const emit = defineEmits<{ page: [page: number]; select: [row: Transaction] }>()

const COLUMNS = 5
const skeletonRows = computed(() =>
  Array.from({ length: 6 }, (_, i) => ({ id: `sk-${i}`, occurred_on: 'skeleton' }) as unknown as Transaction),
)
const value = computed(() => (props.loading && !props.rows.length ? skeletonRows.value : props.rows))
const showSkeleton = computed(() => props.loading && !props.rows.length)

const uniqueDates = computed(() => {
  const seen = new Set<string>()
  const list: string[] = []
  for (const row of value.value) {
    if (!seen.has(row.occurred_on)) {
      seen.add(row.occurred_on)
      list.push(row.occurred_on)
    }
  }
  return list
})

const collapsedDates = ref<Set<string>>(new Set())

const expandedDates = computed<string[]>({
  get: () => uniqueDates.value.filter((d) => !collapsedDates.value.has(d)),
  set: (next) => {
    const open = new Set(next)
    collapsedDates.value = new Set(uniqueDates.value.filter((d) => !open.has(d)))
  },
})

function isDateExpanded(date: string): boolean {
  return !collapsedDates.value.has(date)
}

function toggleDate(date: string) {
  if (showSkeleton.value) return
  const next = new Set(collapsedDates.value)
  if (next.has(date)) next.delete(date)
  else next.add(date)
  collapsedDates.value = next
}

const allCollapsed = computed(
  () => uniqueDates.value.length > 0 && uniqueDates.value.every((d) => collapsedDates.value.has(d)),
)

function toggleAllDates() {
  if (allCollapsed.value) {
    collapsedDates.value = new Set()
  } else {
    collapsedDates.value = new Set(uniqueDates.value)
  }
}

const countByDate = computed(() => {
  const map = new Map<string, number>()
  for (const t of props.rows) {
    map.set(t.occurred_on, (map.get(t.occurred_on) ?? 0) + 1)
  }
  return map
})

const netByDate = computed(() => {
  const map = new Map<string, number>()
  for (const t of props.rows) {
    if (t.status !== 'posted') continue
    if (t.kind === 'transfer') {
      if (t.transfer_fee > 0) {
        map.set(t.occurred_on, (map.get(t.occurred_on) ?? 0) - t.transfer_fee)
      }
      continue
    }
    map.set(t.occurred_on, (map.get(t.occurred_on) ?? 0) + (t.kind === 'income' ? t.amount : -t.amount))
  }
  return map
})

const amountClass = (t: Transaction) =>
  t.status !== 'posted' ? 'text-tertiary' : t.kind === 'income' ? 'text-income' : t.kind === 'expense' ? 'text-expense' : 'text-transfer'

function onPage(event: DataTablePageEvent) {
  emit('page', event.page + 1)
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <div v-if="!showSkeleton && uniqueDates.length > 1" class="flex justify-end">
      <Button
        type="button"
        text
        size="small"
        severity="secondary"
        :label="allCollapsed ? 'Buka semua tanggal' : 'Tutup semua tanggal'"
        @click="toggleAllDates"
      >
        <template #icon>
          <component :is="allCollapsed ? PhCaretUpDown : PhArrowsInLineVertical" class="size-3.5" aria-hidden="true" />
        </template>
      </Button>
    </div>

    <DataTable
      v-model:expanded-row-groups="expandedDates"
      :value="value"
      data-key="id"
      lazy
      paginator
      :rows="limit"
      :first="(page - 1) * limit"
      :total-records="totalRecords"
      :row-hover="!showSkeleton"
      row-group-mode="subheader"
      group-rows-by="occurred_on"
      expandable-row-groups
      :pt="{
        rowGroupHeader: { class: 'bg-surface-muted' },
        rowGroupHeaderCell: { colspan: COLUMNS, class: 'bg-surface-muted px-4 py-2' },
        rowToggleButton: { class: 'hidden' },
        bodyRow: { class: showSkeleton ? '' : 'cursor-pointer' },
      }"
      paginator-template="PrevPageLink PageLinks NextPageLink CurrentPageReport"
      current-page-report-template="{first}–{last} dari {totalRecords}"
      @page="onPage"
      @row-click="!showSkeleton && emit('select', $event.data as Transaction)"
    >
      <template #groupheader="{ data }">
        <Skeleton v-if="showSkeleton" width="10rem" />
        <div
          v-else
          class="flex w-full cursor-pointer select-none items-center justify-between gap-3"
          @click="toggleDate(data.occurred_on)"
        >
          <div class="flex min-w-0 items-center gap-2">
            <Button
              type="button"
              text
              rounded
              size="small"
              severity="secondary"
              class="size-6 p-0"
              :aria-expanded="isDateExpanded(data.occurred_on)"
              :aria-label="`${isDateExpanded(data.occurred_on) ? 'Tutup' : 'Buka'} transaksi ${formatDayHeader(data.occurred_on)}`"
              @click.stop="toggleDate(data.occurred_on)"
            >
              <template #icon>
                <PhCaretDown
                  :class="['size-4 transition-transform duration-150', !isDateExpanded(data.occurred_on) && '-rotate-90']"
                  aria-hidden="true"
                />
              </template>
            </Button>
            <span class="size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
            <span class="truncate text-label font-semibold tracking-tight text-ink">{{ formatDayHeader(data.occurred_on) }}</span>
            <span class="shrink-0 rounded-chip bg-surface px-1.5 py-0.5 text-caption text-tertiary">
              {{ countByDate.get(data.occurred_on) ?? 0 }} item
            </span>
          </div>
          <span class="num shrink-0 text-caption font-medium text-secondary">
            Net {{ formatRupiah(netByDate.get(data.occurred_on) ?? 0) }}
          </span>
        </div>
      </template>
      <template #empty>
        <p class="py-6 text-center text-label text-tertiary">Tidak ada transaksi untuk filter ini.</p>
      </template>

      <Column header="Kategori" :pt="{ columnHeaderContent: { class: 'ps-6 sm:ps-8' } }">
        <template #body="{ data: t }">
          <Skeleton v-if="showSkeleton" width="7rem" class="ms-6 sm:ms-8" />
          <span v-else class="flex items-center gap-2.5 ps-6 sm:ps-8">
            <span
              class="flex size-7 shrink-0 items-center justify-center rounded-chip bg-surface-muted"
              :style="{ color: t.category_color || undefined }"
            >
              <component :is="categoryIcon(t.category_icon)" class="size-4 shrink-0" aria-hidden="true" />
            </span>
            <span class="truncate font-medium text-ink">{{ t.kind === 'transfer' ? 'Transfer' : t.category_name || '—' }}</span>
          </span>
        </template>
      </Column>
      <Column header="Deskripsi">
        <template #body="{ data: t }">
          <Skeleton v-if="showSkeleton" width="10rem" />
          <div v-else class="flex min-w-0 flex-col">
            <span class="truncate">{{ t.description || '—' }}</span>
            <span v-if="t.business_name" class="truncate text-caption text-tertiary">{{ t.business_name }}</span>
          </div>
        </template>
      </Column>
      <Column header="Tipe">
        <template #body="{ data: t }">
          <div v-if="!showSkeleton" class="flex flex-wrap gap-1">
            <Tag v-if="t.scope" :severity="scopeTag(t.scope).severity" :value="scopeTag(t.scope).label" />
            <Tag v-if="t.status !== 'posted'" :severity="transactionStatusTag(t.status).severity" :value="transactionStatusTag(t.status).label" />
          </div>
        </template>
      </Column>
      <Column header="Akun">
        <template #body="{ data: t }">
          <Skeleton v-if="showSkeleton" width="5rem" />
          <span v-else class="truncate text-label text-secondary">
            {{ t.kind === 'transfer' ? `${t.account_name} → ${t.to_account_name}` : t.account_name }}
          </span>
        </template>
      </Column>
      <Column header="Nominal" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
        <template #body="{ data: t }">
          <Skeleton v-if="showSkeleton" width="6rem" class="ml-auto" />
          <div v-else class="flex flex-col items-end">
            <span :class="['num font-semibold', amountClass(t)]">{{ formatSigned(t.amount, t.kind) }}</span>
            <span v-if="t.kind === 'transfer' && t.transfer_fee > 0" class="num text-caption text-expense">
              Biaya admin -{{ formatRupiah(t.transfer_fee) }}
            </span>
          </div>
        </template>
      </Column>
    </DataTable>
  </div>
</template>
