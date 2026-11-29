import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { useAppToast } from '@/composables/common/useAppToast'
import { dashboardKeys } from '@/composables/dashboard/useDashboardQueries'
import { categoryService } from '@/services/category.service'
import type { CategoryInput, CategoryPatch } from '@/types/category'

import { categoryKeys } from './useCategoryQueries'

export function useCreateCategoryMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (body: CategoryInput) => categoryService.create(body),
    onSuccess: (created) => {
      void qc.invalidateQueries({ queryKey: categoryKeys.all })
      void qc.invalidateQueries({ queryKey: dashboardKeys.all })
      toast.success('Kategori ditambahkan', created.name)
    },
  })
}

export function useUpdateCategoryMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: CategoryPatch }) => categoryService.update(id, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: categoryKeys.all })
      void qc.invalidateQueries({ queryKey: dashboardKeys.all })
    },
    onError: (err: Error) => {
      toast.error('Gagal memperbarui kategori', err.message)
    },
  })
}

export function useDeleteCategoryMutation() {
  const qc = useQueryClient()
  const toast = useAppToast()
  return useMutation({
    mutationFn: (id: string) => categoryService.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: categoryKeys.all })
      void qc.invalidateQueries({ queryKey: dashboardKeys.all })
      toast.success('Kategori dihapus')
    },
    onError: (err: Error) => {
      toast.error('Gagal menghapus kategori', err.message)
    },
  })
}
