<script setup lang="ts">
import { refDebounced } from '@vueuse/core'
import { PhArrowDown, PhArrowUp, PhDotsThreeVertical, PhFilePlus, PhFolderOpen, PhMagnifyingGlass, PhPlus, PhStar, PhTrash } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Menu from 'primevue/menu'
import type { MenuItem } from 'primevue/menuitem'
import Skeleton from 'primevue/skeleton'
import Tree, { type TreeExpandedKeys, type TreeSelectionKeys } from 'primevue/tree'
import type { TreeNode } from 'primevue/treenode'
import { computed, ref, watch } from 'vue'

import { useNoteSearchQuery } from '@/composables/note/useNoteQueries'
import { noteIcon } from '@/lib/note-icons'
import { ancestorsOf, buildNoteTree, noteLabel, siblingsOf } from '@/lib/notes'
import type { NoteSummary } from '@/types/productivity'

const props = defineProps<{ notes: NoteSummary[]; selectedId: string | null; loading: boolean }>()
const emit = defineEmits<{
  select: [id: string]
  create: [parentId: string | null]
  favorite: [note: NoteSummary]
  move: [note: NoteSummary]
  reorder: [note: NoteSummary, direction: -1 | 1]
  remove: [note: NoteSummary]
}>()

const query = ref('')
const debounced = refDebounced(query, 300)
const search = useNoteSearchQuery(debounced)
const searching = computed(() => debounced.value.trim().length >= 2)

const tree = computed(() => buildNoteTree(props.notes))
const favorites = computed(() => props.notes.filter((n) => n.is_favorite))

const expanded = ref<TreeExpandedKeys>({})
const selection = computed<TreeSelectionKeys>(() => (props.selectedId ? { [props.selectedId]: true } : {}))

// Buka cabang yang memuat halaman aktif agar posisinya terlihat di tree.
watch(
  () => [props.selectedId, props.notes.length] as const,
  ([id]) => {
    if (!id) return
    const next = { ...expanded.value }
    for (const a of ancestorsOf(props.notes, id)) next[a.id] = true
    expanded.value = next
  },
  { immediate: true },
)

const menu = ref<InstanceType<typeof Menu> | null>(null)
const menuItems = ref<MenuItem[]>([])
function openMenu(event: Event, note: NoteSummary) {
  const siblings = siblingsOf(props.notes, note)
  const idx = siblings.findIndex((s) => s.id === note.id)
  menuItems.value = [
    { label: 'Sub-halaman baru', iconComponent: PhFilePlus, command: () => emit('create', note.id) },
    { label: note.is_favorite ? 'Hapus dari favorit' : 'Tambah ke favorit', iconComponent: PhStar, iconWeight: note.is_favorite ? 'fill' : undefined, command: () => emit('favorite', note) },
    { label: 'Naikkan', iconComponent: PhArrowUp, disabled: idx <= 0, command: () => emit('reorder', note, -1) },
    { label: 'Turunkan', iconComponent: PhArrowDown, disabled: idx < 0 || idx >= siblings.length - 1, command: () => emit('reorder', note, 1) },
    { label: 'Pindahkan…', iconComponent: PhFolderOpen, command: () => emit('move', note) },
    { separator: true },
    { label: 'Hapus', iconComponent: PhTrash, command: () => emit('remove', note) },
  ]
  menu.value?.toggle(event)
}

function onSelect(node: TreeNode) {
  emit('select', String(node.key))
}
</script>

<template>
  <div class="flex min-h-0 flex-col gap-3">
    <div class="flex items-center gap-2">
      <IconField class="min-w-0 flex-1">
        <InputIcon><PhMagnifyingGlass class="size-4" aria-hidden="true" /></InputIcon>
        <InputText v-model="query" placeholder="Cari catatan…" aria-label="Cari catatan" class="w-full" />
      </IconField>
      <Button v-tooltip.bottom="'Halaman baru'" aria-label="Halaman baru" @click="emit('create', null)">
        <template #icon><PhPlus class="size-4" /></template>
      </Button>
    </div>

    <div v-if="searching" class="flex flex-col gap-1">
      <p class="px-1 text-caption text-tertiary">Hasil pencarian</p>
      <p v-if="!search.isFetching.value && !search.data.value?.length" class="px-1 text-label text-tertiary">Tidak ditemukan.</p>
      <Button
        v-for="n in search.data.value ?? []"
        :key="n.id"
        text
        severity="secondary"
        class="justify-start text-left"
        @click="emit('select', n.id)"
      >
        <span class="flex min-w-0 flex-col items-start gap-0.5">
          <span class="flex min-w-0 items-center gap-2 text-ink">
            <component :is="noteIcon(n.icon)" class="size-4 shrink-0 text-tertiary" aria-hidden="true" />
            <span class="truncate">{{ noteLabel(n) }}</span>
          </span>
          <span v-if="n.snippet" class="line-clamp-2 text-caption text-tertiary">{{ n.snippet }}</span>
        </span>
      </Button>
    </div>

    <template v-else>
      <div v-if="favorites.length" class="flex flex-col gap-0.5">
        <p class="px-1 text-caption text-tertiary">Favorit</p>
        <Button
          v-for="n in favorites"
          :key="n.id"
          :label="noteLabel(n)"
          text
          severity="secondary"
          size="small"
          :class="['justify-start', n.id === selectedId && 'bg-surface-muted']"
          @click="emit('select', n.id)"
        >
          <template #icon><component :is="noteIcon(n.icon)" class="size-4 shrink-0" aria-hidden="true" /></template>
        </Button>
      </div>

      <div class="flex min-h-0 flex-col gap-1">
        <p class="px-1 text-caption text-tertiary">Semua halaman</p>
        <div v-if="loading && !notes.length" class="flex flex-col gap-2">
          <Skeleton v-for="i in 5" :key="i" class="h-7" />
        </div>
        <p v-else-if="!notes.length" class="px-1 text-label text-tertiary">Belum ada halaman.</p>
        <Tree
          v-else
          v-model:expanded-keys="expanded"
          :selection-keys="selection"
          :value="tree"
          selection-mode="single"
          :meta-key-selection="false"
          class="w-full p-0"
          @node-select="onSelect"
        >
          <template #default="{ node }">
            <span class="group flex min-w-0 flex-1 items-center justify-between gap-1">
              <span class="flex min-w-0 items-center gap-2">
                <component :is="noteIcon(node.data.icon)" class="size-4 shrink-0 text-tertiary" aria-hidden="true" />
                <span class="truncate">{{ node.label }}</span>
              </span>
              <Button
                text
                rounded
                severity="secondary"
                size="small"
                class="size-6 shrink-0"
                :aria-label="`Aksi ${node.label}`"
                @click.stop="openMenu($event, node.data)"
              >
                <template #icon><PhDotsThreeVertical class="size-3.5" /></template>
              </Button>
            </span>
          </template>
        </Tree>
      </div>
    </template>

    <Menu ref="menu" :model="menuItems" popup>
      <template #itemicon="{ item }">
        <component :is="item.iconComponent" class="size-4" :weight="item.iconWeight" aria-hidden="true" />
      </template>
    </Menu>
  </div>
</template>
