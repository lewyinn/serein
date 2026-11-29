import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { categoryKeys } from '@/composables/category/useCategoryQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { dashboardKeys } from '@/composables/dashboard/useDashboardQueries'
import { transactionKeys } from '@/composables/transaction/useTransactionQueries'
import { accountService } from '@/services/account.service'
import type { AccountInput, AccountPatch, ReconcileAccountInput } from '@/types/account'

import { accountKeys } from './useAccountQueries'

export function useCreateAccountMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (body: AccountInput) => accountService.create(body),
    onSuccess: (created) => {
      void qc.invalidateQueries({ queryKey: accountKeys.all })
      toast.success('Akun ditambahkan', created.name)
    },
  })
}

export function useUpdateAccountMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: AccountPatch }) => accountService.update(id, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: accountKeys.all })
    },
    onError: (err: Error) => {
      toast.error('Gagal memperbarui akun', err.message)
    },
  })
}

export function useDeleteAccountMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (id: string) => accountService.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: accountKeys.all })
      toast.success('Akun dihapus')
    },
    onError: (err: Error) => {
      toast.error('Gagal menghapus akun', err.message)
    },
  })
}

export function useReconcileAccountMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({
      id,
      body,
      idempotencyKey,
    }: {
      id: string
      body: ReconcileAccountInput
      idempotencyKey?: string
    }) => accountService.reconcile(id, body, idempotencyKey),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: accountKeys.all })
      void qc.invalidateQueries({ queryKey: transactionKeys.all })
      void qc.invalidateQueries({ queryKey: dashboardKeys.all })
      void qc.invalidateQueries({ queryKey: categoryKeys.all })
      if (res.difference === 0) {
        toast.info('Saldo sudah sesuai', res.account.name)
      } else {
        toast.success('Saldo akun disesuaikan', res.account.name)
      }
    },
  })
}
