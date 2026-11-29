import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { todoService } from '@/services/productivity.service'
import { useAuthStore } from '@/stores/auth'
import type { TodoFilters } from '@/types/productivity'

export const todoKeys = {
  all: ['todos'] as const,
  list: (filters?: TodoFilters) => [...todoKeys.all, 'list', filters ?? {}] as const,
  detail: (id: string) => [...todoKeys.all, 'detail', id] as const,
  tags: () => [...todoKeys.all, 'tags'] as const,
}

export function useTodosQuery(filters?: MaybeRefOrGetter<TodoFilters | undefined>) {
  const auth = useAuthStore()
  const fVal = computed(() => toValue(filters))
  return useQuery({
    queryKey: computed(() => todoKeys.list(fVal.value)),
    queryFn: () => todoService.list(fVal.value),
    enabled: computed(() => auth.isAuthenticated),
  })
}

export function useTodoQuery(id: MaybeRefOrGetter<string | null>) {
  const auth = useAuthStore()
  const idVal = computed(() => toValue(id) ?? '')
  return useQuery({
    queryKey: computed(() => todoKeys.detail(idVal.value)),
    queryFn: () => todoService.get(idVal.value),
    enabled: computed(() => auth.isAuthenticated && !!idVal.value),
  })
}

export function useTodoTagsQuery() {
  const auth = useAuthStore()
  return useQuery({
    queryKey: todoKeys.tags(),
    queryFn: () => todoService.tags(),
    enabled: computed(() => auth.isAuthenticated),
  })
}
