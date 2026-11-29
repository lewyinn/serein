<script setup lang="ts">
import { useDebounceFn, useEventListener } from '@vueuse/core'
import { PhArrowsClockwise, PhFilePlus, PhFloppyDisk, PhStar } from '@phosphor-icons/vue'
import Breadcrumb from 'primevue/breadcrumb'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Skeleton from 'primevue/skeleton'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import BlockEditor from '@/components/domain/editor/BlockEditor.vue'
import NoteIconPicker from '@/components/domain/notes/NoteIconPicker.vue'
import QueryErrorState from '@/components/shared/QueryErrorState.vue'
import { useNoteQuery } from '@/composables/note/useNoteQueries'
import { useUpdateNoteMutation } from '@/composables/note/useNoteMutations'
import { useCreateTodoMutation } from '@/composables/todo/useTodoMutations'
import { formatRelativeTime } from '@/lib/dates'
import { noteIcon } from '@/lib/note-icons'
import { ancestorsOf, noteLabel } from '@/lib/notes'
import { ApiError } from '@/types/common'
import type { NotePatch, NoteSummary, RichDoc } from '@/types/productivity'

const props = defineProps<{ noteId: string; notes: NoteSummary[] }>()
const emit = defineEmits<{ createChild: [parentId: string] }>()

const noteQuery = useNoteQuery(() => props.noteId)
const updateMut = useUpdateNoteMutation()
const createTodoMut = useCreateTodoMutation()

const note = computed(() => noteQuery.data.value?.note ?? null)
const etag = ref('')
const title = ref('')
const icon = ref('')
const conflict = ref(false)
const status = ref<'idle' | 'pending' | 'saving' | 'saved' | 'error'>('idle')

// Isi form hanya disalin saat halaman berganti, agar refetch tidak menimpa ketikan.
watch(
  () => noteQuery.data.value,
  (res, prev) => {
    if (!res || (prev && prev.note.id === res.note.id && status.value !== 'idle')) {
      if (res) etag.value = res.etag
      return
    }
    etag.value = res.etag
    title.value = res.note.title
    icon.value = res.note.icon
    conflict.value = false
    status.value = 'idle'
  },
  { immediate: true },
)

const pending = ref<NotePatch>({})
let saving: Promise<void> | null = null

async function flush() {
  if (saving) await saving
  const body = pending.value
  if (!Object.keys(body).length || conflict.value) return
  pending.value = {}
  status.value = 'saving'
  saving = updateMut
    .mutateAsync({ id: props.noteId, body, etag: etag.value })
    .then((res) => {
      etag.value = res.etag
      status.value = Object.keys(pending.value).length ? 'pending' : 'saved'
    })
    .catch((err: unknown) => {
      if (err instanceof ApiError && err.status === 412) conflict.value = true
      pending.value = { ...body, ...pending.value }
      status.value = 'error'
    })
    .finally(() => (saving = null))
  await saving
}

// Simpan otomatis baru jalan setelah 3 detik tanpa ketikan; tombol Simpan atau Ctrl+S menyimpan seketika.
const AUTOSAVE_IDLE_MS = 3000
const debouncedFlush = useDebounceFn(flush, AUTOSAVE_IDLE_MS)
const dirty = computed(() => status.value === 'pending' || status.value === 'error')

// Tutup tab saat masih ada ketikan yang belum tersimpan: browser menampilkan peringatan.
useEventListener(window, 'beforeunload', (e: BeforeUnloadEvent) => {
  if (dirty.value) e.preventDefault()
})

function saveNow() {
  void flush()
}

function onKeydown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault()
    saveNow()
  }
}

function queue(patch: NotePatch) {
  pending.value = { ...pending.value, ...patch }
  status.value = 'pending'
  void debouncedFlush()
}

onBeforeUnmount(() => void flush())

function setIcon(value: string) {
  icon.value = value
  queue({ icon: value })
}

function onContent(doc: RichDoc) {
  queue({ content: doc })
}

async function reload() {
  pending.value = {}
  status.value = 'idle'
  conflict.value = false
  await noteQuery.refetch()
}

const statusText = computed(() => {
  switch (status.value) {
    case 'pending':
      return 'Belum disimpan'
    case 'saving':
      return 'Menyimpan…'
    case 'saved':
      return 'Tersimpan'
    case 'error':
      return conflict.value ? 'Tidak tersimpan' : 'Gagal menyimpan, klik Simpan untuk mencoba lagi'
    default:
      return note.value ? `Diubah ${formatRelativeTime(note.value.updated_at)}` : ''
  }
})

const breadcrumb = computed(() => [
  { label: 'Notes', to: '/dashboard/notes' },
  ...ancestorsOf(props.notes, props.noteId).map((n) => ({ label: noteLabel(n), to: `/dashboard/notes/${n.id}` })),
])
const children = computed(() => {
  const self = props.notes.find((n) => n.id === props.noteId)
  if (!self) return []
  return props.notes.filter((n) => n.parent_id === self.id).sort((a, b) => a.position - b.position)
})
const isFavorite = computed(() => props.notes.find((n) => n.id === props.noteId)?.is_favorite ?? false)

async function convertTask(text: string) {
  const todo = await createTodoMut.mutateAsync({ title: text.slice(0, 200), note_id: props.noteId })
  return { id: todo.id, label: todo.title }
}

function toggleFavorite() {
  void updateMut.mutateAsync({ id: props.noteId, body: { is_favorite: !isFavorite.value } }).then((res) => (etag.value = res.etag))
}
</script>

<template>
  <div class="flex min-w-0 flex-col gap-4" @keydown="onKeydown">
    <QueryErrorState v-if="noteQuery.isError.value" :error="noteQuery.error.value" @retry="noteQuery.refetch()" />
    <template v-else-if="noteQuery.isPending.value">
      <Skeleton class="h-6 w-48" />
      <Skeleton class="h-10 w-2/3" />
      <Skeleton class="h-64" />
    </template>
    <template v-else-if="note">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <Breadcrumb :model="breadcrumb" class="min-w-0 bg-transparent p-0">
          <template #item="{ item }">
            <RouterLink :to="item.to" class="truncate text-label text-secondary">{{ item.label }}</RouterLink>
          </template>
        </Breadcrumb>
        <div class="flex items-center gap-2">
          <span :class="['text-caption', dirty ? 'text-warning' : 'text-tertiary']" aria-live="polite">{{ statusText }}</span>
          <Button
            v-tooltip.bottom="'Ctrl+S'"
            label="Simpan"
            size="small"
            :severity="dirty ? undefined : 'secondary'"
            :outlined="!dirty"
            :loading="status === 'saving'"
            :disabled="!dirty || conflict"
            @click="saveNow"
          >
            <template #icon><PhFloppyDisk class="size-4" /></template>
          </Button>
          <Button
            text
            severity="secondary"
            size="small"
            :aria-label="isFavorite ? 'Hapus dari favorit' : 'Tambah ke favorit'"
            :aria-pressed="isFavorite"
            @click="toggleFavorite"
          >
            <template #icon><PhStar :class="['size-4', isFavorite && 'text-accent']" :weight="isFavorite ? 'fill' : undefined" /></template>
          </Button>
        </div>
      </div>

      <Message v-if="conflict" severity="warn">
        <span class="flex flex-wrap items-center gap-3">
          Catatan ini diubah di tab atau perangkat lain. Muat ulang untuk melihat versi terbaru; ketikanmu sejak simpan terakhir akan hilang.
          <Button label="Muat ulang" size="small" severity="warn" @click="reload">
            <template #icon><PhArrowsClockwise class="size-4" /></template>
          </Button>
        </span>
      </Message>

      <div class="flex items-center gap-2">
        <NoteIconPicker :model-value="icon" @update:model-value="setIcon" />
        <InputText
          v-model="title"
          aria-label="Judul halaman"
          placeholder="Tanpa judul"
          maxlength="200"
          class="min-w-0 flex-1 border-transparent bg-transparent text-h1 shadow-none"
          @update:model-value="queue({ title: String($event ?? '') })"
        />
      </div>

      <BlockEditor :key="note.id" :model-value="note.content" :convert-task="convertTask" @update:model-value="onContent" />

      <section class="flex flex-col gap-2 border-t border-border pt-4">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-label text-secondary">Sub-halaman</h2>
          <Button label="Sub-halaman baru" text size="small" @click="emit('createChild', note.id)">
            <template #icon><PhFilePlus class="size-4" /></template>
          </Button>
        </div>
        <p v-if="!children.length" class="text-label text-tertiary">Belum ada sub-halaman.</p>
        <ul v-else class="flex flex-wrap gap-2">
          <li v-for="c in children" :key="c.id">
            <RouterLink :to="`/dashboard/notes/${c.id}`" class="flex items-center gap-1.5 rounded-chip border border-border px-2 py-1 text-label hover:bg-surface-muted">
              <component :is="noteIcon(c.icon)" class="size-3.5 shrink-0 text-tertiary" aria-hidden="true" />
              {{ noteLabel(c) }}
            </RouterLink>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>
