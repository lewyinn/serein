import { useLocalStorage } from '@vueuse/core'
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUiStore = defineStore('ui', () => {
  const sidebarCollapsed = useLocalStorage('clario_sidebar_collapsed', false)
  const hideBalance = useLocalStorage('serein_hide_balance', false)
  const mobileNavOpen = ref(false)
  const commandPaletteOpen = ref(false)
  const quickAddOpen = ref(false)
  const pageTitle = ref('')
  const pageSubtitle = ref('')

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  function toggleHideBalance() {
    hideBalance.value = !hideBalance.value
  }

  function openQuickAdd() {
    quickAddOpen.value = true
  }

  return {
    sidebarCollapsed,
    hideBalance,
    mobileNavOpen,
    commandPaletteOpen,
    quickAddOpen,
    pageTitle,
    pageSubtitle,
    toggleSidebar,
    toggleHideBalance,
    openQuickAdd,
  }
})
