import type { TreeNode } from 'primevue/treenode'

import type { NoteSummary } from '@/types/productivity'

export const UNTITLED = 'Tanpa judul'

export function noteLabel(n: Pick<NoteSummary, 'title'>): string {
  return n.title.trim() || UNTITLED
}

function childrenOf(notes: NoteSummary[], parentId: string | null): NoteSummary[] {
  return notes.filter((n) => n.parent_id === parentId).sort((a, b) => a.position - b.position || a.updated_at.localeCompare(b.updated_at))
}

/** Membentuk node Tree PrimeVue dari daftar datar halaman. */
export function buildNoteTree(notes: NoteSummary[], parentId: string | null = null): TreeNode[] {
  return childrenOf(notes, parentId).map((n) => {
    const children = buildNoteTree(notes, n.id)
    return { key: n.id, label: noteLabel(n), data: n, children, leaf: children.length === 0 }
  })
}

export function siblingsOf(notes: NoteSummary[], note: NoteSummary): NoteSummary[] {
  return childrenOf(notes, note.parent_id)
}

export function descendantIds(notes: NoteSummary[], id: string): Set<string> {
  const out = new Set<string>()
  const walk = (pid: string) => {
    for (const n of notes) {
      if (n.parent_id === pid && !out.has(n.id)) {
        out.add(n.id)
        walk(n.id)
      }
    }
  }
  walk(id)
  return out
}

export function ancestorsOf(notes: NoteSummary[], id: string): NoteSummary[] {
  const byId = new Map(notes.map((n) => [n.id, n]))
  const out: NoteSummary[] = []
  let cur = byId.get(id)?.parent_id ?? null
  while (cur && out.length < 50) {
    const parent = byId.get(cur)
    if (!parent) break
    out.unshift(parent)
    cur = parent.parent_id
  }
  return out
}
