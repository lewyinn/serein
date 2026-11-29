<script setup lang="ts">
import { PhCheck, PhSkipForward } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import { computed } from 'vue'

import { usePermission } from '@/composables/common/usePermission'
import { useUpdateTransactionMutation } from '@/composables/transaction/useTransactionMutations'
import { useTransactionsQuery } from '@/composables/transaction/useTransactionQueries'
import { formatDate } from '@/lib/dates'
import { formatSigned, type MoneyKind } from '@/lib/money'
import type { Scope } from '@/types/common'
import type { Transaction } from '@/types/transaction'

const props = withDefaults(defineProps<{ scope?: Scope }>(), { scope: 'personal' })

const { can } = usePermission()
const pendingFilters = computed(() => ({
  status: 'pending' as const,
  scope: props.scope,
  limit: 5,
}))
const pendingQuery = useTransactionsQuery(pendingFilters)
const updateMut = useUpdateTransactionMutation()

const pendingItems = computed(() => pendingQuery.data.value?.data ?? [])
const allPendingPath = computed(() =>
  props.scope === 'business' ? '/dashboard/business/transactions/pending' : '/dashboard/transactions/pending',
)

async function confirmItem(t: Transaction) {
  await updateMut.mutateAsync({ id: t.id, body: { status: 'posted' } })
}

async function skipItem(t: Transaction) {
  await updateMut.mutateAsync({ id: t.id, body: { status: 'skipped' } })
}

const amountClass = (kind: string) => (kind === 'income' ? 'text-income' : 'text-expense')
</script>

<template>
  <section class="flex flex-col gap-3" aria-labelledby="pending-title">
    <div class="flex items-center justify-between">
      <h2 id="pending-title" class="text-h2">Menunggu konfirmasi</h2>
      <RouterLink :to="allPendingPath" class="rounded-control text-label text-secondary hover:text-ink">Semua</RouterLink>
    </div>

    <p v-if="!pendingItems.length" class="text-label text-tertiary">Tidak ada transaksi yang menunggu.</p>
    <ul v-else class="flex flex-col divide-y divide-border">
      <li v-for="t in pendingItems" :key="t.id" class="flex flex-col gap-2 py-3 first:pt-0">
        <div class="flex items-start justify-between gap-3">
          <div class="flex min-w-0 flex-col gap-0.5">
            <span class="line-clamp-2 text-label font-medium text-ink">{{ t.description || t.category_name || 'Transaksi terjadwal' }}</span>
            <span class="text-caption text-tertiary">{{ formatDate(t.occurred_on) }} · {{ t.account_name }}</span>
          </div>
          <span :class="['num shrink-0 whitespace-nowrap font-semibold', amountClass(t.kind)]">{{ formatSigned(t.amount, t.kind as MoneyKind) }}</span>
        </div>
        <div v-if="can('finance.write')" class="flex gap-2">
          <Button label="Konfirmasi" size="small" :loading="updateMut.isPending.value" @click="confirmItem(t)">
            <template #icon><PhCheck class="size-4" aria-hidden="true" /></template>
          </Button>
          <Button label="Lewati" size="small" severity="secondary" text :loading="updateMut.isPending.value" @click="skipItem(t)">
            <template #icon><PhSkipForward class="size-4" aria-hidden="true" /></template>
          </Button>
        </div>
      </li>
    </ul>
  </section>
</template>
