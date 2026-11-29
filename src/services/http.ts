import axios, { type AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'

import type { AuthToken } from '@/types/auth'
import { ApiError, type ApiFieldError, type ApiResponse, type Paginated, type PaginatedResponse } from '@/types/common'

const baseURL = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api/').replace(/\/+$/, '') + '/'

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

interface AuthBridge {
  getToken: () => string | null
  onRefreshed: (payload: AuthToken) => void
  onUnauthorized: () => void
}

let bridge: AuthBridge = {
  getToken: () => null,
  onRefreshed: () => undefined,
  onUnauthorized: () => undefined,
}

export function configureHttpAuth(next: AuthBridge) {
  bridge = next
}

/** Workspace aktif (all | personal | id bisnis) dikirim di setiap request lewat header. */
let workspaceProvider: () => string = () => 'all'

export function configureWorkspaceHeader(provider: () => string) {
  workspaceProvider = provider
}

/** Request login: 401 di sini tidak boleh memicu refresh otomatis. */
const CREDENTIAL_PATHS = new Set(['v1/sessions/refresh', 'v1/sessions/demo', 'v1/auth/options'])

function isCredentialRequest(config?: InternalAxiosRequestConfig): boolean {
  if (!config?.url) return false
  const clean = config.url.replace(/^\/+/, '').split('?')[0] ?? ''
  return CREDENTIAL_PATHS.has(clean)
}

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

let isRefreshing = false
let waiters: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = []

function flushWaiters(err: unknown, token: string | null = null) {
  waiters.forEach((w) => {
    if (err || !token) w.reject(err)
    else w.resolve(token)
  })
  waiters = []
}

async function performRefresh(): Promise<string> {
  const run = async (): Promise<string> => {
    const res = await axios.post<ApiResponse<AuthToken>>(
      `${baseURL}v1/sessions/refresh`,
      {},
      { withCredentials: true, headers: { Accept: 'application/json' } },
    )
    const payload = res.data.data
    bridge.onRefreshed(payload)
    return payload.token
  }

  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request('clario-auth-refresh', run)
  }
  return run()
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  const ax = error as AxiosError<{ message?: string; error?: unknown }>
  if (!ax.response) {
    return new ApiError(0, 'Tidak dapat terhubung ke server API')
  }
  const { status, data, headers } = ax.response
  const message = data?.message || 'Permintaan gagal diproses'
  const fieldErrors: ApiFieldError[] = Array.isArray(data?.error)
    ? data.error.filter((e): e is ApiFieldError => typeof e?.field === 'string' && typeof e?.message === 'string')
    : []
  const retryRaw = headers?.['retry-after']
  const retryAfter = retryRaw ? Number(retryRaw) || undefined : undefined
  const raw = data?.error
  const details = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : undefined
  const code = typeof details?.code === 'string' ? details.code : undefined
  return new ApiError(status, message, fieldErrors, retryAfter, { code, details })
}

api.interceptors.request.use((config) => {
  const token = bridge.getToken()
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`
  }
  // Request boleh menimpa workspace sendiri (mis. halaman Akun yang selalu 'all').
  if (!config.headers['X-Serein-Workspace']) config.headers['X-Serein-Workspace'] = workspaceProvider()
  return config
})

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as RetryConfig | undefined
    const status = error.response?.status

    if (status === 401 && original && !original._retry && !isCredentialRequest(original)) {
      original._retry = true

      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          waiters.push({ resolve, reject })
        }).then((newToken) => {
          original.headers.Authorization = `Bearer ${newToken}`
          return api(original)
        })
      }

      isRefreshing = true
      try {
        const newToken = await performRefresh()
        flushWaiters(null, newToken)
        original.headers.Authorization = `Bearer ${newToken}`
        return api(original)
      } catch (refreshErr) {
        flushWaiters(refreshErr, null)
        bridge.onUnauthorized()
        return Promise.reject(toApiError(refreshErr))
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(toApiError(error))
  },
)

export function unwrap<T>(res: AxiosResponse<ApiResponse<T>>): T {
  return res.data.data
}

export function unwrapPage<T, S = undefined>(res: AxiosResponse<PaginatedResponse<T, S>>): Paginated<T, S> {
  return {
    data: res.data.data ?? [],
    pagination: res.data.pagination,
    summary: res.data.summary,
  }
}
