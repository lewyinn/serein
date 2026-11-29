<script setup lang="ts">
import Drawer from 'primevue/drawer'
import { defineAsyncComponent, reactive, ref, watch, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useHotkeys } from '@/composables/common/useHotkeys'
import { usePermission } from '@/composables/common/usePermission'
import { useSettingsQuery } from '@/composables/settings/useSettingsQueries'
import { useBillReminder } from '@/composables/subscription/useBillReminder'
import { setDisplayDateFormat } from '@/lib/dates'
import { useUiStore } from '@/stores/ui'

import AppHeader from './AppHeader.vue'
import AppSidebar from './AppSidebar.vue'

const QuickAddDialog = defineAsyncComponent(() => import('@/components/domain/transaction/QuickAddDialog.vue'))
const CommandPalette = defineAsyncComponent(() => import('./CommandPalette.vue'))
const ShortcutsDialog = defineAsyncComponent(() => import('./ShortcutsDialog.vue'))

const route = useRoute()
const router = useRouter()
const ui = useUiStore()
const { can } = usePermission()
const settingsQuery = useSettingsQuery()
useBillReminder()

setDisplayDateFormat('DD MMM YYYY')
watch(
  () => settingsQuery.data.value?.general.date_format,
  (fmt) => {
    if (fmt) setDisplayDateFormat(fmt)
  },
  { immediate: true },
)

watch(
  () => route.fullPath,
  () => {
    ui.mobileNavOpen = false
  },
)

watch(
  () => route.query.action,
  (action) => {
    if (action === 'quick-add' && can('finance.write')) {
      ui.openQuickAdd()
      const nextQuery = { ...route.query }
      delete nextQuery.action
      void router.replace({ path: route.path, query: nextQuery })
    }
  },
  { immediate: true },
)

const shortcutsOpen = ref(false)
const mounted = reactive({ palette: false, shortcuts: false, quickAdd: false })
watchEffect(() => {
  if (ui.commandPaletteOpen) mounted.palette = true
  if (shortcutsOpen.value) mounted.shortcuts = true
  if (ui.quickAddOpen) mounted.quickAdd = true
})

useHotkeys({
  n: () => {
    if (can('finance.write')) ui.openQuickAdd()
  },
  i: () => {
    if (can('invoice.write')) void router.push('/dashboard/invoices/new')
  },
  '[': () => ui.toggleSidebar(),
  '?': () => (shortcutsOpen.value = true),
  '/': () => (ui.commandPaletteOpen = true),
  'ctrl+k': () => (ui.commandPaletteOpen = true),
  'g d': () => void router.push('/dashboard'),
  'g t': () => void router.push('/dashboard/transactions'),
})
</script>

<template>
  <div class="flex min-h-screen bg-canvas">
    <a
      href="#konten"
      class="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-control focus:bg-surface focus:px-3 focus:py-2"
    >
      Lompat ke konten
    </a>

    <aside
      :class="[
        'sticky top-0 hidden h-screen shrink-0 transition-all duration-200 ease-clario lg:flex',
        ui.sidebarCollapsed ? 'w-rail' : 'w-app-sidebar',
      ]"
    >
      <AppSidebar />
    </aside>

    <Drawer
      v-model:visible="ui.mobileNavOpen"
      :show-close-icon="false"
      :pt="{ root: { class: 'w-mobile-sidebar max-w-full border-0 border-r border-border bg-canvas' }, content: { class: 'p-0' } }"
      aria-label="Navigasi"
    >
      <AppSidebar in-drawer />
    </Drawer>

    <div class="flex min-w-0 flex-1 flex-col lg:py-3 lg:pr-3">
      <div class="flex min-w-0 flex-1 flex-col bg-surface lg:rounded-hero lg:border lg:border-border">
        <AppHeader />
        <main id="konten" class="w-full min-w-0 flex-1 p-4 md:p-6" tabindex="-1">
          <slot />
        </main>
      </div>
    </div>

    <CommandPalette v-if="mounted.palette" />
    <ShortcutsDialog v-if="mounted.shortcuts" v-model:visible="shortcutsOpen" />
    <QuickAddDialog v-if="mounted.quickAdd && can('finance.write')" />
  </div>
</template>
