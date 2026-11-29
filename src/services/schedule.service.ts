import { api, unwrap, unwrapPage } from '@/services/http'
import type { ApiResponse, Paginated, PaginatedResponse, Scope } from '@/types/common'
import type {
  OccurrencePreviewQuery,
  Schedule,
  ScheduleInput,
  ScheduleOccurrences,
  SchedulePatch,
} from '@/types/schedule'
import type { Transaction, TransactionSummary } from '@/types/transaction'

export const scheduleService = {
  async list(active?: boolean, scope?: Scope): Promise<Schedule[]> {
    const params: { active?: boolean; scope?: Scope } = {}
    if (active !== undefined) params.active = active
    if (scope !== undefined) params.scope = scope
    const res = await api.get<ApiResponse<Schedule[]>>('v1/schedules', { params })
    return unwrap(res) ?? []
  },
  async get(id: string): Promise<Schedule> {
    const res = await api.get<ApiResponse<Schedule>>(`v1/schedules/${id}`)
    return unwrap(res)
  },
  async create(body: ScheduleInput): Promise<Schedule> {
    const res = await api.post<ApiResponse<Schedule>>('v1/schedules', body)
    return unwrap(res)
  },
  async update(id: string, body: SchedulePatch): Promise<Schedule> {
    const res = await api.patch<ApiResponse<Schedule>>(`v1/schedules/${id}`, body)
    return unwrap(res)
  },
  async remove(id: string): Promise<void> {
    await api.delete(`v1/schedules/${id}`)
  },
  async listTransactions(id: string, page = 1, limit = 10): Promise<Paginated<Transaction, TransactionSummary>> {
    const res = await api.get<PaginatedResponse<Transaction, TransactionSummary>>(`v1/schedules/${id}/transactions`, {
      params: { page, limit },
    })
    return unwrapPage(res)
  },
  async previewOccurrences(query: OccurrencePreviewQuery): Promise<ScheduleOccurrences> {
    const res = await api.get<ApiResponse<ScheduleOccurrences>>('v1/schedule-occurrences', {
      params: query,
    })
    return unwrap(res)
  },
}
