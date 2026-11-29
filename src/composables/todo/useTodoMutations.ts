import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { calendarKeys } from '@/composables/calendar/useCalendarQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { formatDate } from '@/lib/dates'
import { todoService } from '@/services/productivity.service'
import type { TodoInput, TodoPatch, TodoStatus } from '@/types/productivity'

import { todoKeys } from './useTodoQueries'

function useInvalidateTodos() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: todoKeys.all })
    void qc.invalidateQueries({ queryKey: calendarKeys.all })
  }
}

export function useCreateTodoMutation() {
  const invalidate = useInvalidateTodos()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (body: TodoInput) => todoService.create(body),
    onSuccess: () => invalidate(),
    onError: (err: Error) => toast.error(err, 'Gagal membuat to-do'),
  })
}

export function useUpdateTodoMutation() {
  const invalidate = useInvalidateTodos()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: TodoPatch }) => todoService.update(id, body),
    onSuccess: (res) => {
      invalidate()
      if (res.next?.due_date) toast.success('To-do berikutnya dibuat', `${res.next.title} · ${formatDate(res.next.due_date)}`)
    },
    onError: (err: Error) => toast.error(err, 'Gagal menyimpan to-do'),
  })
}

export function useDeleteTodoMutation() {
  const invalidate = useInvalidateTodos()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (id: string) => todoService.remove(id),
    onSuccess: () => {
      invalidate()
      toast.success('To-do dihapus')
    },
    onError: (err: Error) => toast.error(err, 'Gagal menghapus to-do'),
  })
}

export function useReorderTodosMutation() {
  const invalidate = useInvalidateTodos()
  return useMutation({
    mutationFn: ({ status, ids }: { status: TodoStatus; ids: string[] }) => todoService.reorder(status, ids),
    onSettled: () => invalidate(),
  })
}
