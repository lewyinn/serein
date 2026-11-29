import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { usePermission } from '@/composables/common/usePermission'
import { subscriptionService } from '@/services/subscription.service'
import { useAuthStore } from '@/stores/auth'

export const subscriptionKeys = {
  all: ['subscriptions'] as const,
  list: () => [...subscriptionKeys.all, 'list'] as const,
  bills: (id: string) => [...subscriptionKeys.all, 'bills', id] as const,
  due: () => [...subscriptionKeys.all, 'due'] as const,
  summary: () => [...subscriptionKeys.all, 'summary'] as const,
}

function useEnabled() {
  const auth = useAuthStore()
  const { can } = usePermission()
  return computed(() => auth.isAuthenticated && can('finance.read'))
}

export function useSubscriptionsQuery() {
  const enabled = useEnabled()
  return useQuery({ queryKey: subscriptionKeys.list(), queryFn: () => subscriptionService.list(), enabled })
}

/** MRR, biaya platform per bulan, dan arus kas rutin bersih workspace aktif. */
export function useSubscriptionSummaryQuery() {
  const enabled = useEnabled()
  return useQuery({ queryKey: subscriptionKeys.summary(), queryFn: () => subscriptionService.summary(), enabled })
}

export function useSubscriptionBillsQuery(id: MaybeRefOrGetter<string | null>) {
  const enabled = useEnabled()
  const idVal = computed(() => toValue(id) ?? '')
  return useQuery({
    queryKey: computed(() => subscriptionKeys.bills(idVal.value)),
    queryFn: () => subscriptionService.bills(idVal.value),
    enabled: computed(() => enabled.value && !!idVal.value),
  })
}

/** Tagihan yang perlu diingatkan: terlambat, jatuh tempo hari ini, atau dalam jendela H-N. */
export function useDueBillsQuery() {
  const enabled = useEnabled()
  return useQuery({
    queryKey: subscriptionKeys.due(),
    queryFn: () => subscriptionService.dueBills(),
    enabled,
    refetchInterval: 15 * 60 * 1000,
  })
}
