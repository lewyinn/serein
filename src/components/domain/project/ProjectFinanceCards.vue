<script setup lang="ts">
import { PhFileText, PhMoney, PhReceipt, PhTrendUp } from '@phosphor-icons/vue'
import { computed } from 'vue'

import StatCard from '@/components/shared/StatCard.vue'
import { formatCompact, formatPercent, formatRupiah } from '@/lib/money'
import type { Money } from '@/types/common'
import type { ProjectSummary } from '@/types/project'

/** Empat kartu profitabilitas project: kontrak vs tagihan, pemasukan, biaya langsung, laba & margin. */
const props = defineProps<{ summary: ProjectSummary | null; contractValue: Money | null; loading?: boolean }>()

const contract = computed(() => props.summary?.contract_value ?? props.contractValue)
const invoiced = computed(() => props.summary?.invoiced_total ?? null)

const contractHint = computed(() => {
  if (!contract.value) return 'Belum ada nilai kontrak'
  const rest = props.summary?.uninvoiced ?? 0
  return rest > 0 ? `Sisa ${formatCompact(rest)} belum ditagihkan` : 'Seluruh kontrak sudah ditagihkan'
})

const incomeHint = computed(() => {
  const due = props.summary?.outstanding ?? 0
  return due > 0 ? `Piutang ${formatRupiah(due)}` : 'Tidak ada piutang'
})

const margin = computed(() => props.summary?.margin_pct ?? '')
const profitHint = computed(() => (margin.value ? `Margin ${formatPercent(margin.value, 2)}` : 'Margin muncul setelah ada pemasukan'))
</script>

<template>
  <ul class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <li>
      <StatCard
        label="Ditagihkan dari kontrak"
        :icon="PhFileText"
        :value="invoiced"
        :loading="loading"
        :progress="contract ? { value: invoiced ?? 0, max: contract } : null"
        :hint="contractHint"
      />
    </li>
    <li>
      <StatCard label="Pemasukan diterima" :icon="PhMoney" :value="summary?.income_total" :loading="loading" :hint="incomeHint" />
    </li>
    <li>
      <StatCard label="Biaya langsung" :icon="PhReceipt" :value="summary?.expense_total" :loading="loading" hint="Pengeluaran yang ditandai ke project ini" />
    </li>
    <li>
      <StatCard label="Laba bersih" :icon="PhTrendUp" :value="summary?.profit" :loading="loading" :hint="profitHint" />
    </li>
  </ul>
</template>
