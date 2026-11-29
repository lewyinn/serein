<script setup lang="ts">
import { PhArrowRight, PhArrowsClockwise, PhGearSix, PhMagnifyingGlass, PhPlus } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Panel from 'primevue/panel'
import Tag from 'primevue/tag'

import {
  deltaTag,
  invoiceStatusTag,
  OVERDUE_TAG,
  scopeTag,
  transactionKindTag,
  transactionStatusTag,
  type TagSpec,
} from '@/lib/tags'

const surfaces = [
  { name: '--canvas', cls: 'bg-canvas' },
  { name: '--surface', cls: 'bg-surface' },
  { name: '--surface-muted', cls: 'bg-surface-muted' },
  { name: '--surface-sunken', cls: 'bg-surface-sunken' },
  { name: '--border', cls: 'bg-border' },
  { name: '--border-strong', cls: 'bg-border-strong' },
  { name: '--accent', cls: 'bg-accent' },
  { name: '--accent-soft', cls: 'bg-accent-soft' },
]
const texts = [
  { name: 'ink', cls: 'text-ink' },
  { name: 'secondary', cls: 'text-secondary' },
  { name: 'tertiary', cls: 'text-tertiary' },
  { name: 'accent-ink', cls: 'text-accent-ink' },
  { name: 'income', cls: 'text-income' },
  { name: 'expense', cls: 'text-expense' },
  { name: 'warning', cls: 'text-warning' },
  { name: 'personal', cls: 'text-personal' },
  { name: 'business', cls: 'text-business' },
]
const type = [
  { cls: 'text-display', label: 'display · 44/700' },
  { cls: 'text-stat num', label: 'stat · Rp 12.450.000' },
  { cls: 'text-h1', label: 'h1 · Selamat pagi, Ridho' },
  { cls: 'text-h2', label: 'h2 · Proyeksi Arus Kas' },
  { cls: 'text-body-lg', label: 'body-lg · paragraf landing' },
  { cls: 'text-body', label: 'body · teks UI default 14px' },
  { cls: 'text-label', label: 'label · label form, header tabel' },
  { cls: 'text-caption', label: 'caption · metadata, sumbu chart' },
  { cls: 'font-mono', label: 'mono · INV/2026/11/0007' },
]

const tagGroups: Array<{ title: string; tags: TagSpec[] }> = [
  {
    title: 'Status invoice',
    tags: ['draft', 'sent', 'partially_paid', 'paid', 'overdue', 'void'].map(invoiceStatusTag).concat(OVERDUE_TAG),
  },
  { title: 'Scope & jenis', tags: [scopeTag('personal'), scopeTag('business'), ...['income', 'expense', 'transfer'].map(transactionKindTag)] },
  { title: 'Status transaksi', tags: ['posted', 'pending', 'skipped'].map(transactionStatusTag) },
  { title: 'Delta', tags: [deltaTag(12), deltaTag(-4.2), deltaTag(8, { inverse: true }), deltaTag(0)] },
]
</script>

<template>
  <Panel header="Fondasi: warna, tipografi, tombol, tag" toggleable>
    <div class="flex flex-col gap-6">
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div v-for="s in surfaces" :key="s.name" class="flex flex-col gap-1">
          <div :class="['h-12 rounded-control border border-border-strong', s.cls]" />
          <span class="font-mono text-caption text-secondary">{{ s.name }}</span>
        </div>
      </div>

      <div class="flex flex-wrap gap-4">
        <span v-for="t in texts" :key="t.name" :class="['text-label', t.cls]">{{ t.name }}</span>
      </div>

      <div class="flex flex-col gap-2">
        <p v-for="t in type" :key="t.label" :class="t.cls">{{ t.label }}</p>
      </div>

      <div class="flex flex-col gap-3">
        <h2 class="text-h2">Tombol</h2>
        <div class="flex flex-wrap items-center gap-3">
          <Button label="Catat transaksi">
            <template #icon><PhPlus class="size-4" /></template>
          </Button>
          <Button label="Sekunder" severity="secondary" outlined />
          <Button label="Terbitkan invoice" severity="warn">
            <template #icon><PhArrowRight class="size-4" /></template>
          </Button>
          <Button label="Teks" text />
          <Button label="Hapus" severity="danger" />
          <Button severity="secondary" outlined aria-label="Refresh">
            <template #icon><PhArrowsClockwise class="size-4" /></template>
          </Button>
          <Button severity="secondary" text aria-label="Pengaturan">
            <template #icon><PhGearSix class="size-4" /></template>
          </Button>
          <Button label="Menyimpan" loading />
          <Button label="Nonaktif" disabled />
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <Button label="Small 32" size="small" />
          <Button label="Default 36" />
          <Button label="Large 44" size="large" />
          <Button label="Cari" severity="secondary" outlined size="small">
            <template #icon><PhMagnifyingGlass class="size-4" /></template>
          </Button>
        </div>
      </div>

      <div class="flex flex-col gap-3">
        <h2 class="text-h2">Tag (lib/tags.ts)</h2>
        <div v-for="g in tagGroups" :key="g.title" class="flex flex-wrap items-center gap-2">
          <span class="w-36 text-label text-secondary">{{ g.title }}</span>
          <Tag v-for="t in g.tags" :key="t.label" :severity="t.severity" :value="t.label">
            <template #icon>
              <component :is="t.icon" v-if="t.icon" class="size-3" aria-hidden="true" />
            </template>
          </Tag>
        </div>
      </div>
    </div>
  </Panel>
</template>
