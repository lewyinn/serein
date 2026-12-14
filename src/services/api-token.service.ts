import { api, unwrap } from '@/services/http'
import type { APIToken, CreateAPITokenInput, CreateAPITokenResponse } from '@/types/api-token'
import type { ApiResponse } from '@/types/common'

export const apiTokenService = {
  async list(): Promise<APIToken[]> {
    const res = await api.get<ApiResponse<APIToken[]>>('v1/api-tokens')
    return unwrap(res) ?? []
  },
  async create(body: CreateAPITokenInput): Promise<CreateAPITokenResponse> {
    const res = await api.post<ApiResponse<CreateAPITokenResponse>>('v1/api-tokens', body)
    return unwrap(res)
  },
  async revoke(id: string): Promise<void> {
    await api.delete(`v1/api-tokens/${id}`)
  },
}
