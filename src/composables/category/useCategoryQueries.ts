import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { categoryService } from '@/services/category.service'
import { useAuthStore } from '@/stores/auth'
import type { CategoryBudgetFilters, CategoryFilters } from '@/types/category'

export const categoryKeys = {
  all: ['categories'] as const,
  lists: () => [...categoryKeys.all, 'list'] as const,
  list: (filters?: CategoryFilters) => [...categoryKeys.lists(), filters ?? {}] as const,
  budgets: () => [...categoryKeys.all, 'budgets'] as const,
  budget: (filters?: CategoryBudgetFilters) => [...categoryKeys.budgets(), filters ?? {}] as const,
}

export function useCategoriesQuery(filters?: MaybeRefOrGetter<CategoryFilters | undefined>) {
  const auth = useAuthStore()
  const filterVal = computed(() => toValue(filters))
  return useQuery({
    queryKey: computed(() => categoryKeys.list(filterVal.value)),
    queryFn: () => categoryService.list(filterVal.value),
    enabled: computed(() => auth.isAuthenticated),
  })
}

export function useCategoryBudgetsQuery(
  filters?: MaybeRefOrGetter<CategoryBudgetFilters | undefined>,
  enabled?: MaybeRefOrGetter<boolean>,
) {
  const auth = useAuthStore()
  const filterVal = computed(() => toValue(filters))
  const gateVal = computed(() => (enabled === undefined ? true : Boolean(toValue(enabled))))
  return useQuery({
    queryKey: computed(() => categoryKeys.budget(filterVal.value)),
    queryFn: () => categoryService.budgetSummary(filterVal.value),
    enabled: computed(() => auth.isAuthenticated && gateVal.value),
  })
}
