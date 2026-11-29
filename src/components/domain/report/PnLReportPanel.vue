<script setup lang="ts">
import { PhArrowDownLeft, PhArrowUpRight, PhInfo, PhTrendUp } from '@phosphor-icons/vue'
import Card from 'primevue/card'
import Skeleton from 'primevue/skeleton'
import { computed } from 'vue'

import StatCard from '@/components/shared/StatCard.vue'
import { formatPercent, formatRupiah } from '@/lib/money'
import type { PnLReport } from '@/types/report'

const props = defineProps<{ report: PnLReport | null; loading?: boolean }>()

const marginText = computed(() => (props.report?.net_margin_pct ? formatPercent(props.report.net_margin_pct, 2) : '—'))
const loss = computed(() => (props.report?.net_profit ?? 0) < 0)
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="grid gap-4 sm:grid-cols-3">
      <StatCard label="Pendapatan" :icon="PhArrowDownLeft" :value="report?.total_revenue" :loading="loading" />
      <StatCard label="Beban" :icon="PhArrowUpRight" :value="report?.total_expense" :loading="loading" />
      <StatCard label="Laba bersih" :icon="PhTrendUp" :value="report?.net_profit" :loading="loading" :hint="`Margin bersih ${marginText}`" />
    </div>

    <Card>
      <template #content>
        <div v-if="loading" class="flex flex-col gap-2">
          <Skeleton v-for="i in 6" :key="i" class="h-8" />
        </div>
        <div v-else-if="report" class="flex flex-col gap-5">
          <section class="flex flex-col gap-1" aria-labelledby="pnl-revenue">
            <h3 id="pnl-revenue" class="text-label font-semibold text-ink">Pendapatan</h3>
            <ul class="flex flex-col divide-y divide-border">
              <li v-for="l in report.revenue" :key="`r-${l.category_id ?? l.label}`" class="flex items-center justify-between gap-3 py-2 text-label">
                <span class="min-w-0 truncate text-secondary">{{ l.label }}</span>
                <span class="num shrink-0 text-right text-ink">{{ formatRupiah(l.amount) }}</span>
              </li>
              <li v-if="!report.revenue.length" class="py-2 text-label text-tertiary">Belum ada pendapatan di periode ini.</li>
            </ul>
            <div class="flex items-center justify-between gap-3 border-t border-border-strong pt-2 text-label font-semibold">
              <span>Total pendapatan</span>
              <span class="num text-right text-income">{{ formatRupiah(report.total_revenue) }}</span>
            </div>
          </section>

          <section class="flex flex-col gap-1" aria-labelledby="pnl-expense">
            <h3 id="pnl-expense" class="text-label font-semibold text-ink">Beban</h3>
            <ul class="flex flex-col divide-y divide-border">
              <li v-for="l in report.expenses" :key="`e-${l.category_id ?? l.label}`" class="flex items-center justify-between gap-3 py-2 text-label">
                <span class="min-w-0 truncate text-secondary">{{ l.label }}</span>
                <span class="num shrink-0 text-right text-ink">{{ formatRupiah(l.amount) }}</span>
              </li>
              <li v-if="!report.expenses.length" class="py-2 text-label text-tertiary">Belum ada beban di periode ini.</li>
            </ul>
            <div class="flex items-center justify-between gap-3 border-t border-border-strong pt-2 text-label font-semibold">
              <span>Total beban</span>
              <span class="num text-right text-expense">{{ formatRupiah(report.total_expense) }}</span>
            </div>
          </section>

          <div class="flex flex-wrap items-center justify-between gap-3 rounded-control bg-surface-muted px-3 py-3">
            <div class="flex flex-col">
              <span class="font-semibold text-ink">{{ loss ? 'Rugi bersih' : 'Laba bersih' }}</span>
              <span class="text-caption text-tertiary">Margin bersih <span class="num">{{ marginText }}</span></span>
            </div>
            <span :class="['num text-h2 font-semibold', loss ? 'text-expense' : 'text-income']">{{ formatRupiah(report.net_profit) }}</span>
          </div>

          <section class="flex flex-col gap-1 rounded-card border border-border p-3" aria-labelledby="pnl-equity">
            <h3 id="pnl-equity" class="flex items-center gap-1.5 text-label font-semibold text-ink">
              <PhInfo class="size-4 text-tertiary" aria-hidden="true" />Di luar laba rugi
            </h3>
            <p class="text-caption text-tertiary">Uang pribadi yang masuk atau keluar dari bisnis. Tidak dihitung sebagai pendapatan maupun beban.</p>
            <dl class="flex flex-col divide-y divide-border">
              <div class="flex items-center justify-between gap-3 py-2 text-label">
                <dt class="text-secondary">Suntik modal</dt>
                <dd class="num text-right text-ink">{{ formatRupiah(report.capital_injected) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-3 py-2 text-label">
                <dt class="text-secondary">Prive</dt>
                <dd class="num text-right text-ink">{{ formatRupiah(report.owner_drawn) }}</dd>
              </div>
            </dl>
          </section>
        </div>
      </template>
    </Card>
  </div>
</template>
