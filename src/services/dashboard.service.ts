import { api, unwrap } from '@/services/http'
import type { ApiResponse } from '@/types/common'
import type { CashflowHorizon, CashflowProjection, Dashboard, DashboardFilters, DashboardScope } from '@/types/dashboard'

export const dashboardService = {
  async getDashboard(scope: DashboardScope, filters?: DashboardFilters): Promise<Dashboard> {
    const res = await api.get<ApiResponse<Dashboard>>(`v1/dashboards/${scope}`, { params: filters })
    return unwrap(res)
  },
  async getCashflowProjection(scope: DashboardScope, days: CashflowHorizon = 30): Promise<CashflowProjection> {
    const res = await api.get<ApiResponse<CashflowProjection>>(`v1/dashboards/${scope}/cashflow-projection`, {
      params: { days },
    })
    return unwrap(res)
  },
}
