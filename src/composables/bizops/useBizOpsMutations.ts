import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { useAppToast } from '@/composables/common/useAppToast'
import { catalogService, contactService } from '@/services/bizops.service'
import type { CatalogServiceInput, ContactInput } from '@/types/bizops'
import { ApiError } from '@/types/common'

import { catalogKeys, contactKeys } from './useBizOpsQueries'

export function useSaveContactMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: ContactInput }) =>
      id ? contactService.replace(id, body) : contactService.create(body),
    onSuccess: (c, vars) => {
      void qc.invalidateQueries({ queryKey: contactKeys.all })
      toast.success(vars.id ? 'Kontak diperbarui' : 'Kontak dibuat', c.name)
    },
    onError: (err: Error) => toast.error(err, 'Gagal menyimpan kontak'),
  })
}

export function useDeleteContactMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (id: string) => contactService.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: contactKeys.all })
      toast.success('Kontak dihapus')
    },
    // 409 = kontak masih dipakai; halaman menawarkan arsip sebagai gantinya.
    onError: (err: Error) => {
      if (!(err instanceof ApiError && err.status === 409)) toast.error(err, 'Gagal menghapus kontak')
    },
  })
}

export function useSaveCatalogMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: CatalogServiceInput }) =>
      id ? catalogService.replace(id, body) : catalogService.create(body),
    onSuccess: (s, vars) => {
      void qc.invalidateQueries({ queryKey: catalogKeys.all })
      toast.success(vars.id ? 'Layanan diperbarui' : 'Layanan dibuat', s.name)
    },
    onError: (err: Error) => toast.error(err, 'Gagal menyimpan layanan'),
  })
}

export function useDeleteCatalogMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (id: string) => catalogService.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: catalogKeys.all })
      toast.success('Layanan dihapus')
    },
    onError: (err: Error) => toast.error(err, 'Gagal menghapus layanan'),
  })
}
