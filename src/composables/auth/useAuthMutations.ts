import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { useAppToast } from '@/composables/common/useAppToast'
import { authService } from '@/services/auth.service'
import { useAuthStore } from '@/stores/auth'
import type { UpdateMeInput } from '@/types/auth'

import { authKeys } from './useAuthQueries'

/** Masuk sebagai akun demo tanpa kredensial, lalu memuat profil dan izinnya. */
export function useDemoLoginMutation() {
  const auth = useAuthStore()
  return useMutation({
    mutationFn: async () => {
      const tokenPayload = await authService.loginDemo()
      auth.setSession(tokenPayload)
      auth.setMe(await authService.me())
      return tokenPayload
    },
  })
}

export function useLogoutMutation() {
  const auth = useAuthStore()
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: () => authService.logout(),
    onSettled: () => {
      auth.clearSession()
      qc.clear()
      toast.info('Berhasil keluar')
    },
  })
}

export function useUpdateMeMutation() {
  const auth = useAuthStore()
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (body: UpdateMeInput) => authService.updateMe(body),
    onSuccess: (user) => {
      auth.updateProfile({ name: user.name })
      void qc.invalidateQueries({ queryKey: authKeys.me() })
      toast.success('Profil disimpan')
    },
    onError: (err: Error) => {
      toast.error('Gagal menyimpan profil', err.message)
    },
  })
}

export function useRevokeSessionMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (id: string) => authService.revokeSession(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: authKeys.sessions() })
      toast.success('Sesi dicabut')
    },
    onError: (err: Error) => {
      toast.error('Gagal mencabut sesi', err.message)
    },
  })
}

export function useRevokeOtherSessionsMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: () => authService.revokeOtherSessions(),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: authKeys.sessions() })
      toast.success('Semua sesi lain dicabut')
    },
    onError: (err: Error) => {
      toast.error('Gagal mencabut sesi lain', err.message)
    },
  })
}
