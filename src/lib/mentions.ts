import type { MentionType } from '@/types/productivity'

/** Rute halaman detail untuk setiap jenis mention di editor blok. */
export function mentionHref(type: MentionType | string, id: string): string {
  switch (type) {
    case 'note':
      return `/dashboard/notes/${id}`
    case 'todo':
      return `/dashboard/todos?open=${id}`
    case 'project':
      return `/dashboard/projects/${id}`
    case 'invoice':
      return `/dashboard/invoices/${id}`
    default:
      return '/dashboard'
  }
}
