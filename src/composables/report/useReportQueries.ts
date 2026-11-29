import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { usePermission } from '@/composables/common/usePermission'
import { reportService } from '@/services/report.service'
import { useAuthStore } from '@/stores/auth'
import type { ReportPeriod } from '@/types/report'

export const reportKeys = {
  all: ['business-reports'] as const,
  pnl: (p: ReportPeriod) => [...reportKeys.all, 'pnl', p] as const,
  taxes: (p: ReportPeriod) => [...reportKeys.all, 'taxes', p] as const,
}

function useEnabled() {
  const auth = useAuthStore()
  const { can } = usePermission()
  return computed(() => auth.isAuthenticated && can('finance.read'))
}

export function usePnLReportQuery(period: MaybeRefOrGetter<ReportPeriod>) {
  const enabled = useEnabled()
  const p = computed(() => toValue(period))
  return useQuery({
    queryKey: computed(() => reportKeys.pnl(p.value)),
    queryFn: () => reportService.pnl(p.value),
    enabled,
  })
}

/** `active` false menahan request sampai tab rekap pajak dibuka. */
export function useTaxReportQuery(period: MaybeRefOrGetter<ReportPeriod>, active: MaybeRefOrGetter<boolean> = true) {
  const enabled = useEnabled()
  const p = computed(() => toValue(period))
  return useQuery({
    queryKey: computed(() => reportKeys.taxes(p.value)),
    queryFn: () => reportService.taxes(p.value),
    enabled: computed(() => enabled.value && toValue(active)),
  })
}
