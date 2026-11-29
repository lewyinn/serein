<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import { useSubscriptionSummaryQuery } from '@/composables/subscription/useSubscriptionQueries'
import { formatRupiah } from '@/lib/money'

/** MRR langganan klien vs biaya platform bulanan pada workspace aktif. */
const summaryQuery = useSubscriptionSummaryQuery()
const s = computed(() => summaryQuery.data.value)
const empty = computed(() => !!s.value && s.value.active_income === 0 && s.value.active_expense === 0)
</script>

<template>
  <section class="flex flex-col gap-3" aria-labelledby="recurring-title">
    <div class="flex items-center justify-between gap-3">
      <h2 id="recurring-title" class="text-h2">Arus kas rutin</h2>
      <RouterLink to="/dashboard/subscriptions" class="shrink-0 rounded-control text-label text-secondary hover:text-ink">Langganan</RouterLink>
    </div>

    <p v-if="summaryQuery.isLoading.value" class="text-label text-tertiary">Memuat ringkasan…</p>
    <p v-else-if="!s || empty" class="text-label text-tertiary">
      Belum ada langganan aktif. Catat retainer klien dan biaya platform di menu Langganan & Platform.
    </p>
    <dl v-else class="flex flex-col divide-y divide-border">
      <div class="flex items-center justify-between gap-3 py-2">
        <dt class="text-label text-secondary">MRR ({{ s.active_income }} klien)</dt>
        <dd class="num text-label font-semibold text-income">{{ formatRupiah(s.mrr) }}</dd>
      </div>
      <div class="flex items-center justify-between gap-3 py-2">
        <dt class="text-label text-secondary">Biaya platform/bulan ({{ s.active_expense }})</dt>
        <dd class="num text-label font-semibold text-expense">{{ formatRupiah(s.monthly_burn_rate) }}</dd>
      </div>
      <div class="flex items-center justify-between gap-3 py-2">
        <dt class="text-label text-ink">Bersih per bulan</dt>
        <dd :class="['num text-label font-semibold', s.net_recurring_cashflow < 0 ? 'text-expense' : 'text-ink']">
          {{ formatRupiah(s.net_recurring_cashflow) }}
        </dd>
      </div>
    </dl>
  </section>
</template>
