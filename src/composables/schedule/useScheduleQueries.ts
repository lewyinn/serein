import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { scheduleService } from '@/services/schedule.service'
import { useAuthStore } from '@/stores/auth'
import type { Scope } from '@/types/common'
import type { OccurrencePreviewQuery } from '@/types/schedule'

export const scheduleKeys = {
  all: ['schedules'] as const,
  lists: () => [...scheduleKeys.all, 'list'] as const,
  list: (active?: boolean, scope?: Scope) => [...scheduleKeys.lists(), { active, scope }] as const,
  details: () => [...scheduleKeys.all, 'detail'] as const,
  detail: (id: string) => [...scheduleKeys.details(), id] as const,
  transactions: (id: string, page: number) => [...scheduleKeys.all, 'transactions', id, page] as const,
  preview: (query: OccurrencePreviewQuery | null) => [...scheduleKeys.all, 'preview', query] as const,
}

export function useSchedulesQuery(
  active?: MaybeRefOrGetter<boolean | undefined>,
  scope?: MaybeRefOrGetter<Scope | undefined>,
) {
  const auth = useAuthStore()
  const activeVal = computed(() => toValue(active))
  const scopeVal = computed(() => toValue(scope))
  return useQuery({
    queryKey: computed(() => scheduleKeys.list(activeVal.value, scopeVal.value)),
    queryFn: () => scheduleService.list(activeVal.value, scopeVal.value),
    enabled: computed(() => auth.isAuthenticated),
  })
}

export function useScheduleQuery(id: MaybeRefOrGetter<string | null>) {
  const auth = useAuthStore()
  const idVal = computed(() => toValue(id))
  return useQuery({
    queryKey: computed(() => scheduleKeys.detail(idVal.value ?? '')),
    queryFn: () => scheduleService.get(idVal.value!),
    enabled: computed(() => auth.isAuthenticated && !!idVal.value),
  })
}

export function useScheduleTransactionsQuery(id: MaybeRefOrGetter<string>, page: MaybeRefOrGetter<number>, limit = 10) {
  const auth = useAuthStore()
  const idVal = computed(() => toValue(id))
  const pageVal = computed(() => toValue(page))
  return useQuery({
    queryKey: computed(() => scheduleKeys.transactions(idVal.value, pageVal.value)),
    queryFn: () => scheduleService.listTransactions(idVal.value, pageVal.value, limit),
    enabled: computed(() => auth.isAuthenticated && !!idVal.value),
  })
}

export function useSchedulePreviewQuery(query: MaybeRefOrGetter<OccurrencePreviewQuery | null>) {
  const auth = useAuthStore()
  const queryVal = computed(() => toValue(query))
  return useQuery({
    queryKey: computed(() => scheduleKeys.preview(queryVal.value)),
    queryFn: () => scheduleService.previewOccurrences(queryVal.value!),
    enabled: computed(() => auth.isAuthenticated && !!queryVal.value),
  })
}
