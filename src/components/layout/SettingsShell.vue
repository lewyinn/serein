<script setup lang="ts">
import Select from 'primevue/select'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { usePermission } from '@/composables/common/usePermission'
import { useUiStore } from '@/stores/ui'

import { NAV_MODULES } from './navigation'

const route = useRoute()
const router = useRouter()
const ui = useUiStore()
const { can } = usePermission()

const settingsModule = NAV_MODULES.find((m) => m.key === 'pengaturan')
const items = computed(() =>
  (settingsModule?.groups.flatMap((g) => g.items) ?? []).filter((i) => !i.permission || can(i.permission)),
)
</script>

<template>
  <div class="mx-auto flex w-full min-w-0 max-w-4xl flex-col gap-6">
    <Select
      :model-value="route.path"
      :options="items"
      option-label="label"
      option-value="to"
      aria-label="Bagian pengaturan"
      :class="ui.sidebarCollapsed ? 'w-full sm:max-w-xs' : 'w-full lg:hidden'"
      @update:model-value="router.push($event)"
    />
    <slot />
  </div>
</template>
