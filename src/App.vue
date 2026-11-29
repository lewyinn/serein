<script setup lang="ts">
import ConfirmDialog from 'primevue/confirmdialog'
import Toast from 'primevue/toast'
import { computed, defineAsyncComponent, watch, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useAppToast } from '@/composables/common/useAppToast'
import type { LayoutName } from '@/router'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useAppToast()

// Login Google berakhir dengan pengalihan halaman penuh, jadi sambutannya ditampilkan di sini
// setelah sesi pulih. Penanda ?login=google lalu dibuang dari alamat.
watch(
  () => route.query.login,
  (flag) => {
    if (flag !== 'google' || !auth.isAuthenticated) return
    toast.success('Berhasil masuk', auth.user ? `Selamat datang, ${auth.user.name}` : undefined)
    const { login: _login, ...rest } = route.query
    void router.replace({ query: rest })
  },
  { immediate: true },
)

const layouts: Record<Exclude<LayoutName, 'none'>, Component> = {
  app: defineAsyncComponent(() => import('@/components/layout/AppLayout.vue')),
  auth: defineAsyncComponent(() => import('@/components/layout/AuthLayout.vue')),
  public: defineAsyncComponent(() => import('@/components/layout/PublicLayout.vue')),
}

const layout = computed<Component | null>(() => {
  const name = route.meta.layout ?? 'app'
  return name === 'none' ? null : layouts[name]
})

let confirmMaskTarget: EventTarget | null = null

function onConfirmMaskMouseDown(event: MouseEvent) {
  confirmMaskTarget = event.target
}

function onConfirmMaskMouseUp(event: MouseEvent) {
  if (event.target === event.currentTarget && confirmMaskTarget === event.target) {
    ;(event.currentTarget as HTMLElement).querySelector<HTMLButtonElement>('.p-dialog-close-button')?.click()
  }
  confirmMaskTarget = null
}
</script>

<template>
  <component :is="layout" v-if="layout">
    <RouterView />
  </component>
  <RouterView v-else />
  <Toast position="bottom-right" />
  <ConfirmDialog :pt="{ mask: { onMousedown: onConfirmMaskMouseDown, onMouseup: onConfirmMaskMouseUp } }" />
</template>
