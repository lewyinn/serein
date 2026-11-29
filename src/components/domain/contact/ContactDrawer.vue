<script setup lang="ts">
import { PhArchive, PhPencilSimple, PhTrash, PhTrayArrowUp } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Drawer from 'primevue/drawer'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import { quotationStatusTag } from '@/components/domain/quotation/quotation-status'
import { useContactQuery } from '@/composables/bizops/useBizOpsQueries'
import { formatDate } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import { invoiceStatusTag, type TagSpec } from '@/lib/tags'
import type { Contact, ContactDetail, ContactLinkedItem } from '@/types/bizops'

import { CONTACT_KIND } from './contact-kind'

const props = defineProps<{ contactId: string | null; canWrite: boolean }>()
const emit = defineEmits<{ close: []; edit: [contact: Contact]; toggleArchive: [contact: Contact]; remove: [contact: Contact] }>()

const visible = computed({ get: () => !!props.contactId, set: (v) => !v && emit('close') })
const detailQuery = useContactQuery(() => props.contactId)
const c = computed<ContactDetail | null>(() => (detailQuery.data.value?.id === props.contactId ? (detailQuery.data.value ?? null) : null))

const PROJECT_STATUS: Record<string, TagSpec> = {
  active: { severity: 'info', label: 'Berjalan' },
  completed: { severity: 'success', label: 'Selesai' },
  archived: { severity: 'secondary', label: 'Arsip' },
}
const SUB_STATUS: Record<string, TagSpec> = {
  active: { severity: 'success', label: 'Aktif' },
  paused: { severity: 'secondary', label: 'Dijeda' },
}

interface Section {
  key: string
  title: string
  items: ContactLinkedItem[]
  link: (it: ContactLinkedItem) => string | { path: string; query: Record<string, string> }
  tag: (status: string) => TagSpec
}
const sections = computed<Section[]>(() => {
  const d = c.value
  if (!d) return []
  return [
    { key: 'inv', title: 'Invoice', items: d.invoices, link: (it) => `/dashboard/invoices/${it.id}`, tag: invoiceStatusTag },
    { key: 'quo', title: 'Quotation', items: d.quotations, link: (it) => `/dashboard/quotations/${it.id}`, tag: quotationStatusTag },
    { key: 'prj', title: 'Project', items: d.projects, link: (it) => `/dashboard/projects/${it.id}`, tag: (s) => PROJECT_STATUS[s] ?? { severity: 'secondary', label: s } },
    {
      key: 'sub',
      title: 'Langganan',
      items: d.subscriptions,
      link: (it) => ({ path: '/dashboard/subscriptions', query: { open: it.id } }),
      tag: (s) => SUB_STATUS[s] ?? { severity: 'secondary', label: s },
    },
  ]
})
</script>

<template>
  <Drawer v-model:visible="visible" position="right" :pt="{ root: { class: 'w-full md:w-drawer' } }">
    <template #header>
      <div v-if="c" class="flex min-w-0 flex-1 flex-col">
        <span class="flex flex-wrap items-center gap-2">
          <span class="truncate text-h2">{{ c.name }}</span>
          <Tag :severity="CONTACT_KIND[c.kind].severity" :value="CONTACT_KIND[c.kind].label" />
          <Tag v-if="c.archived_at" severity="secondary" value="Diarsipkan" />
        </span>
        <span v-if="c.pic_name" class="truncate text-label text-secondary">PIC: {{ c.pic_name }}</span>
      </div>
    </template>

    <div v-if="!c" class="flex flex-col gap-3">
      <Skeleton class="h-24" />
      <Skeleton class="h-40" />
    </div>

    <div v-else class="flex flex-col gap-5">
      <dl class="grid grid-cols-3 gap-3 rounded-card border border-border p-4">
        <div class="flex flex-col gap-0.5">
          <dt class="text-caption text-tertiary">Omzet terkumpul</dt>
          <dd class="num text-label font-semibold text-income">{{ formatRupiah(c.total_collected) }}</dd>
        </div>
        <div class="flex flex-col gap-0.5">
          <dt class="text-caption text-tertiary">Piutang</dt>
          <dd :class="['num text-label font-semibold', c.outstanding > 0 ? 'text-warning' : 'text-ink']">{{ formatRupiah(c.outstanding) }}</dd>
        </div>
        <div class="flex flex-col gap-0.5">
          <dt class="text-caption text-tertiary">Pengeluaran</dt>
          <dd class="num text-label font-semibold text-ink">{{ formatRupiah(c.total_spent) }}</dd>
        </div>
      </dl>

      <dl class="grid grid-cols-2 gap-x-4 gap-y-3 text-label">
        <div class="flex min-w-0 flex-col gap-0.5">
          <dt class="text-caption text-tertiary">Email</dt>
          <dd class="truncate text-ink">{{ c.email || '—' }}</dd>
        </div>
        <div class="flex min-w-0 flex-col gap-0.5">
          <dt class="text-caption text-tertiary">Telepon</dt>
          <dd class="text-ink">{{ c.phone || '—' }}</dd>
        </div>
        <div class="flex min-w-0 flex-col gap-0.5">
          <dt class="text-caption text-tertiary">NPWP</dt>
          <dd class="font-mono text-ink">{{ c.tax_id || '—' }}</dd>
        </div>
        <div class="flex min-w-0 flex-col gap-0.5">
          <dt class="text-caption text-tertiary">Jatuh tempo default</dt>
          <dd class="text-ink">{{ c.default_due_days ? `${c.default_due_days} hari` : '—' }}</dd>
        </div>
        <div v-if="c.address" class="col-span-2 flex flex-col gap-0.5">
          <dt class="text-caption text-tertiary">Alamat</dt>
          <dd class="whitespace-pre-line text-secondary">{{ c.address }}</dd>
        </div>
        <div v-if="c.notes" class="col-span-2 flex flex-col gap-0.5">
          <dt class="text-caption text-tertiary">Catatan</dt>
          <dd class="whitespace-pre-line text-secondary">{{ c.notes }}</dd>
        </div>
      </dl>

      <div v-if="canWrite" class="flex flex-wrap gap-2">
        <Button label="Ubah" severity="secondary" outlined size="small" @click="emit('edit', c)">
          <template #icon><PhPencilSimple class="size-4" aria-hidden="true" /></template>
        </Button>
        <Button :label="c.archived_at ? 'Pulihkan' : 'Arsipkan'" severity="secondary" outlined size="small" @click="emit('toggleArchive', c)">
          <template #icon><component :is="c.archived_at ? PhTrayArrowUp : PhArchive" class="size-4" aria-hidden="true" /></template>
        </Button>
        <Button label="Hapus" severity="danger" text size="small" class="ml-auto" @click="emit('remove', c)">
          <template #icon><PhTrash class="size-4" aria-hidden="true" /></template>
        </Button>
      </div>

      <section v-for="s in sections" :key="s.key" class="flex flex-col gap-2">
        <h3 class="text-label font-semibold text-ink">{{ s.title }} <span class="text-tertiary">({{ s.items.length }})</span></h3>
        <p v-if="!s.items.length" class="text-caption text-tertiary">Belum ada {{ s.title.toLowerCase() }}.</p>
        <ul v-else class="flex flex-col divide-y divide-border rounded-card border border-border">
          <li v-for="it in s.items" :key="it.id">
            <RouterLink :to="s.link(it)" class="flex items-center gap-3 rounded-control px-3 py-2.5 hover:bg-surface-muted">
              <div class="flex min-w-0 flex-1 flex-col gap-0.5">
                <span class="truncate text-label text-ink">{{ it.label }}</span>
                <span class="text-caption text-tertiary">{{ formatDate(it.date) }}</span>
              </div>
              <span class="num shrink-0 text-label text-secondary">{{ formatRupiah(it.amount) }}</span>
              <Tag :severity="s.tag(it.status).severity" :value="s.tag(it.status).label" />
            </RouterLink>
          </li>
        </ul>
      </section>
    </div>
  </Drawer>
</template>
