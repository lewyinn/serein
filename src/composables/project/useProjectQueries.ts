import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { projectService } from '@/services/project.service'
import { useAuthStore } from '@/stores/auth'
import type { ProjectFilters } from '@/types/project'

export const projectKeys = {
  all: ['projects'] as const,
  lists: () => [...projectKeys.all, 'list'] as const,
  list: (filters?: ProjectFilters) => [...projectKeys.lists(), filters ?? {}] as const,
  details: () => [...projectKeys.all, 'detail'] as const,
  detail: (id: string) => [...projectKeys.details(), id] as const,
  transactions: (id: string, page: number) => [...projectKeys.all, 'transactions', id, page] as const,
  invoices: (id: string, page: number) => [...projectKeys.all, 'invoices', id, page] as const,
}

export function useProjectsQuery(filters?: MaybeRefOrGetter<ProjectFilters | undefined>) {
  const auth = useAuthStore()
  const filterVal = computed(() => toValue(filters))
  return useQuery({
    queryKey: computed(() => projectKeys.list(filterVal.value)),
    queryFn: () => projectService.list(filterVal.value),
    enabled: computed(() => auth.isAuthenticated),
  })
}

export function useProjectQuery(id: MaybeRefOrGetter<string>) {
  const auth = useAuthStore()
  const idVal = computed(() => toValue(id))
  return useQuery({
    queryKey: computed(() => projectKeys.detail(idVal.value)),
    queryFn: () => projectService.get(idVal.value),
    enabled: computed(() => auth.isAuthenticated && !!idVal.value),
  })
}

export function useProjectTransactionsQuery(id: MaybeRefOrGetter<string>, page: MaybeRefOrGetter<number>, limit = 20) {
  const auth = useAuthStore()
  const idVal = computed(() => toValue(id))
  const pageVal = computed(() => toValue(page))
  return useQuery({
    queryKey: computed(() => projectKeys.transactions(idVal.value, pageVal.value)),
    queryFn: () => projectService.listTransactions(idVal.value, pageVal.value, limit),
    enabled: computed(() => auth.isAuthenticated && !!idVal.value),
  })
}

export function useProjectInvoicesQuery(id: MaybeRefOrGetter<string>, page: MaybeRefOrGetter<number>, limit = 20) {
  const auth = useAuthStore()
  const idVal = computed(() => toValue(id))
  const pageVal = computed(() => toValue(page))
  return useQuery({
    queryKey: computed(() => projectKeys.invoices(idVal.value, pageVal.value)),
    queryFn: () => projectService.listInvoices(idVal.value, pageVal.value, limit),
    enabled: computed(() => auth.isAuthenticated && !!idVal.value),
  })
}
