import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { AuthStatus, AuthToken, Me, Permission, User } from '@/types/auth'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(null)
  const user = ref<User | null>(null)
  const permissions = ref<Permission[]>([])
  const status = ref<AuthStatus>('unknown')
  const demoRowLimit = ref(20)

  const hasToken = computed(() => !!token.value)
  const isAuthenticated = computed(() => status.value === 'authenticated' && !!token.value && !!user.value)
  const isDeveloper = computed(() => user.value?.role === 'developer')
  /** Akun demo: dipakai banyak pengunjung, jadi sebagian fitur ditutup dan jumlah datanya dibatasi. */
  const isDemo = computed(() => user.value?.role === 'user')

  function setSession(payload: AuthToken) {
    token.value = payload.token
    if (payload.user) user.value = payload.user
    status.value = 'authenticated'
  }

  function setMe(me: Me) {
    user.value = me.user
    permissions.value = me.permissions
    demoRowLimit.value = me.demo_row_limit
    status.value = 'authenticated'
  }

  function updateProfile(patch: { name?: string }) {
    if (!user.value) return
    user.value = {
      ...user.value,
      name: patch.name ?? user.value.name,
      updated_at: new Date().toISOString(),
    }
  }

  function clearSession() {
    token.value = null
    user.value = null
    permissions.value = []
    status.value = 'guest'
  }

  function can(permission: Permission): boolean {
    return permissions.value.includes(permission)
  }

  return {
    token,
    user,
    permissions,
    status,
    demoRowLimit,
    hasToken,
    isAuthenticated,
    isDeveloper,
    isDemo,
    setSession,
    setMe,
    updateProfile,
    clearSession,
    can,
  }
})
