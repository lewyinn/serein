<script setup lang="ts">
import { PhBuildings, PhCaretUpDown, PhCheck, PhSlidersHorizontal, PhStack } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Menu from 'primevue/menu'
import type { MenuItem } from 'primevue/menuitem'
import { computed, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'

import { useWorkspace } from '@/composables/business/useWorkspace'
import type { WorkspaceId } from '@/types/business'

defineProps<{ rail?: boolean }>()

const router = useRouter()
const ws = useWorkspace()
const menu = useTemplateRef<InstanceType<typeof Menu>>('menu')

const label = computed(() => {
  if (ws.kind.value === 'business') return ws.activeBusiness.value?.name ?? 'Bisnis'
  return 'Semua Bisnis'
})

const items = computed<MenuItem[]>(() => [
  { key: 'all', label: 'Semua Bisnis', kind: 'all', command: () => ws.setWorkspace('all') },
  ...(ws.businesses.value.length ? [{ separator: true }] : []),
  ...ws.businesses.value.map((b) => ({
    key: b.id,
    label: b.name,
    kind: 'business',
    color: b.color,
    command: () => ws.setWorkspace(b.id as WorkspaceId),
  })),
  { separator: true },
  { key: 'manage', label: 'Kelola Bisnis', kind: 'manage', command: () => router.push('/dashboard/businesses') },
])
</script>

<template>
  <div class="shrink-0">
    <Button
      v-tooltip.right="rail ? `Workspace Bisnis: ${label}` : undefined"
      severity="secondary"
      outlined
      size="small"
      :class="rail ? 'mx-auto size-9 justify-center p-0' : 'w-full justify-between gap-2'"
      :aria-label="`Ganti workspace bisnis, saat ini ${label}`"
      aria-haspopup="true"
      @click="menu?.toggle($event)"
    >
      <span class="flex min-w-0 items-center gap-2">
        <span
          v-if="ws.kind.value === 'business'"
          class="size-2.5 shrink-0 rounded-full bg-accent"
          :style="ws.activeBusiness.value?.color ? { backgroundColor: ws.activeBusiness.value.color } : undefined"
          aria-hidden="true"
        />
        <PhStack v-else class="size-4 shrink-0 text-tertiary" aria-hidden="true" />
        <span v-if="!rail" class="truncate text-label font-semibold text-ink">{{ label }}</span>
      </span>
      <PhCaretUpDown v-if="!rail" class="size-4 shrink-0 text-tertiary" aria-hidden="true" />
    </Button>
    <Menu ref="menu" :model="items" popup class="min-w-56">
      <template #item="{ item, props: itemProps }">
        <a v-bind="itemProps.action" class="flex items-center gap-2.5">
          <PhStack v-if="item.kind === 'all'" class="size-4 text-tertiary" aria-hidden="true" />
          <PhSlidersHorizontal v-else-if="item.kind === 'manage'" class="size-4 text-tertiary" aria-hidden="true" />
          <span
            v-else
            class="mx-0.5 size-2.5 shrink-0 rounded-full bg-accent"
            :style="item.color ? { backgroundColor: item.color } : undefined"
            aria-hidden="true"
          />
          <span class="flex-1 truncate">{{ item.label }}</span>
          <PhCheck v-if="item.key === ws.current.value" class="size-4 text-accent" aria-hidden="true" />
        </a>
      </template>
    </Menu>
    <p v-if="!rail && !ws.businesses.value.length && ws.query.isSuccess.value" class="mt-1.5 flex items-center gap-1.5 px-1 text-caption text-tertiary">
      <PhBuildings class="size-3.5" aria-hidden="true" />
      Belum ada bisnis.
      <RouterLink to="/dashboard/businesses" class="font-semibold text-accent underline-offset-2 hover:underline">Buat</RouterLink>
    </p>
  </div>
</template>
