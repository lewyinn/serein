import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { useAppToast } from '@/composables/common/useAppToast'
import { businessService } from '@/services/business.service'
import type { BusinessInput } from '@/types/business'

import { businessKeys } from './useBusinessQueries'

/** Nama bisnis tampil di transaksi, project, jadwal, langganan, invoice, dan dashboard. */
const DEPENDENT_KEYS = ['transactions', 'projects', 'schedules', 'subscriptions', 'invoices', 'dashboards', 'calendar']

function useInvalidate() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: businessKeys.all })
    DEPENDENT_KEYS.forEach((k) => void qc.invalidateQueries({ queryKey: [k] }))
  }
}

export function useSaveBusinessMutation() {
  const invalidate = useInvalidate()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: BusinessInput }) =>
      id ? businessService.replace(id, body) : businessService.create(body),
    onSuccess: (biz, vars) => {
      invalidate()
      toast.success(vars.id ? 'Bisnis diperbarui' : 'Bisnis dibuat', biz.name)
    },
    onError: (err: Error) => toast.error(err, 'Gagal menyimpan bisnis'),
  })
}

export function useDeleteBusinessMutation() {
  const invalidate = useInvalidate()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (id: string) => businessService.remove(id),
    onSuccess: () => {
      invalidate()
      toast.success('Bisnis dihapus')
    },
    onError: (err: Error) => toast.error(err, 'Gagal menghapus bisnis'),
  })
}
