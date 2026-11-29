import { api, unwrapPage } from '@/services/http'
import type { AuditLog, AuditLogFilters } from '@/types/audit'
import type { PaginatedResponse } from '@/types/common'

export const auditService = {
  list: (params: AuditLogFilters) =>
    api.get<PaginatedResponse<AuditLog>>('v1/audit-logs', { params }).then(unwrapPage),
  /** Ekspor CSV. Paginasi diabaikan; server mengirim maks 10.000 baris terbaru. */
  async exportCsv(params: Omit<AuditLogFilters, 'page' | 'limit'>): Promise<Blob> {
    const res = await api.get<Blob>('v1/audit-logs', { params: { ...params, format: 'csv' }, responseType: 'blob' })
    return res.data
  },
}
