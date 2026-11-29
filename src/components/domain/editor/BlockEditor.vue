<script setup lang="ts">
import type { JSONContent } from '@tiptap/core'
import { DragHandle } from '@tiptap/extension-drag-handle-vue-3'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { BubbleMenu } from '@tiptap/vue-3/menus'
import { PhCode, PhDotsSixVertical, PhLinkSimple, PhListChecks, PhTextB, PhTextItalic, PhTextStrikethrough } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import { onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'

import type { RichDoc } from '@/types/productivity'

import { buildExtensions } from './extensions'

const props = withDefaults(
  defineProps<{
    modelValue: RichDoc | null | undefined
    placeholder?: string
    editable?: boolean
    /** Membuat to-do dari teks checklist; null bila dibatalkan/gagal. */
    convertTask?: (text: string) => Promise<{ id: string; label: string } | null>
  }>(),
  { placeholder: "Ketik '/' untuk memilih blok, '@' untuk menautkan item…", editable: true, convertTask: undefined },
)

const emit = defineEmits<{ 'update:modelValue': [doc: RichDoc] }>()
const router = useRouter()

const imageDialog = ref(false)
const imageUrl = ref('')
const linkDialog = ref(false)
const linkUrl = ref('')

const editor = useEditor({
  content: (props.modelValue ?? { type: 'doc', content: [] }) as JSONContent,
  editable: props.editable,
  extensions: buildExtensions(props.placeholder, {
    onImage: () => {
      imageUrl.value = ''
      imageDialog.value = true
    },
  }),
  editorProps: {
    attributes: { class: 'block-editor prose-clario', 'aria-label': 'Isi dokumen' },
    // Klik chip mention membuka item yang ditautkan lewat router, bukan navigasi penuh.
    handleClick: (_view, _pos, event) => {
      const target = (event.target as HTMLElement | null)?.closest('a.mention') as HTMLAnchorElement | null
      if (!target) return false
      event.preventDefault()
      void router.push(target.getAttribute('href') ?? '/dashboard')
      return true
    },
  },
  onUpdate: ({ editor: ed }) => emit('update:modelValue', ed.getJSON() as RichDoc),
})

onBeforeUnmount(() => editor.value?.destroy())

function insertImage() {
  const url = imageUrl.value.trim()
  if (!/^https?:\/\//i.test(url)) return
  editor.value?.chain().focus().setImage({ src: url }).run()
  imageDialog.value = false
}

function openLink() {
  linkUrl.value = (editor.value?.getAttributes('link').href as string | undefined) ?? ''
  linkDialog.value = true
}

function applyLink() {
  const url = linkUrl.value.trim()
  const chain = editor.value?.chain().focus().extendMarkRange('link')
  if (!url) chain?.unsetLink().run()
  else if (/^(https?:\/\/|mailto:)/i.test(url)) chain?.setLink({ href: url }).run()
  linkDialog.value = false
}

/** Posisi item checklist di sekitar kursor (depth node taskItem), atau null. */
function taskItemDepth(): number | null {
  const $from = editor.value?.state.selection.$from
  if (!$from) return null
  for (let d = $from.depth; d > 0; d--) {
    if ($from.node(d).type.name === 'taskItem') return d
  }
  return null
}

const converting = ref(false)
async function convertToTodo() {
  const ed = editor.value
  const depth = taskItemDepth()
  if (!ed || depth === null || !props.convertTask) return
  const $from = ed.state.selection.$from
  const text = $from.node(depth).textContent.trim()
  if (!text) return
  converting.value = true
  try {
    const created = await props.convertTask(text)
    if (!created) return
    const { schema } = ed.state
    const mention = schema.nodes.mention!.create({ id: created.id, label: created.label, ref: 'todo' })
    const paragraph = schema.nodes.paragraph!.create(null, [mention])
    const start = $from.start(depth)
    const end = $from.end(depth)
    ed.chain()
      .focus()
      .command(({ tr }) => {
        tr.replaceWith(start, end, paragraph)
        return true
      })
      .run()
  } finally {
    converting.value = false
  }
}

const tableActions = [
  { label: 'Baris +', run: () => editor.value?.chain().focus().addRowAfter().run() },
  { label: 'Kolom +', run: () => editor.value?.chain().focus().addColumnAfter().run() },
  { label: 'Hapus baris', run: () => editor.value?.chain().focus().deleteRow().run() },
  { label: 'Hapus kolom', run: () => editor.value?.chain().focus().deleteColumn().run() },
  { label: 'Hapus tabel', run: () => editor.value?.chain().focus().deleteTable().run() },
]
</script>

<template>
  <div class="relative min-w-0">
    <template v-if="editor">
      <DragHandle v-if="editable" :editor="editor">
        <span class="drag-handle flex size-6 items-center justify-center rounded-chip text-tertiary" aria-hidden="true">
          <PhDotsSixVertical class="size-4" />
        </span>
      </DragHandle>

      <BubbleMenu v-if="editable" :editor="editor" :options="{ placement: 'top' }">
        <div class="flex flex-wrap items-center gap-0.5 rounded-control border border-border bg-surface p-1 shadow-lg">
          <template v-if="editor.isActive('table')">
            <Button v-for="a in tableActions" :key="a.label" :label="a.label" text severity="secondary" size="small" @click="a.run" />
          </template>
          <template v-else>
            <Button text severity="secondary" size="small" aria-label="Tebal" :class="editor.isActive('bold') && 'bg-surface-muted'" @click="editor.chain().focus().toggleBold().run()">
              <template #icon><PhTextB class="size-4" /></template>
            </Button>
            <Button text severity="secondary" size="small" aria-label="Miring" :class="editor.isActive('italic') && 'bg-surface-muted'" @click="editor.chain().focus().toggleItalic().run()">
              <template #icon><PhTextItalic class="size-4" /></template>
            </Button>
            <Button text severity="secondary" size="small" aria-label="Coret" :class="editor.isActive('strike') && 'bg-surface-muted'" @click="editor.chain().focus().toggleStrike().run()">
              <template #icon><PhTextStrikethrough class="size-4" /></template>
            </Button>
            <Button text severity="secondary" size="small" aria-label="Kode" :class="editor.isActive('code') && 'bg-surface-muted'" @click="editor.chain().focus().toggleCode().run()">
              <template #icon><PhCode class="size-4" /></template>
            </Button>
            <Button text severity="secondary" size="small" aria-label="Tautan" :class="editor.isActive('link') && 'bg-surface-muted'" @click="openLink">
              <template #icon><PhLinkSimple class="size-4" /></template>
            </Button>
            <Button
              v-if="convertTask && editor.isActive('taskItem')"
              label="Jadikan to-do"
              text
              size="small"
              :loading="converting"
              @click="convertToTodo"
            >
              <template #icon><PhListChecks class="size-4" /></template>
            </Button>
          </template>
        </div>
      </BubbleMenu>
    </template>

    <EditorContent :editor="editor" />

    <Dialog v-model:visible="imageDialog" modal dismissable-mask header="Sisipkan gambar" class="w-full max-w-md">
      <div class="flex flex-col gap-2">
        <label for="block-editor-image" class="text-label text-secondary">URL gambar (https://…)</label>
        <InputText id="block-editor-image" v-model="imageUrl" autofocus placeholder="https://contoh.com/gambar.png" @keydown.enter="insertImage" />
      </div>
      <template #footer>
        <Button label="Batal" severity="secondary" outlined @click="imageDialog = false" />
        <Button label="Sisipkan" :disabled="!/^https?:\/\//i.test(imageUrl.trim())" @click="insertImage" />
      </template>
    </Dialog>

    <Dialog v-model:visible="linkDialog" modal dismissable-mask header="Tautan" class="w-full max-w-md">
      <div class="flex flex-col gap-2">
        <label for="block-editor-link" class="text-label text-secondary">URL (kosongkan untuk menghapus tautan)</label>
        <InputText id="block-editor-link" v-model="linkUrl" autofocus placeholder="https://…" @keydown.enter="applyLink" />
      </div>
      <template #footer>
        <Button label="Batal" severity="secondary" outlined @click="linkDialog = false" />
        <Button label="Simpan" @click="applyLink" />
      </template>
    </Dialog>
  </div>
</template>
