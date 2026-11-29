import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource/jetbrains-mono/500.css'
import './style.css'

import { VueQueryPlugin } from '@tanstack/vue-query'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import ConfirmationService from 'primevue/confirmationservice'
import ToastService from 'primevue/toastservice'
import Tooltip from 'primevue/tooltip'
import { createApp } from 'vue'

import App from './App.vue'
import { queryClient } from './lib/query-client'
import router from './router'
import { installRouterGuards } from './router/guards'
import { configureHttpAuth, configureWorkspaceHeader } from './services/http'
import { useAuthStore } from './stores/auth'
import { useWorkspaceStore } from './stores/workspace'
import ClarioPreset, { clarioPassThrough } from './theme/clario-preset'
import id from './theme/locale'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(VueQueryPlugin, { queryClient })
app.use(router)
app.use(PrimeVue, {
  theme: {
    preset: ClarioPreset,
    options: {
      // Mode terang/gelap ditangani token CSS (light-dark()); PrimeVue dikunci ke satu skema.
      darkModeSelector: '.clario-theme',
      cssLayer: { name: 'primevue', order: 'theme, base, primevue, utilities' },
    },
  },
  pt: clarioPassThrough,
  locale: id,
})
app.use(ToastService)
app.use(ConfirmationService)
app.directive('tooltip', Tooltip)
// Ketebalan bawaan ikon Phosphor di seluruh aplikasi.
app.provide('weight', 'bold')

const auth = useAuthStore(pinia)
configureHttpAuth({
  getToken: () => auth.token,
  onRefreshed: (payload) => auth.setSession(payload),
  onUnauthorized: () => {
    const hadSession = auth.hasToken
    auth.clearSession()
    queryClient.clear()
    if (hadSession && router.currentRoute.value.name !== 'login') {
      void router.replace({ name: 'login' })
    }
  },
})

const workspace = useWorkspaceStore(pinia)
configureWorkspaceHeader(() => workspace.current)

installRouterGuards(router)

app.mount('#app')

if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        for (const r of regs) void r.unregister()
      })
      .catch(() => undefined)
  })
}
