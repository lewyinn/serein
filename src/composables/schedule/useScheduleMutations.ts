import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { accountKeys } from '@/composables/account/useAccountQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { dashboardKeys } from '@/composables/dashboard/useDashboardQueries'
import { transactionKeys } from '@/composables/transaction/useTransactionQueries'
import { scheduleService } from '@/services/schedule.service'
import type { ScheduleInput, SchedulePatch } from '@/types/schedule'

import { scheduleKeys } from './useScheduleQueries'

export function useCreateScheduleMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (body: ScheduleInput) => scheduleService.create(body),
    onSuccess: (created) => {
      void qc.invalidateQueries({ queryKey: scheduleKeys.all })
      void qc.invalidateQueries({ queryKey: transactionKeys.all })
      void qc.invalidateQueries({ queryKey: accountKeys.all })
      void qc.invalidateQueries({ queryKey: dashboardKeys.all })
      toast.success('Jadwal dibuat', created.name)
    },
  })
}

export function useUpdateScheduleMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: SchedulePatch }) => scheduleService.update(id, body),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: scheduleKeys.all })
      void qc.invalidateQueries({ queryKey: scheduleKeys.detail(vars.id) })
      void qc.invalidateQueries({ queryKey: transactionKeys.all })
      void qc.invalidateQueries({ queryKey: accountKeys.all })
      void qc.invalidateQueries({ queryKey: dashboardKeys.all })
    },
    onError: (err: Error) => {
      toast.error('Gagal memperbarui jadwal', err.message)
    },
  })
}

export function useDeleteScheduleMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (id: string) => scheduleService.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: scheduleKeys.all })
      void qc.invalidateQueries({ queryKey: dashboardKeys.all })
      toast.success('Jadwal dihapus')
    },
    onError: (err: Error) => {
      toast.error('Gagal menghapus jadwal', err.message)
    },
  })
}
