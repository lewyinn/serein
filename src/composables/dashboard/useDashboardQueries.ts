import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { dashboardService } from '@/services/dashboard.service'
import { useAuthStore } from '@/stores/auth'
import type { CashflowHorizon, DashboardFilters, DashboardScope } from '@/types/dashboard'

export const dashboardKeys = {
  all: ['dashboards'] as const,
  overview: (scope: DashboardScope, filters?: DashboardFilters) => [...dashboardKeys.all, 'summary', scope, filters ?? {}] as const,
  cashflow: (scope: DashboardScope, days: CashflowHorizon) => [...dashboardKeys.all, 'cashflow', scope, days] as const,
}

export function useDashboardQuery(
  scope: MaybeRefOrGetter<DashboardScope>,
  filters?: MaybeRefOrGetter<DashboardFilters | undefined>,
) {
  const auth = useAuthStore()
  const scopeVal = computed(() => toValue(scope))
  const filterVal = computed(() => toValue(filters))
  return useQuery({
    queryKey: computed(() => dashboardKeys.overview(scopeVal.value, filterVal.value)),
    queryFn: () => dashboardService.getDashboard(scopeVal.value, filterVal.value),
    enabled: computed(() => auth.isAuthenticated),
  })
}

export function useCashflowProjectionQuery(
  scope: MaybeRefOrGetter<DashboardScope>,
  days: MaybeRefOrGetter<CashflowHorizon>,
) {
  const auth = useAuthStore()
  const scopeVal = computed(() => toValue(scope))
  const daysVal = computed(() => toValue(days))
  return useQuery({
    queryKey: computed(() => dashboardKeys.cashflow(scopeVal.value, daysVal.value)),
    queryFn: () => dashboardService.getCashflowProjection(scopeVal.value, daysVal.value),
    enabled: computed(() => auth.isAuthenticated),
  })
}
