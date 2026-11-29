<script setup lang="ts">
import { PhChecks } from '@phosphor-icons/vue'
import Paginator, { type PageState } from 'primevue/paginator'
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'

import PendingTransactionItem from '@/components/domain/transaction/PendingTransactionItem.vue'
import EmptyState from '@/components/shared/EmptyState.vue'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { useUpdateTransactionMutation } from '@/composables/transaction/useTransactionMutations'
import { useTransactionsQuery } from '@/composables/transaction/useTransactionQueries'
import type { Scope } from '@/types/common'

const route = useRoute()
const { can } = usePermission()
const LIMIT = 20
const page = ref(1)

const isBusinessMode = computed(() => route.path.startsWith('/dashboard/business'))
const pendingFilters = computed(() => ({
  status: 'pending' as const,
  scope: (isBusinessMode.value ? 'business' : 'personal') as Scope,
  page: page.value,
  limit: LIMIT,
}))
const pendingQuery = useTransactionsQuery(pendingFilters)
const updateMut = useUpdateTransactionMutation()

const rows = computed(() => pendingQuery.data.value?.data ?? [])
const total = computed(() => pendingQuery.data.value?.pagination.total_rows ?? 0)

usePageHeader(
  () => (isBusinessMode.value ? 'Konfirmasi Transaksi Bisnis' : 'Menunggu Konfirmasi Pribadi'),
  () => (total.value ? `${total.value} transaksi dari jadwal perlu dicek` : 'Semua sudah beres'),
)

function onPage(event: PageState) {
  page.value = event.page + 1
}

async function onConfirm(id: string, patch: { amount?: number; occurred_on?: string }) {
  await updateMut.mutateAsync({
    id,
    body: {
      status: 'posted',
      amount: patch.amount,
      occurred_on: patch.occurred_on,
    },
  })
}

async function onSkip(id: string) {
  await updateMut.mutateAsync({
    id,
    body: { status: 'skipped' },
  })
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <EmptyState
      v-if="!pendingQuery.isPending.value && !rows.length"
      :icon="PhChecks"
      title="Tidak ada yang menunggu"
      description="Transaksi dari jadwal mode konfirmasi akan muncul di sini saat jatuh tempo."
    />

    <template v-else-if="rows.length">
      <PendingTransactionItem
        v-for="t in rows"
        :key="t.id"
        :transaction="t"
        :can-write="can('finance.write')"
        @confirm="onConfirm"
        @skip="onSkip"
      />
      <Paginator
        v-if="total > LIMIT"
        :rows="LIMIT"
        :total-records="total"
        :first="(page - 1) * LIMIT"
        template="PrevPageLink PageLinks NextPageLink"
        @page="onPage"
      />
    </template>
  </div>
</template>
