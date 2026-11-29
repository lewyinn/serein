<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import TransactionDrawer from '@/components/domain/transaction/TransactionDrawer.vue'
import TransactionTable from '@/components/domain/transaction/TransactionTable.vue'
import { useScheduleTransactionsQuery } from '@/composables/schedule/useScheduleQueries'

const props = defineProps<{ scheduleId: string }>()

const LIMIT = 10
const page = ref(1)
watch(() => props.scheduleId, () => (page.value = 1))
const selectedId = ref<string | null>(null)

const historyQuery = useScheduleTransactionsQuery(() => props.scheduleId, page, LIMIT)
const rows = computed(() => historyQuery.data.value?.data ?? [])
const totalRecords = computed(() => historyQuery.data.value?.pagination.total_rows ?? 0)
const selectedTx = computed(() => rows.value.find((t) => t.id === selectedId.value) ?? null)
</script>

<template>
  <section class="flex flex-col gap-3" aria-labelledby="schedule-history">
    <h2 id="schedule-history" class="text-h2">Riwayat transaksi</h2>
    <div class="min-w-0 overflow-x-auto">
      <TransactionTable
        :rows="rows"
        :loading="historyQuery.isPending.value"
        :total-records="totalRecords"
        :page="page"
        :limit="LIMIT"
        @page="page = $event"
        @select="selectedId = $event.id"
      />
    </div>
    <TransactionDrawer :transaction-id="selectedId" :transaction="selectedTx" @close="selectedId = null" />
  </section>
</template>
