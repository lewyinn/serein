import type { TagSpec } from '@/lib/tags'
import type { ContactKind } from '@/types/bizops'

export const CONTACT_KIND: Record<ContactKind, TagSpec> = {
  client: { severity: 'info', label: 'Klien' },
  vendor: { severity: 'warn', label: 'Vendor' },
  both: { severity: 'secondary', label: 'Klien & vendor' },
}
