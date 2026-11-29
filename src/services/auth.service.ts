import axios from 'axios'

import { api, unwrap } from '@/services/http'
import type { AuthToken, LoginOptions, Me, Session, UpdateMeInput, User } from '@/types/auth'
import type { ApiResponse } from '@/types/common'

const rawBaseURL = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api/').replace(/\/+$/, '') + '/'

export const authService = {
  loginOptions: () => api.get<ApiResponse<LoginOptions>>('v1/auth/options').then(unwrap),

  /** Login Google berjalan lewat pengalihan browser, jadi alamat ini dibuka dengan navigasi, bukan fetch. */
  googleLoginUrl: () => `${rawBaseURL}v1/auth/google`,

  loginDemo: () => api.post<ApiResponse<AuthToken>>('v1/sessions/demo').then(unwrap),

  refresh: () =>
    axios
      .post<ApiResponse<AuthToken>>(`${rawBaseURL}v1/sessions/refresh`, {}, { withCredentials: true, headers: { Accept: 'application/json' } })
      .then((res) => res.data.data),

  logout: () => api.delete('v1/sessions/current').then(() => undefined),

  sessions: () => api.get<ApiResponse<Session[]>>('v1/sessions').then(unwrap),

  revokeSession: (id: string) => api.delete(`v1/sessions/${id}`).then(() => undefined),

  revokeOtherSessions: () => api.delete('v1/sessions', { params: { scope: 'others' } }).then(() => undefined),

  me: () => api.get<ApiResponse<Me>>('v1/me').then(unwrap),

  updateMe: (body: UpdateMeInput) => api.patch<ApiResponse<User>>('v1/me', body).then(unwrap),
}
