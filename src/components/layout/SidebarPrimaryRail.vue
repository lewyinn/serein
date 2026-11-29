<script setup lang="ts">
import { PhClockCounterClockwise, PhSidebarSimple, PhSignOut, PhUser } from '@phosphor-icons/vue'
import Avatar from 'primevue/avatar'
import Button from 'primevue/button'
import Menu from 'primevue/menu'
import type { MenuItem } from 'primevue/menuitem'
import { computed, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'

import BrandMark from '@/components/shared/BrandMark.vue'
import { useLogoutMutation } from '@/composables/auth/useAuthMutations'
import { usePermission } from '@/composables/common/usePermission'
import { useAuthStore } from '@/stores/auth'

import type { NavModule, NavModuleKey } from './navigation'
import WorkspaceSwitcher from './WorkspaceSwitcher.vue'

const props = defineProps<{
  modules: NavModule[]
  selectedKey: NavModuleKey
  routeModuleKey?: NavModuleKey
  badgeByModule: Record<NavModuleKey, number>
  railOnly?: boolean
  inDrawer?: boolean
}>()

const emit = defineEmits<{
  select: [key: NavModuleKey]
  expand: []
}>()

const router = useRouter()
const auth = useAuthStore()
const { can } = usePermission()
const logoutMutation = useLogoutMutation()

const primaryModules = computed(() => props.modules.filter((m) => !m.pinnedBottom))
const bottomModules = computed(() => props.modules.filter((m) => m.pinnedBottom))

const initials = computed(() => {
  const name = auth.user?.name?.trim() ?? ''
  return (
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'C'
  )
})

const accountLabel = computed(() => {
  const name = auth.user?.name?.trim()
  const email = auth.user?.email?.trim()
  if (name && email) return `${name} (${email})`
  return name || email || 'Akun pengguna'
})

const userMenu = useTemplateRef<InstanceType<typeof Menu>>('userMenu')
const userMenuItems = computed<MenuItem[]>(() => [
  {
    label: auth.user?.name ?? 'Akun Serein',
    items: [
      {
        label: 'Profil & Keamanan',
        icon: 'profile',
        command: () => void router.push('/dashboard/settings/profile'),
      },
      ...(can('audit.read')
        ? [
            {
              label: 'Audit Log',
              icon: 'audit',
              command: () => void router.push('/dashboard/audit-logs'),
            },
          ]
        : []),
      { separator: true },
      {
        label: 'Keluar',
        icon: 'logout',
        command: async () => {
          await logoutMutation.mutateAsync()
          void router.replace({ name: 'login' })
        },
      },
    ],
  },
])

function isHighlighted(key: NavModuleKey): boolean {
  if (props.railOnly) return props.routeModuleKey === key || (!props.routeModuleKey && props.selectedKey === key)
  return props.selectedKey === key
}

function isCurrentRouteOrigin(key: NavModuleKey): boolean {
  return !props.railOnly && props.selectedKey !== key && props.routeModuleKey === key
}

function moduleButtonClass(key: NavModuleKey) {
  if (isHighlighted(key)) {
    return 'size-11 justify-center rounded-control border border-transparent bg-accent p-0 text-on-accent'
  }
  if (isCurrentRouteOrigin(key)) {
    return 'size-11 justify-center rounded-control border border-transparent bg-accent-soft p-0 text-accent-ink'
  }
  return 'size-11 justify-center rounded-control border border-transparent p-0 text-secondary hover:bg-surface-muted hover:text-ink'
}

function menuItemIcon(iconName?: string) {
  if (iconName === 'logout') return PhSignOut
  if (iconName === 'audit') return PhClockCounterClockwise
  return PhUser
}
</script>

<template>
  <div
    :class="[
      'flex h-full w-rail shrink-0 flex-col items-center gap-2 bg-canvas py-3',
      !railOnly && 'border-r border-border',
    ]"
  >
    <RouterLink
      v-tooltip.right="'Serein · Dashboard'"
      to="/dashboard"
      class="flex size-10 shrink-0 items-center justify-center rounded-control transition-colors hover:bg-surface-muted"
      aria-label="Serein, ke dashboard"
    >
      <BrandMark size="sm" :wordmark="false" />
    </RouterLink>

    <WorkspaceSwitcher v-if="railOnly && (selectedKey === 'bisnis' || routeModuleKey === 'bisnis') && can('finance.read')" rail />

    <span class="h-px w-6 shrink-0 bg-border" aria-hidden="true" />

    <div class="flex flex-1 flex-col items-center gap-1.5 overflow-y-auto py-0.5" role="group" aria-label="Modul utama">
      <div v-for="mod in primaryModules" :key="mod.key" class="relative">
        <Button
          v-tooltip.right="badgeByModule[mod.key] > 0 ? `${mod.label} (${badgeByModule[mod.key]})` : mod.label"
          text
          severity="secondary"
          :class="moduleButtonClass(mod.key)"
          :aria-label="badgeByModule[mod.key] > 0 ? `${mod.label}, ${badgeByModule[mod.key]} perlu tindakan` : mod.label"
          :aria-pressed="isHighlighted(mod.key)"
          @click="emit('select', mod.key)"
        >
          <component :is="mod.icon" :weight="isHighlighted(mod.key) ? 'fill' : 'bold'" class="size-5 shrink-0" aria-hidden="true" />
        </Button>
        <span
          v-if="badgeByModule[mod.key] > 0"
          class="pointer-events-none absolute right-0.5 top-0.5 size-2.5 rounded-full bg-expense ring-2 ring-canvas"
          aria-hidden="true"
        />
      </div>
    </div>

    <div class="mt-auto flex shrink-0 flex-col items-center gap-1.5 pt-2">
      <div v-for="mod in bottomModules" :key="mod.key" class="relative">
        <Button
          v-tooltip.right="mod.label"
          text
          severity="secondary"
          :class="moduleButtonClass(mod.key)"
          :aria-label="mod.label"
          :aria-pressed="isHighlighted(mod.key)"
          @click="emit('select', mod.key)"
        >
          <component :is="mod.icon" :weight="isHighlighted(mod.key) ? 'fill' : 'bold'" class="size-5 shrink-0" aria-hidden="true" />
        </Button>
      </div>

      <Button
        v-if="railOnly && !inDrawer"
        v-tooltip.right="'Buka panel menu ['"
        text
        severity="secondary"
        class="size-9 justify-center rounded-control p-0 text-tertiary hover:bg-surface-muted hover:text-ink"
        aria-label="Buka panel menu"
        @click="emit('expand')"
      >
        <PhSidebarSimple class="size-4 shrink-0" aria-hidden="true" />
      </Button>

      <span class="my-0.5 h-px w-6 shrink-0 bg-border" aria-hidden="true" />

      <Button
        v-tooltip.right="accountLabel"
        text
        rounded
        severity="secondary"
        class="size-10 justify-center p-0"
        aria-label="Menu akun"
        aria-haspopup="true"
        @click="userMenu?.toggle($event)"
      >
        <Avatar
          :label="initials"
          shape="circle"
          class="size-9 bg-accent-2 text-label font-bold text-on-accent-2"
        />
      </Button>

      <Menu ref="userMenu" :model="userMenuItems" popup class="min-w-52">
        <template #submenulabel="{ item }">
          <div class="flex flex-col gap-0.5 px-2 py-1">
            <span class="truncate text-label font-semibold text-ink">{{ item.label }}</span>
            <span v-if="auth.user?.email" class="truncate text-caption font-normal text-tertiary">{{ auth.user.email }}</span>
          </div>
        </template>
        <template #itemicon="{ item }">
          <component :is="menuItemIcon(item.icon)" class="size-4 text-tertiary" aria-hidden="true" />
        </template>
      </Menu>
    </div>
  </div>
</template>
