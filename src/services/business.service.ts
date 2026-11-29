import { api, unwrap } from '@/services/http'
import type { Business, BusinessInput } from '@/types/business'
import type { ApiResponse } from '@/types/common'

export const businessService = {
  async list(includeArchived = false): Promise<Business[]> {
    const res = await api.get<ApiResponse<Business[]>>('v1/businesses', {
      params: includeArchived ? { include_archived: true } : undefined,
    })
    return unwrap(res) ?? []
  },
  async get(id: string): Promise<Business> {
    return unwrap(await api.get<ApiResponse<Business>>(`v1/businesses/${id}`))
  },
  async create(body: BusinessInput): Promise<Business> {
    return unwrap(await api.post<ApiResponse<Business>>('v1/businesses', body))
  },
  async replace(id: string, body: BusinessInput): Promise<Business> {
    return unwrap(await api.put<ApiResponse<Business>>(`v1/businesses/${id}`, body))
  },
  async remove(id: string): Promise<void> {
    await api.delete(`v1/businesses/${id}`)
  },
}
