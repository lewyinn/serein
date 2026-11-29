import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { accountKeys } from '@/composables/account/useAccountQueries'
import { categoryKeys } from '@/composables/category/useCategoryQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { dashboardKeys } from '@/composables/dashboard/useDashboardQueries'
import { transactionService } from '@/services/transaction.service'
import type { TransactionInput, TransactionPatch } from '@/types/transaction'

import { transactionKeys } from './useTransactionQueries'

export function useCreateTransactionMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: TransactionInput; idempotencyKey?: string }) =>
      transactionService.create(body, idempotencyKey),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: transactionKeys.all })
      void qc.invalidateQueries({ queryKey: accountKeys.all })
      void qc.invalidateQueries({ queryKey: categoryKeys.budgets() })
      void qc.invalidateQueries({ queryKey: dashboardKeys.all })
      toast.success('Transaksi dicatat')
    },
  })
}

export function useUpdateTransactionMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: TransactionPatch }) => transactionService.update(id, body),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: transactionKeys.all })
      void qc.invalidateQueries({ queryKey: transactionKeys.detail(vars.id) })
      void qc.invalidateQueries({ queryKey: accountKeys.all })
      void qc.invalidateQueries({ queryKey: categoryKeys.budgets() })
      void qc.invalidateQueries({ queryKey: dashboardKeys.all })
      toast.success('Transaksi diperbarui')
    },
  })
}

export function useDeleteTransactionMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (id: string) => transactionService.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: transactionKeys.all })
      void qc.invalidateQueries({ queryKey: accountKeys.all })
      void qc.invalidateQueries({ queryKey: categoryKeys.budgets() })
      void qc.invalidateQueries({ queryKey: dashboardKeys.all })
      toast.success('Transaksi dihapus')
    },
    onError: (err: Error) => {
      toast.error('Gagal menghapus transaksi', err.message)
    },
  })
}

export function useUploadAttachmentMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ txId, file }: { txId: string; file: File }) => transactionService.uploadAttachment(txId, file),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: transactionKeys.attachments(vars.txId) })
      void qc.invalidateQueries({ queryKey: transactionKeys.detail(vars.txId) })
      void qc.invalidateQueries({ queryKey: transactionKeys.lists() })
      toast.success('Lampiran ditambahkan')
    },
    onError: (err: Error) => {
      toast.error('Gagal mengunggah lampiran', err.message)
    },
  })
}

export function useDeleteAttachmentMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ attachmentId }: { txId: string; attachmentId: string }) =>
      transactionService.deleteAttachment(attachmentId),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: transactionKeys.attachments(vars.txId) })
      void qc.invalidateQueries({ queryKey: transactionKeys.detail(vars.txId) })
      void qc.invalidateQueries({ queryKey: transactionKeys.lists() })
      toast.success('Lampiran dihapus')
    },
    onError: (err: Error) => {
      toast.error('Gagal menghapus lampiran', err.message)
    },
  })
}
