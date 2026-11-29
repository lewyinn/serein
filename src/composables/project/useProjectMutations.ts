import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { useAppToast } from '@/composables/common/useAppToast'
import { projectService } from '@/services/project.service'
import type { ProjectInput, ProjectPatch } from '@/types/project'

import { projectKeys } from './useProjectQueries'

export function useCreateProjectMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (body: ProjectInput) => projectService.create(body),
    onSuccess: (created) => {
      void qc.invalidateQueries({ queryKey: projectKeys.all })
      toast.success('Project dibuat', created.name)
    },
  })
}

export function useUpdateProjectMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ProjectPatch }) => projectService.update(id, body),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: projectKeys.all })
      void qc.invalidateQueries({ queryKey: projectKeys.detail(vars.id) })
    },
  })
}

export function useDeleteProjectMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (id: string) => projectService.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: projectKeys.all })
      toast.success('Project dihapus')
    },
    onError: (err: Error) => {
      toast.error('Gagal menghapus project', err.message)
    },
  })
}
