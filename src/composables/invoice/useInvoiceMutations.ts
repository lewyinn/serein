import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { accountKeys } from '@/composables/account/useAccountQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { dashboardKeys } from '@/composables/dashboard/useDashboardQueries'
import { projectKeys } from '@/composables/project/useProjectQueries'
import { transactionKeys } from '@/composables/transaction/useTransactionQueries'
import { invoiceService } from '@/services/invoice.service'
import type { InvoiceInput, InvoicePatch, InvoicePaymentInput } from '@/types/invoice'

import { invoiceKeys } from './useInvoiceQueries'

function invalidateFinanceAndProject(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: invoiceKeys.all })
  void qc.invalidateQueries({ queryKey: projectKeys.all })
  void qc.invalidateQueries({ queryKey: dashboardKeys.all })
  void qc.invalidateQueries({ queryKey: accountKeys.all })
  void qc.invalidateQueries({ queryKey: transactionKeys.all })
}

export function useCreateInvoiceMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: InvoiceInput) => invoiceService.create(body),
    onSuccess: () => {
      invalidateFinanceAndProject(qc)
    },
  })
}

export function useUpdateInvoiceMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body, etag }: { id: string; body: InvoicePatch; etag?: string | null }) =>
      invoiceService.update(id, body, etag),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: invoiceKeys.detail(vars.id) })
      invalidateFinanceAndProject(qc)
    },
  })
}

export function useDeleteInvoiceMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (id: string) => invoiceService.remove(id),
    onSuccess: () => {
      invalidateFinanceAndProject(qc)
      toast.success('Draft invoice dihapus')
    },
    onError: (err: Error) => {
      toast.error('Gagal menghapus invoice', err.message)
    },
  })
}

export function useShareLinkMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => invoiceService.ensureShareLink(id),
    onSuccess: (_data, id) => {
      void qc.invalidateQueries({ queryKey: invoiceKeys.detail(id) })
    },
  })
}

export function useRevokeShareLinkMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (id: string) => invoiceService.revokeShareLink(id),
    onSuccess: (_data, id) => {
      void qc.invalidateQueries({ queryKey: invoiceKeys.detail(id) })
      toast.info('Link publik dicabut')
    },
    onError: (err: Error) => {
      toast.error('Gagal mencabut link publik', err.message)
    },
  })
}

export function useRecordPaymentMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ id, body, idempotencyKey }: { id: string; body: InvoicePaymentInput; idempotencyKey?: string }) =>
      invoiceService.recordPayment(id, body, idempotencyKey),
    onSuccess: (payment, vars) => {
      void qc.invalidateQueries({ queryKey: invoiceKeys.detail(vars.id) })
      invalidateFinanceAndProject(qc)
      toast.success('Pembayaran dicatat', `Rp ${payment.amount.toLocaleString('id-ID')}`)
    },
  })
}

export function useDeletePaymentMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ id, paymentId }: { id: string; paymentId: string }) =>
      invoiceService.deletePayment(id, paymentId),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: invoiceKeys.detail(vars.id) })
      invalidateFinanceAndProject(qc)
      toast.success('Pembayaran dihapus')
    },
    onError: (err: Error) => {
      toast.error('Gagal menghapus pembayaran', err.message)
    },
  })
}
