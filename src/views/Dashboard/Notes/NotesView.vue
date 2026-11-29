<script setup lang="ts">
import { PhFileText, PhSidebarSimple } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Drawer from 'primevue/drawer'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import NoteEditorPanel from '@/components/domain/notes/NoteEditorPanel.vue'
import NoteMoveDialog from '@/components/domain/notes/NoteMoveDialog.vue'
import NoteTreePanel from '@/components/domain/notes/NoteTreePanel.vue'
import EmptyState from '@/components/shared/EmptyState.vue'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { useCreateNoteMutation, useDeleteNoteMutation, useUpdateNoteMutation } from '@/composables/note/useNoteMutations'
import { useNoteTreeQuery } from '@/composables/note/useNoteQueries'
import { descendantIds, noteLabel, siblingsOf } from '@/lib/notes'
import type { NoteSummary } from '@/types/productivity'

const route = useRoute()
const router = useRouter()
const ask = useAppConfirm()
const toast = useAppToast()

const treeQuery = useNoteTreeQuery()
const notes = computed(() => treeQuery.data.value ?? [])
const selectedId = computed(() => (typeof route.params.id === 'string' ? route.params.id : null))

const createMut = useCreateNoteMutation()
const updateMut = useUpdateNoteMutation()
const deleteMut = useDeleteNoteMutation()

usePageHeader('Notes', () => `${notes.value.length} halaman`)

const treeDrawer = ref(false)
watch(selectedId, () => (treeDrawer.value = false))

function open(id: string) {
  void router.push(`/dashboard/notes/${id}`)
}

async function create(parentId: string | null) {
  try {
    const created = await createMut.mutateAsync({ parent_id: parentId })
    open(created.id)
  } catch (err) {
    toast.error(err, 'Gagal membuat halaman')
  }
}

async function toggleFavorite(n: NoteSummary) {
  await updateMut.mutateAsync({ id: n.id, body: { is_favorite: !n.is_favorite } })
}

/** Menukar posisi dengan saudara di atas/bawahnya. */
async function reorder(n: NoteSummary, direction: -1 | 1) {
  const siblings = siblingsOf(notes.value, n)
  const idx = siblings.findIndex((s) => s.id === n.id)
  const target = idx + direction
  if (idx < 0 || target < 0 || target >= siblings.length) return
  const ordered = [...siblings]
  ordered.splice(idx, 1)
  ordered.splice(target, 0, n)
  // Posisi lama bisa bolong/sama; tulis ulang semua saudara yang posisinya berubah agar urutan pasti.
  await Promise.all(
    ordered
      .map((s, i) => ({ s, i }))
      .filter(({ s, i }) => s.position !== i)
      .map(({ s, i }) => updateMut.mutateAsync({ id: s.id, body: { position: i } })),
  )
}

const moving = ref<NoteSummary | null>(null)
async function confirmMove(parentId: string | null) {
  const n = moving.value
  if (!n) return
  try {
    await updateMut.mutateAsync({ id: n.id, body: parentId ? { parent_id: parentId } : { clear_parent: true } })
    toast.success('Halaman dipindahkan')
    moving.value = null
  } catch (err) {
    toast.error(err, 'Gagal memindahkan halaman')
  }
}

async function remove(n: NoteSummary) {
  const subs = descendantIds(notes.value, n.id)
  const ok = await ask({
    header: 'Hapus halaman?',
    message: subs.size
      ? `${noteLabel(n)} dan ${subs.size} sub-halamannya akan dihapus permanen.`
      : `${noteLabel(n)} akan dihapus permanen.`,
    acceptLabel: 'Hapus',
    danger: true,
  })
  if (!ok) return
  await deleteMut.mutateAsync(n.id)
  if (selectedId.value && (selectedId.value === n.id || subs.has(selectedId.value))) {
    void router.replace(n.parent_id ? `/dashboard/notes/${n.parent_id}` : '/dashboard/notes')
  }
}

const panelProps = computed(() => ({ notes: notes.value, selectedId: selectedId.value, loading: treeQuery.isPending.value }))
const panelEvents = {
  select: open,
  create,
  favorite: toggleFavorite,
  move: (n: NoteSummary) => (moving.value = n),
  reorder,
  remove,
}
</script>

<template>
  <div class="flex min-w-0 gap-6">
    <aside class="hidden w-72 shrink-0 lg:block">
      <div class="sticky top-24">
        <NoteTreePanel v-bind="panelProps" v-on="panelEvents" />
      </div>
    </aside>

    <Drawer v-model:visible="treeDrawer" header="Halaman" class="w-full max-w-sm">
      <NoteTreePanel v-bind="panelProps" v-on="panelEvents" />
    </Drawer>

    <main class="flex min-w-0 flex-1 flex-col gap-4">
      <Button label="Daftar halaman" severity="secondary" outlined size="small" class="self-start lg:hidden" @click="treeDrawer = true">
        <template #icon><PhSidebarSimple class="size-4" /></template>
      </Button>

      <Card v-if="selectedId">
        <template #content>
          <NoteEditorPanel :note-id="selectedId" :notes="notes" @create-child="create" />
        </template>
      </Card>

      <EmptyState
        v-else
        :icon="PhFileText"
        :title="notes.length ? 'Pilih halaman' : 'Belum ada catatan'"
        :description="
          notes.length
            ? 'Buka halaman dari daftar, atau buat halaman baru.'
            : 'Tulis rencana, catatan rapat, atau dokumentasi. Ketik / untuk memilih jenis blok, @ untuk menautkan invoice, project, atau to-do.'
        "
        action-label="Halaman baru"
        @action="create(null)"
      />
    </main>

    <NoteMoveDialog :note="moving" :notes="notes" :saving="updateMut.isPending.value" @close="moving = null" @confirm="confirmMove" />
  </div>
</template>
