<script setup lang="ts">
import { formatPercent, formatRupiah, MINUS } from '@/lib/money'
import type { InvoiceCalcResult, InvoiceFormTax } from '@/types/invoice'

defineProps<{ calc: InvoiceCalcResult | null; taxes: InvoiceFormTax[]; error?: string | null }>()
</script>

<template>
  <dl class="flex flex-col gap-1.5 text-label" aria-live="polite">
    <div class="flex justify-between gap-4"><dt class="text-secondary">Subtotal</dt><dd class="num">{{ calc ? formatRupiah(calc.subtotal) : '—' }}</dd></div>
    <template v-if="calc?.discount_amount">
      <div class="flex justify-between gap-4"><dt class="text-secondary">Diskon</dt><dd class="num">{{ MINUS }}{{ formatRupiah(calc.discount_amount) }}</dd></div>
      <div class="flex justify-between gap-4"><dt class="text-secondary">DPP</dt><dd class="num">{{ formatRupiah(calc.dpp) }}</dd></div>
    </template>
    <div v-for="(t, j) in taxes" :key="t.key" class="flex justify-between gap-4">
      <dt class="text-secondary">{{ t.name || 'Pajak' }} {{ t.rate ? formatPercent(t.rate, 2) : '' }}</dt>
      <dd class="num">{{ calc ? `${t.mode === 'deduct' ? MINUS : '+'}${formatRupiah(calc.tax_amounts[j] ?? 0)}` : '—' }}</dd>
    </div>
    <div class="mt-1 flex items-baseline justify-between gap-4 border-t border-border pt-2">
      <dt class="font-semibold">Total yang harus dibayar</dt>
      <dd class="num text-h2">{{ calc ? formatRupiah(calc.total) : '—' }}</dd>
    </div>
    <p v-if="error" class="text-caption text-warning">{{ error }}</p>
  </dl>
</template>
