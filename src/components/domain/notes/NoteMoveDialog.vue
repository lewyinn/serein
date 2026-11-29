<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import TreeSelect from 'primevue/treeselect'
import type { TreeNode } from 'primevue/treenode'
import { computed, ref, watch } from 'vue'

import { buildNoteTree, descendantIds, noteLabel } from '@/lib/notes'
import type { NoteSummary } from '@/types/productivity'

const ROOT = '__root__'

const props = defineProps<{ note: NoteSummary | null; notes: NoteSummary[]; saving: boolean }>()
const emit = defineEmits<{ close: []; confirm: [parentId: string | null] }>()

const visible = computed({
  get: () => !!props.note,
  set: (v) => !v && emit('close'),
})

const selected = ref<Record<string, boolean>>({})
watch(
  () => props.note,
  (n) => (selected.value = { [n?.parent_id ?? ROOT]: true }),
)

/** Halaman itu sendiri dan turunannya tidak boleh dipilih sebagai induk baru. */
const options = computed<TreeNode[]>(() => {
  if (!props.note) return []
  const blocked = descendantIds(props.notes, props.note.id)
  blocked.add(props.note.id)
  const allowed = props.notes.filter((n) => !blocked.has(n.id))
  return [{ key: ROOT, label: 'Halaman utama (tanpa induk)', leaf: true }, ...buildNoteTree(allowed)]
})

function confirm() {
  const key = Object.keys(selected.value)[0] ?? ROOT
  emit('confirm', key === ROOT ? null : key)
}
</script>

<template>
  <Dialog v-model:visible="visible" modal dismissable-mask :header="note ? `Pindahkan ${noteLabel(note)}` : 'Pindahkan'" class="w-full max-w-md">
    <div class="flex flex-col gap-2">
      <label for="note-move-target" class="text-label text-secondary">Halaman induk baru</label>
      <TreeSelect
        v-model="selected"
        input-id="note-move-target"
        :options="options"
        selection-mode="single"
        placeholder="Pilih halaman"
        class="w-full"
      />
    </div>
    <template #footer>
      <Button label="Batal" severity="secondary" outlined @click="emit('close')" />
      <Button label="Pindahkan" :loading="saving" @click="confirm" />
    </template>
  </Dialog>
</template>
