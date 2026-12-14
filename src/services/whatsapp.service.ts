import { api, unwrap } from '@/services/http'
import type { ApiResponse } from '@/types/common'
import type { ClaudeModelOption, WhatsAppConfig, WhatsAppConfigInput, WhatsAppStatus } from '@/types/whatsapp'

export const whatsappService = {
  async getConfig(): Promise<WhatsAppConfig> {
    const res = await api.get<ApiResponse<WhatsAppConfig>>('v1/whatsapp/config')
    return unwrap(res)
  },
  async updateConfig(body: WhatsAppConfigInput): Promise<WhatsAppConfig> {
    const res = await api.put<ApiResponse<WhatsAppConfig>>('v1/whatsapp/config', body)
    return unwrap(res)
  },
  async listModels(): Promise<ClaudeModelOption[]> {
    const res = await api.get<ApiResponse<ClaudeModelOption[]>>('v1/whatsapp/models')
    return unwrap(res) ?? []
  },
  async status(): Promise<WhatsAppStatus> {
    const res = await api.get<ApiResponse<WhatsAppStatus>>('v1/whatsapp/status')
    return unwrap(res)
  },
  async connect(): Promise<WhatsAppStatus> {
    const res = await api.post<ApiResponse<WhatsAppStatus>>('v1/whatsapp/connect')
    return unwrap(res)
  },
  async disconnect(): Promise<void> {
    await api.post('v1/whatsapp/disconnect')
  },
}
