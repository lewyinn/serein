import type { Router } from 'vue-router'

import { authService } from '@/services/auth.service'
import { useAuthStore } from '@/stores/auth'

export function installRouterGuards(router: Router) {
  router.beforeEach(async (to) => {
    const auth = useAuthStore()

    if (to.name === 'landing' || to.name === 'not-found' || to.name === 'forbidden' || to.name === 'public-invoice' || to.name === 'dev-ui') {
      return true
    }

    // Sesi dipulihkan dari cookie refresh. Ini juga yang berjalan setelah Google mengalihkan
    // browser kembali ke aplikasi, karena cookie sudah dipasang server saat callback.
    if (auth.status === 'unknown') {
      try {
        const refreshed = await authService.refresh()
        auth.setSession(refreshed)
        const me = await authService.me()
        auth.setMe(me)
      } catch {
        auth.clearSession()
      }
    }

    if (!to.meta.public && !auth.isAuthenticated) {
      return { name: 'login' }
    }

    if (to.meta.guestOnly && auth.isAuthenticated) {
      return { name: 'dashboard' }
    }

    if (to.meta.permission && !auth.can(to.meta.permission)) {
      return { name: 'forbidden' }
    }

    if (to.meta.developerOnly && !auth.isDeveloper) {
      return { name: 'forbidden' }
    }

    return true
  })
}
