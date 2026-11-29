import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { dashboardKeys } from '@/composables/dashboard/useDashboardQueries'
import { setDisplayDateFormat } from '@/lib/dates'
import { settingsService } from '@/services/settings.service'
import type { SettingsPatch } from '@/types/settings'

import { settingsKeys } from './keys'

export function useUpdateSettingsMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: SettingsPatch) => settingsService.update(body),
    onSuccess: async (saved) => {
      qc.setQueryData(settingsKeys.all, saved)
      setDisplayDateFormat(saved.general.date_format)
      await qc.invalidateQueries({ queryKey: dashboardKeys.all })
    },
  })
}
