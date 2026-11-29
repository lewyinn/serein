import { api, unwrap } from '@/services/http'
import type { ApiResponse } from '@/types/common'
import type { Settings, SettingsPatch } from '@/types/settings'

export const settingsService = {
  async get(): Promise<Settings> {
    const res = await api.get<ApiResponse<Settings>>('v1/settings')
    return unwrap(res)
  },
  async update(body: SettingsPatch): Promise<Settings> {
    const res = await api.patch<ApiResponse<Settings>>('v1/settings', body)
    return unwrap(res)
  },
}
