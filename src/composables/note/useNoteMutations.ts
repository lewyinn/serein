import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { useAppToast } from '@/composables/common/useAppToast'
import { noteService } from '@/services/productivity.service'
import type { NoteInput, NotePatch } from '@/types/productivity'

import { noteKeys } from './useNoteQueries'

export function useCreateNoteMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: NoteInput) => noteService.create(body),
    onSuccess: () => void qc.invalidateQueries({ queryKey: noteKeys.tree() }),
  })
}

/** Dipakai autosave: hanya tree yang di-invalidate bila judul/ikon/struktur berubah. */
export function useUpdateNoteMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body, etag }: { id: string; body: NotePatch; etag?: string }) => noteService.update(id, body, etag),
    onSuccess: (res, vars) => {
      qc.setQueryData(noteKeys.detail(vars.id), res)
      const b = vars.body
      if (b.title !== undefined || b.icon !== undefined || b.is_favorite !== undefined || b.parent_id !== undefined || b.clear_parent || b.position !== undefined) {
        void qc.invalidateQueries({ queryKey: noteKeys.tree() })
      }
    },
  })
}

export function useDeleteNoteMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (id: string) => noteService.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: noteKeys.all })
      toast.success('Catatan dihapus')
    },
    onError: (err: Error) => toast.error(err, 'Gagal menghapus catatan'),
  })
}
