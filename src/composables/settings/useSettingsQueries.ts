import { useQuery } from '@tanstack/vue-query'
import { computed } from 'vue'

import { usePermission } from '@/composables/common/usePermission'
import { settingsService } from '@/services/settings.service'
import { useAuthStore } from '@/stores/auth'

import { settingsKeys } from './keys'

export function useSettingsQuery() {
  const auth = useAuthStore()
  const { can } = usePermission()
  return useQuery({
    queryKey: settingsKeys.all,
    queryFn: () => settingsService.get(),
    enabled: computed(() => auth.isAuthenticated && can('settings.manage')),
  })
}
