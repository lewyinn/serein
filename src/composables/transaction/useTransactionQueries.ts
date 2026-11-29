import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { transactionService } from '@/services/transaction.service'
import { useAuthStore } from '@/stores/auth'
import type { TransactionFilters } from '@/types/transaction'

export const transactionKeys = {
  all: ['transactions'] as const,
  lists: () => [...transactionKeys.all, 'list'] as const,
  list: (filters?: TransactionFilters) => [...transactionKeys.lists(), filters ?? {}] as const,
  details: () => [...transactionKeys.all, 'detail'] as const,
  detail: (id: string) => [...transactionKeys.details(), id] as const,
  attachments: (txId: string) => [...transactionKeys.all, 'attachments', txId] as const,
}

export function useTransactionsQuery(
  filters?: MaybeRefOrGetter<TransactionFilters | undefined>,
  enabled?: MaybeRefOrGetter<boolean>,
) {
  const auth = useAuthStore()
  const filterVal = computed(() => toValue(filters))
  const gateVal = computed(() => (enabled === undefined ? true : Boolean(toValue(enabled))))
  return useQuery({
    queryKey: computed(() => transactionKeys.list(filterVal.value)),
    queryFn: () => transactionService.list(filterVal.value),
    enabled: computed(() => auth.isAuthenticated && gateVal.value),
  })
}

export function useTransactionQuery(id: MaybeRefOrGetter<string | null>) {
  const auth = useAuthStore()
  const idVal = computed(() => toValue(id))
  return useQuery({
    queryKey: computed(() => transactionKeys.detail(idVal.value ?? '')),
    queryFn: () => transactionService.get(idVal.value!),
    enabled: computed(() => auth.isAuthenticated && !!idVal.value),
  })
}

export function useTransactionAttachmentsQuery(txId: MaybeRefOrGetter<string | null>) {
  const auth = useAuthStore()
  const idVal = computed(() => toValue(txId))
  return useQuery({
    queryKey: computed(() => transactionKeys.attachments(idVal.value ?? '')),
    queryFn: () => transactionService.listAttachments(idVal.value!),
    enabled: computed(() => auth.isAuthenticated && !!idVal.value),
  })
}
