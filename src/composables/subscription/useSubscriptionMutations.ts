import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { calendarKeys } from '@/composables/calendar/useCalendarQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { formatDate } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import { subscriptionService } from '@/services/subscription.service'
import type { DateString } from '@/types/common'
import type { SubscriptionInput, SubscriptionPayInput } from '@/types/subscription'

import { subscriptionKeys } from './useSubscriptionQueries'

// Pembayaran membuat transaksi, jadi data keuangan & dashboard ikut disegarkan.
function useInvalidate() {
  const qc = useQueryClient()
  return (withLedger = false) => {
    void qc.invalidateQueries({ queryKey: subscriptionKeys.all })
    void qc.invalidateQueries({ queryKey: calendarKeys.all })
    if (withLedger) {
      void qc.invalidateQueries({ queryKey: ['transactions'] })
      void qc.invalidateQueries({ queryKey: ['accounts'] })
      void qc.invalidateQueries({ queryKey: ['dashboards'] })
    }
  }
}

export function useSaveSubscriptionMutation() {
  const invalidate = useInvalidate()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: SubscriptionInput }) =>
      id ? subscriptionService.replace(id, body) : subscriptionService.create(body),
    onSuccess: (sub, vars) => {
      invalidate()
      toast.success(vars.id ? 'Langganan diperbarui' : 'Langganan dibuat', `${sub.client_name} · ${sub.name}`)
    },
    onError: (err: Error) => toast.error(err, 'Gagal menyimpan langganan'),
  })
}

export function useSetSubscriptionActiveMutation() {
  const invalidate = useInvalidate()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => subscriptionService.setActive(id, active),
    onSuccess: (sub) => {
      invalidate()
      toast.success(sub.active ? 'Langganan diaktifkan' : 'Langganan dijeda', `${sub.client_name} · ${sub.name}`)
    },
    onError: (err: Error) => toast.error(err, 'Gagal mengubah status langganan'),
  })
}

export function useDeleteSubscriptionMutation() {
  const invalidate = useInvalidate()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (id: string) => subscriptionService.remove(id),
    onSuccess: () => {
      invalidate()
      toast.success('Langganan dihapus')
    },
    onError: (err: Error) => toast.error(err, 'Gagal menghapus langganan'),
  })
}

export function usePayBillMutation() {
  const invalidate = useInvalidate()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ id, dueOn, body }: { id: string; dueOn: DateString; body: SubscriptionPayInput }) => subscriptionService.pay(id, dueOn, body),
    onSuccess: (bill) => {
      invalidate(true)
      toast.success(
        'Pembayaran dicatat',
        `${bill.client_name} · ${formatRupiah(bill.amount)} ${bill.direction === 'expense' ? 'dicatat sebagai pengeluaran' : 'masuk ke pemasukan'}`,
      )
    },
    onError: (err: Error) => toast.error(err, 'Gagal mencatat pembayaran'),
  })
}

export function useSkipBillMutation() {
  const invalidate = useInvalidate()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ id, dueOn }: { id: string; dueOn: DateString }) => subscriptionService.skip(id, dueOn),
    onSuccess: (bill) => {
      invalidate()
      toast.success('Periode dilewati', `${bill.client_name} · ${formatDate(bill.due_on)}`)
    },
    onError: (err: Error) => toast.error(err, 'Gagal melewati periode'),
  })
}

export function useUndoBillMutation() {
  const invalidate = useInvalidate()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ id, dueOn }: { id: string; dueOn: DateString }) => subscriptionService.undo(id, dueOn),
    onSuccess: () => {
      invalidate(true)
      toast.success('Status periode dibatalkan')
    },
    onError: (err: Error) => toast.error(err, 'Gagal membatalkan status periode'),
  })
}
