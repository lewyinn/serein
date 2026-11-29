import { api, unwrap } from '@/services/http'
import type { ApiResponse } from '@/types/common'
import type { PnLReport, ReportPeriod, TaxReport } from '@/types/report'

/** Laporan bisnis. Bisnis mengikuti workspace aktif (header X-Serein-Workspace; all = gabungan semua bisnis). */
export const reportService = {
  async pnl(period: ReportPeriod): Promise<PnLReport> {
    return unwrap(await api.get<ApiResponse<PnLReport>>('v1/business-reports/pnl', { params: period }))
  },
  async taxes(period: ReportPeriod): Promise<TaxReport> {
    return unwrap(await api.get<ApiResponse<TaxReport>>('v1/business-reports/taxes', { params: period }))
  },
}
