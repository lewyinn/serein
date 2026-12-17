<script setup lang="ts">
import { PhSidebarSimple, PhX } from '@phosphor-icons/vue'
import Badge from 'primevue/badge'
import Button from 'primevue/button'
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import { useActionBadges } from '@/composables/common/useActionBadges'
import { usePermission } from '@/composables/common/usePermission'
import { useUiStore } from '@/stores/ui'
import { useWorkspaceStore } from '@/stores/workspace'

import {
  findModuleByPath,
  isNavActive,
  NAV_MODULES,
  type NavGroup,
  type NavItem,
  type NavModule,
  type NavModuleKey,
} from './navigation'
import SidebarPrimaryRail from './SidebarPrimaryRail.vue'
import WorkspaceSwitcher from './WorkspaceSwitcher.vue'

const props = withDefaults(defineProps<{ inDrawer?: boolean }>(), { inDrawer: false })

const route = useRoute()
const ui = useUiStore()
const workspace = useWorkspaceStore()
const { can } = usePermission()
const {
  personalPendingCount,
  businessPendingCount,
  overdueCount,
  dueBillsCount,
  budgetAlertCount,
  aiDangerCount,
  aiOverdueSeatCount,
} = useActionBadges()

const railOnly = computed(() => ui.sidebarCollapsed && !props.inDrawer)

function isItemPermitted(item: NavItem): boolean {
  return !item.permission || can(item.permission)
}

function isItemVisibleInWorkspace(item: NavItem): boolean {
  if (!isItemPermitted(item)) return false
  if (item.businessOnly && workspace.kind === 'personal') return false
  if (item.businessWorkspaceOnly && workspace.kind !== 'business') return false
  return true
}

const availableModules = computed<NavModule[]>(() =>
  NAV_MODULES.filter((mod) => mod.groups.some((g) => g.items.some((item) => isItemPermitted(item)))),
)

const routeModuleKey = computed<NavModuleKey | undefined>(() => findModuleByPath(route.path)?.key)
const selectedModuleKey = ref<NavModuleKey>(routeModuleKey.value ?? 'keuangan')

watch(
  () => route.path,
  (path) => {
    const matched = findModuleByPath(path)
    if (matched) selectedModuleKey.value = matched.key
  },
  { immediate: true },
)

watch(availableModules, (mods) => {
  if (mods.length > 0 && !mods.some((m) => m.key === selectedModuleKey.value)) {
    selectedModuleKey.value = mods[0]!.key
  }
})

const activeModule = computed<NavModule>(
  () => availableModules.value.find((m) => m.key === selectedModuleKey.value) ?? availableModules.value[0] ?? NAV_MODULES[0]!,
)

const visibleGroups = computed<NavGroup[]>(() =>
  activeModule.value.groups
    .map((group) => ({
      label: group.label,
      items: group.items.filter((item) => isItemVisibleInWorkspace(item)),
    }))
    .filter((group) => group.items.length > 0),
)

function badgeOf(item: NavItem): number {
  if (item.badge === 'pending') return personalPendingCount.value
  if (item.badge === 'pending_business') return businessPendingCount.value
  if (item.badge === 'overdue') return overdueCount.value
  if (item.badge === 'bills') return dueBillsCount.value
  if (item.badge === 'budget') return budgetAlertCount.value
  if (item.badge === 'ai_danger') return aiDangerCount.value
  if (item.badge === 'ai_seats') return aiOverdueSeatCount.value
  return 0
}

const badgeByModule = computed<Record<NavModuleKey, number>>(() => {
  const counts: Record<NavModuleKey, number> = {
    keuangan: 0,
    bisnis: 0,
    produktivitas: 0,
    audit_ai: 0,
    pengaturan: 0,
  }
  for (const mod of availableModules.value) {
    let sum = 0
    for (const group of mod.groups) {
      for (const item of group.items) {
        if (isItemVisibleInWorkspace(item)) sum += badgeOf(item)
      }
    }
    counts[mod.key] = sum
  }
  return counts
})

function handleSelectModule(key: NavModuleKey) {
  if (props.inDrawer) {
    selectedModuleKey.value = key
    return
  }
  if (ui.sidebarCollapsed) {
    selectedModuleKey.value = key
    ui.sidebarCollapsed = false
    return
  }
  if (selectedModuleKey.value === key) {
    ui.sidebarCollapsed = true
    return
  }
  selectedModuleKey.value = key
}

function linkClass(active: boolean) {
  return [
    'group flex h-10 items-center gap-3 rounded-control px-3 text-label transition-colors duration-120',
    active ? 'bg-accent-soft font-bold text-accent-ink' : 'font-medium text-secondary hover:bg-surface-muted hover:text-ink',
  ]
}
</script>

<template>
  <div class="flex h-full w-full min-w-0 border-r border-border bg-surface">
    <SidebarPrimaryRail
      :modules="availableModules"
      :selected-key="activeModule.key"
      :route-module-key="routeModuleKey"
      :badge-by-module="badgeByModule"
      :rail-only="railOnly"
      :in-drawer="inDrawer"
      @select="handleSelectModule"
      @expand="ui.sidebarCollapsed = false"
    />

    <nav
      v-if="!railOnly"
      class="flex h-full w-subnav min-w-0 flex-1 flex-col"
      :aria-label="`Navigasi ${activeModule.label}`"
    >
      <div class="flex shrink-0 items-start justify-between gap-2 px-4 pt-4 pb-2">
        <div class="flex min-w-0 flex-col">
          <span class="truncate text-h2 font-bold leading-tight text-ink">{{ activeModule.label }}</span>
          <span class="mt-0.5 truncate text-caption text-tertiary">{{ activeModule.description }}</span>
        </div>

        <Button
          v-if="!inDrawer"
          v-tooltip.bottom="'Ciutkan panel ['"
          text
          rounded
          severity="secondary"
          size="small"
          class="shrink-0"
          aria-label="Ciutkan panel menu"
          @click="ui.toggleSidebar()"
        >
          <template #icon><PhSidebarSimple class="size-4" aria-hidden="true" /></template>
        </Button>
        <Button
          v-else
          text
          rounded
          severity="secondary"
          size="small"
          class="shrink-0"
          aria-label="Tutup navigasi"
          @click="ui.mobileNavOpen = false"
        >
          <template #icon><PhX class="size-4" aria-hidden="true" /></template>
        </Button>
      </div>

      <div v-if="activeModule.showWorkspace && can('finance.read')" class="shrink-0 px-3 pt-3 pb-1">
        <WorkspaceSwitcher />
      </div>

      <div class="flex flex-1 flex-col gap-4 overflow-y-auto px-2.5 py-3">
        <section v-for="group in visibleGroups" :key="group.label" class="flex flex-col gap-1">
          <p class="px-3 pb-1 text-caption font-semibold text-tertiary">
            {{ group.label }}
          </p>
          <ul class="flex flex-col gap-0.5">
            <li v-for="item in group.items" :key="item.to">
              <RouterLink
                :to="item.to"
                :class="linkClass(isNavActive(item, route.path))"
                :aria-current="isNavActive(item, route.path) ? 'page' : undefined"
              >
                <component
                  :is="item.icon"
                  :weight="isNavActive(item, route.path) ? 'fill' : 'bold'"
                  :class="[
                    'size-5 shrink-0 transition-colors',
                    isNavActive(item, route.path) ? 'text-accent-ink' : 'text-tertiary group-hover:text-ink',
                  ]"
                  aria-hidden="true"
                />
                <span class="flex-1 truncate">{{ item.label }}</span>
                <Badge
                  v-if="badgeOf(item) > 0"
                  :value="badgeOf(item)"
                  size="small"
                  :aria-label="`${badgeOf(item)} perlu tindakan`"
                />
              </RouterLink>
            </li>
          </ul>
        </section>
      </div>
    </nav>
  </div>
</template>
