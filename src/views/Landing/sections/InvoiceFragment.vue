<script setup lang="ts">
import Tag from 'primevue/tag'

import { formatRupiah, MINUS } from '@/lib/money'

const items = [
  { desc: 'Desain UI dashboard', qty: '1 paket', price: 8_000_000 },
  { desc: 'Revisi & handoff', qty: '8 jam', price: 250_000, amount: 2_000_000 },
].map((i) => ({ ...i, amount: i.amount ?? i.price }))
const subtotal = items.reduce((sum, i) => sum + i.amount, 0)
const ppn = Math.round((subtotal * 11) / 100)
const pph23 = Math.round((subtotal * 2) / 100)
const total = subtotal + ppn - pph23
</script>

<template>
  <div class="rounded-card bg-paper p-5 text-paper-ink shadow-lg md:p-7">
    <div class="flex items-start justify-between gap-4 border-b border-paper-border pb-4">
      <div class="flex flex-col">
        <span class="text-label font-semibold">Studio Rapi</span>
        <span class="text-caption text-paper-muted">Kepada: PT Contoh Kreatif</span>
      </div>
      <div class="flex flex-col items-end gap-1">
        <span class="font-mono text-label">INV/2026/11/0007</span>
        <Tag severity="success" value="Lunas" />
      </div>
    </div>

    <div class="flex flex-col divide-y divide-paper-border">
      <div v-for="item in items" :key="item.desc" class="flex items-baseline justify-between gap-4 py-3">
        <div class="flex min-w-0 flex-col">
          <span class="truncate">{{ item.desc }}</span>
          <span class="text-caption text-paper-muted">{{ item.qty }} × {{ formatRupiah(item.price) }}</span>
        </div>
        <span class="num shrink-0">{{ formatRupiah(item.amount) }}</span>
      </div>
    </div>

    <div class="ml-auto flex max-w-xs flex-col gap-1.5 border-t border-paper-border pt-3 text-label">
      <div class="flex justify-between gap-4">
        <span class="text-paper-muted">Subtotal</span>
        <span class="num">{{ formatRupiah(subtotal) }}</span>
      </div>
      <div class="flex justify-between gap-4">
        <span class="text-paper-muted">PPN 11%</span>
        <span class="num">+{{ formatRupiah(ppn) }}</span>
      </div>
      <div class="flex justify-between gap-4">
        <span class="text-paper-muted">PPh 23 2%</span>
        <span class="num">{{ MINUS }}{{ formatRupiah(pph23) }}</span>
      </div>
      <div class="mt-1 flex justify-between gap-4 border-t border-paper-border pt-2 text-body font-semibold">
        <span>Total dibayar</span>
        <span class="num">{{ formatRupiah(total) }}</span>
      </div>
    </div>
  </div>
</template>
