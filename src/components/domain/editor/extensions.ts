import { Extension, mergeAttributes, type Editor, type Range } from '@tiptap/core'
import Image from '@tiptap/extension-image'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import Mention from '@tiptap/extension-mention'
import { TableKit } from '@tiptap/extension-table'
import { Placeholder } from '@tiptap/extensions'
import { PluginKey } from '@tiptap/pm/state'
import StarterKit from '@tiptap/starter-kit'
import Suggestion, { type SuggestionOptions, type SuggestionProps } from '@tiptap/suggestion'
import { VueRenderer } from '@tiptap/vue-3'

import { mentionHref } from '@/lib/mentions'
import { calendarService } from '@/services/productivity.service'
import type { MentionItem } from '@/types/productivity'

import SuggestionMenu from './SuggestionMenu.vue'

interface MenuRef {
  onKeyDown: (p: { event: KeyboardEvent }) => boolean
}

/** Merender menu saran sebagai komponen Vue yang menempel di posisi kursor. */
function vueSuggestionRender<I>(): SuggestionOptions<I>['render'] {
  return () => {
    let renderer: VueRenderer | null = null

    const place = (props: SuggestionProps<I>) => {
      const rect = props.clientRect?.()
      const el = renderer?.element as HTMLElement | undefined
      if (!rect || !el) return
      el.style.position = 'fixed'
      el.style.zIndex = '1200'
      el.style.left = `${Math.min(rect.left, window.innerWidth - 300)}px`
      const below = rect.bottom + 6
      el.style.top = below + 300 > window.innerHeight ? `${Math.max(8, rect.top - 6 - el.offsetHeight)}px` : `${below}px`
    }

    const destroy = () => {
      renderer?.element?.remove()
      renderer?.destroy()
      renderer = null
    }

    return {
      onStart(props) {
        renderer = new VueRenderer(SuggestionMenu, { props, editor: props.editor })
        if (renderer.element) document.body.appendChild(renderer.element)
        requestAnimationFrame(() => place(props))
      },
      onUpdate(props) {
        renderer?.updateProps(props)
        requestAnimationFrame(() => place(props))
      },
      onKeyDown(props) {
        if (props.event.key === 'Escape') {
          destroy()
          return true
        }
        return (renderer?.ref as MenuRef | undefined)?.onKeyDown(props) ?? false
      },
      onExit: destroy,
    }
  }
}

export interface SlashItem {
  title: string
  hint: string
  keywords: string
  run: (editor: Editor, range: Range) => void
}

export interface EditorHandlers {
  onImage: () => void
}

function slashItems(handlers: EditorHandlers): SlashItem[] {
  const chain = (editor: Editor, range: Range) => editor.chain().focus().deleteRange(range)
  return [
    { title: 'Teks', hint: 'Paragraf', keywords: 'text paragraf teks', run: (e, r) => chain(e, r).setParagraph().run() },
    { title: 'Judul 1', hint: '#', keywords: 'heading h1 judul', run: (e, r) => chain(e, r).setHeading({ level: 1 }).run() },
    { title: 'Judul 2', hint: '##', keywords: 'heading h2 judul', run: (e, r) => chain(e, r).setHeading({ level: 2 }).run() },
    { title: 'Judul 3', hint: '###', keywords: 'heading h3 judul', run: (e, r) => chain(e, r).setHeading({ level: 3 }).run() },
    { title: 'Daftar poin', hint: '-', keywords: 'bullet list poin', run: (e, r) => chain(e, r).toggleBulletList().run() },
    { title: 'Daftar bernomor', hint: '1.', keywords: 'numbered ordered nomor', run: (e, r) => chain(e, r).toggleOrderedList().run() },
    { title: 'Checklist', hint: '[]', keywords: 'todo task checklist centang', run: (e, r) => chain(e, r).toggleTaskList().run() },
    { title: 'Kutipan', hint: '>', keywords: 'quote kutipan', run: (e, r) => chain(e, r).toggleBlockquote().run() },
    { title: 'Kode', hint: '```', keywords: 'code kode', run: (e, r) => chain(e, r).toggleCodeBlock().run() },
    { title: 'Pembatas', hint: '---', keywords: 'divider garis pembatas', run: (e, r) => chain(e, r).setHorizontalRule().run() },
    { title: 'Tabel', hint: '3 × 3', keywords: 'table tabel', run: (e, r) => chain(e, r).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
    {
      title: 'Gambar',
      hint: 'dari URL',
      keywords: 'image gambar foto',
      run: (e, r) => {
        chain(e, r).run()
        handlers.onImage()
      },
    },
  ]
}

const SlashCommand = Extension.create<{ handlers: EditorHandlers }>({
  name: 'slashCommand',
  addOptions() {
    return { handlers: { onImage: () => undefined } }
  },
  addProseMirrorPlugins() {
    const items = slashItems(this.options.handlers)
    return [
      Suggestion<SlashItem>({
        editor: this.editor,
        char: '/',
        pluginKey: new PluginKey('slashCommand'),
        items: ({ query }) => {
          const q = query.toLowerCase()
          return items.filter((i) => i.title.toLowerCase().includes(q) || i.keywords.includes(q))
        },
        command: ({ editor, range, props }) => props.run(editor, range),
        render: vueSuggestionRender<SlashItem>(),
      }),
    ]
  },
})

/** Mention menyimpan jenis item (`ref`) agar chip bisa diarahkan ke halaman yang benar. */
const ClarioMention = Mention.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      ref: {
        default: 'note',
        parseHTML: (el) => el.getAttribute('data-mention-ref'),
        renderHTML: (attrs) => ({ 'data-mention-ref': attrs.ref }),
      },
    }
  },
}).configure({
  HTMLAttributes: { class: 'mention' },
  renderHTML({ options, node }) {
    return [
      'a',
      mergeAttributes(options.HTMLAttributes, {
        href: mentionHref(node.attrs.ref, node.attrs.id),
        'data-mention-ref': node.attrs.ref,
        'data-id': node.attrs.id,
      }),
      `@${node.attrs.label ?? ''}`,
    ]
  },
  suggestion: {
    char: '@',
    items: async ({ query }) => (query.trim().length < 1 ? [] : calendarService.mentions(query)),
    command: ({ editor, range, props }) => {
      const item = props as unknown as MentionItem
      editor
        .chain()
        .focus()
        .insertContentAt(range, [
          { type: 'mention', attrs: { id: item.id, label: item.label, ref: item.type } },
          { type: 'text', text: ' ' },
        ])
        .run()
    },
    render: vueSuggestionRender(),
  },
})

export function buildExtensions(placeholder: string, handlers: EditorHandlers) {
  return [
    StarterKit.configure({
      link: { openOnClick: false, autolink: true },
      heading: { levels: [1, 2, 3] },
    }),
    Placeholder.configure({ placeholder }),
    TaskList,
    TaskItem.configure({ nested: true }),
    TableKit.configure({ table: { resizable: false } }),
    Image.configure({ inline: false }),
    ClarioMention,
    SlashCommand.configure({ handlers }),
  ]
}
