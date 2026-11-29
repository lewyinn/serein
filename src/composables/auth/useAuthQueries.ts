import { useQuery } from '@tanstack/vue-query'
import { computed } from 'vue'

import { authService } from '@/services/auth.service'
import { useAuthStore } from '@/stores/auth'

export const authKeys = {
  all: ['auth'] as const,
  loginOptions: () => [...authKeys.all, 'login-options'] as const,
  me: () => [...authKeys.all, 'me'] as const,
  sessions: () => [...authKeys.all, 'sessions'] as const,
}

/** Cara masuk yang dibuka server: login Google sudah dikonfigurasi atau belum, dan demo aktif atau tidak. */
export function useLoginOptionsQuery() {
  return useQuery({
    queryKey: authKeys.loginOptions(),
    queryFn: () => authService.loginOptions(),
    staleTime: 60 * 1000,
  })
}

export function useMeQuery() {
  const auth = useAuthStore()
  return useQuery({
    queryKey: authKeys.me(),
    queryFn: () => authService.me(),
    enabled: computed(() => auth.isAuthenticated),
  })
}

/** Daftar sesi hanya untuk pemilik; akun demo dipakai banyak pengunjung sekaligus. */
export function useSessionsQuery() {
  const auth = useAuthStore()
  return useQuery({
    queryKey: authKeys.sessions(),
    queryFn: () => authService.sessions(),
    enabled: computed(() => auth.isAuthenticated && auth.isDeveloper),
  })
}
