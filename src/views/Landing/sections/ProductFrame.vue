<script setup lang="ts">
import { PhArrowDownLeft, PhArrowUpRight, PhScales, PhTrendUp } from '@phosphor-icons/vue'
import { useEventListener, usePreferredReducedMotion } from '@vueuse/core'
import Chart from 'primevue/chart'
import { computed, onMounted, ref } from 'vue'

import PreviewInvoiceCard from '@/components/shared/PreviewInvoiceCard.vue'
import StatCard from '@/components/shared/StatCard.vue'
import { baseChartOptions, cssVar, withAlpha } from '@/lib/chart'
import { formatCompact } from '@/lib/money'

const reduced = usePreferredReducedMotion()
const offset = ref(0)
let frame = 0

function update() {
  frame = 0
  offset.value = reduced.value === 'reduce' ? 0 : Math.min(window.scrollY, 400) / 400
}
useEventListener(
  'scroll',
  () => {
    if (!frame) frame = requestAnimationFrame(update)
  },
  { passive: true },
)
onMounted(update)

const lift = (px: number) => ({ transform: `translate3d(0, ${(-offset.value * px).toFixed(2)}px, 0)` })

const balances = [41.2, 40.6, 43.8, 43.1, 42.4, 47.9, 47.2, 46.4, 45.1, 52.6, 51.8, 50.9, 49.7, 48.2]
const chartData = computed(() => {
  const ink = cssVar('--ink')
  const accent = cssVar('--accent')
  const expense = cssVar('--expense')
  return {
    labels: balances.map((_, i) => `${i * 2 + 1} Des`),
    datasets: [
      {
        label: 'Saldo',
        data: balances.map((v) => Math.round(v * 1_000_000)),
        borderColor: ink,
        backgroundColor: withAlpha(accent, 0.12),
        fill: true,
        tension: 0.35,
        pointRadius: 0,
        borderWidth: 2,
      },
      {
        label: 'Batas aman',
        data: balances.map(() => 40_000_000),
        borderColor: expense,
        borderDash: [6, 6],
        borderWidth: 1.5,
        pointRadius: 0,
        fill: false,
      },
    ],
  }
})
const chartOptions = baseChartOptions({
  animation: false,
  plugins: { tooltip: { enabled: false } },
  scales: {
    x: { ticks: { maxTicksLimit: 4 } },
    y: { ticks: { maxTicksLimit: 4, callback: (v: number) => formatCompact(v) } },
  },
})
</script>

<template>
  <figure class="relative">
    <div class="hidden md:block">
      <div class="overflow-hidden rounded-panel border border-border-strong bg-canvas shadow-lg">
        <div class="flex items-center gap-4 border-b border-border px-4 py-3">
          <div class="flex gap-1.5" aria-hidden="true">
            <span class="size-2.5 rounded-full bg-border-strong" />
            <span class="size-2.5 rounded-full bg-border-strong" />
            <span class="size-2.5 rounded-full bg-border-strong" />
          </div>
          <span class="mx-auto rounded-control bg-surface-muted px-4 py-1 font-mono text-caption text-tertiary">
            serein.bisagitu.com/dashboard
          </span>
        </div>
        <div class="flex flex-col gap-4 p-6" aria-hidden="true" inert>
          <div class="flex items-end justify-between">
            <div>
              <p class="text-h1">Selamat pagi</p>
              <p class="text-label text-secondary">2 transaksi menunggu konfirmasi · 1 invoice jatuh tempo</p>
            </div>
          </div>
          <div class="grid grid-cols-3 gap-4">
            <StatCard label="Pemasukan" :icon="PhArrowDownLeft" :value="24830000" :delta-pct="12" :trend="[8, 12, 9, 14, 13, 18, 21]" trend-color="--income" />
            <StatCard label="Pengeluaran" :icon="PhArrowUpRight" :value="11200000" :delta-pct="-4" delta-inverse :trend="[10, 9, 11, 8, 9, 7, 8]" trend-color="--expense" />
            <StatCard label="Net" :icon="PhScales" :value="13630000" :delta-pct="18" :trend="[2, 4, 3, 6, 5, 8, 9]" />
          </div>
          <div class="rounded-card bg-surface-muted p-5">
            <p class="text-h2">Proyeksi Arus Kas</p>
            <p class="mb-3 text-caption text-tertiary">Saldo harian 30 hari ke depan</p>
            <div class="h-44">
              <Chart type="line" :data="chartData" :options="chartOptions" class="h-full" />
            </div>
          </div>
        </div>
      </div>

      <div class="absolute -left-8 top-24 w-60 -rotate-2 shadow-md lg:-left-12" :style="lift(8)" aria-hidden="true">
        <StatCard label="Proyeksi 30 hari" :icon="PhTrendUp" :value="52600000" :trend="[41, 40, 44, 43, 48, 46, 52]" trend-color="--accent" />
      </div>
      <div class="absolute -right-6 top-10 w-60 rotate-2 shadow-md lg:-right-10" :style="lift(12)" aria-hidden="true">
        <PreviewInvoiceCard number="INV/2026/11/0007" customer="PT Contoh Kreatif" status="paid" :amount="7500000" />
      </div>
    </div>

    <div class="flex flex-col items-center gap-4 md:hidden">
      <div class="w-72 overflow-hidden rounded-hero border border-border-strong bg-canvas p-3 shadow-lg" aria-hidden="true" inert>
        <div class="mx-auto mb-3 h-1.5 w-16 rounded-full bg-border-strong" />
        <div class="flex flex-col gap-3">
          <p class="text-h2">Selamat pagi</p>
          <StatCard label="Pemasukan" :icon="PhArrowDownLeft" :value="24830000" :delta-pct="12" />
          <StatCard label="Pengeluaran" :icon="PhArrowUpRight" :value="11200000" :delta-pct="-4" delta-inverse />
          <div class="rounded-card bg-surface-muted p-3">
            <p class="mb-2 text-label">Proyeksi 30 hari</p>
            <div class="h-28">
              <Chart type="line" :data="chartData" :options="chartOptions" class="h-full" />
            </div>
          </div>
        </div>
      </div>
      <div class="flex w-full max-w-sm flex-col gap-3" aria-hidden="true">
        <PreviewInvoiceCard number="INV/2026/11/0007" customer="PT Contoh Kreatif" status="paid" :amount="7500000" />
      </div>
    </div>

    <figcaption class="mt-12 text-center text-caption text-tertiary md:mt-14">Data ilustrasi</figcaption>
  </figure>
</template>
