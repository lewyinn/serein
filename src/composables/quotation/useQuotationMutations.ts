import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { contactKeys } from '@/composables/bizops/useBizOpsQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { dashboardKeys } from '@/composables/dashboard/useDashboardQueries'
import { invoiceKeys } from '@/composables/invoice/useInvoiceQueries'
import { projectKeys } from '@/composables/project/useProjectQueries'
import { quotationService } from '@/services/quotation.service'
import type { QuotationConvertInput, QuotationInput } from '@/types/quotation'

import { quotationKeys } from './useQuotationQueries'

function useInvalidateQuotations() {
  const qc = useQueryClient()
  return (id?: string) => {
    void qc.invalidateQueries({ queryKey: quotationKeys.lists() })
    if (id) void qc.invalidateQueries({ queryKey: quotationKeys.detail(id) })
    // Ringkasan kontak memuat daftar quotation miliknya.
    void qc.invalidateQueries({ queryKey: contactKeys.all })
  }
}

export function useCreateQuotationMutation() {
  const invalidate = useInvalidateQuotations()
  return useMutation({
    mutationFn: (body: QuotationInput) => quotationService.create(body),
    onSuccess: (res) => invalidate(res.quotation.id),
  })
}

export function useUpdateQuotationMutation() {
  const invalidate = useInvalidateQuotations()
  return useMutation({
    mutationFn: ({ id, body, etag }: { id: string; body: QuotationInput; etag?: string | null }) =>
      quotationService.update(id, body, etag),
    onSuccess: (_res, vars) => invalidate(vars.id),
  })
}

export function useDeleteQuotationMutation() {
  const invalidate = useInvalidateQuotations()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (id: string) => quotationService.remove(id),
    onSuccess: () => {
      invalidate()
      toast.success('Draft quotation dihapus')
    },
    onError: (err: Error) => toast.error(err, 'Gagal menghapus quotation'),
  })
}

export function useSendQuotationMutation() {
  const invalidate = useInvalidateQuotations()
  return useMutation({
    mutationFn: (id: string) => quotationService.send(id),
    onSuccess: (_res, id) => invalidate(id),
  })
}

export function useSetQuotationStatusMutation() {
  const invalidate = useInvalidateQuotations()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'accepted' | 'rejected' | 'sent' }) =>
      quotationService.setStatus(id, status),
    onSuccess: (_res, vars) => {
      invalidate(vars.id)
      const label = { accepted: 'Quotation ditandai diterima', rejected: 'Quotation ditandai ditolak', sent: 'Quotation dibuka lagi' }
      toast.success(label[vars.status])
    },
    onError: (err: Error) => toast.error(err, 'Gagal mengubah status quotation'),
  })
}

export function useConvertQuotationMutation() {
  const qc = useQueryClient()
  const invalidate = useInvalidateQuotations()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: QuotationConvertInput }) => quotationService.convert(id, body),
    onSuccess: (_res, vars) => {
      invalidate(vars.id)
      void qc.invalidateQueries({ queryKey: invoiceKeys.all })
      void qc.invalidateQueries({ queryKey: projectKeys.all })
      void qc.invalidateQueries({ queryKey: dashboardKeys.all })
    },
  })
}
