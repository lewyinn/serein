<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import { useAccountsQuery } from '@/composables/account/useAccountQueries'
import { useBusinessOptions } from '@/composables/business/useBusinessQueries'
import { formatRupiah } from '@/lib/money'

/** Saldo rekening khusus bisnis (mode rekening terpisah). `businessId` null = semua bisnis. */
const props = defineProps<{ businessId: string | null }>()

const accountsQuery = useAccountsQuery(false, { allWorkspaces: true })

const accounts = computed(() =>
  (accountsQuery.data.value ?? []).filter(
    (a) => a.usage_scope === 'business' && (!props.businessId || !a.business_id || a.business_id === props.businessId),
  ),
)
const { businesses } = useBusinessOptions()
function ownerLabel(id: string | null | undefined): string {
  if (!id) return 'Semua bisnis'
  return businesses.value.find((b) => b.id === id)?.name ?? 'Khusus bisnis'
}
const total = computed(() => accounts.value.reduce((sum, a) => sum + a.current_balance, 0))
</script>

<template>
  <section class="flex flex-col gap-3" aria-labelledby="biz-acc-title">
    <div class="flex items-center justify-between gap-3">
      <div>
        <h2 id="biz-acc-title" class="text-h2">Saldo rekening bisnis</h2>
        <p v-if="accounts.length" class="num text-caption text-tertiary">Total {{ formatRupiah(total) }}</p>
      </div>
      <RouterLink to="/dashboard/accounts" class="shrink-0 rounded-control text-label text-secondary hover:text-ink">Kelola akun</RouterLink>
    </div>

    <p v-if="accountsQuery.isLoading.value" class="text-label text-tertiary">Memuat akun…</p>
    <p v-else-if="!accounts.length" class="text-label text-tertiary">
      Belum ada rekening khusus bisnis. Tandai akun sebagai "Khusus bisnis" di halaman Akun.
    </p>
    <ul v-else class="flex flex-col divide-y divide-border">
      <li v-for="a in accounts" :key="a.id" class="flex items-center justify-between gap-3 py-2">
        <RouterLink :to="`/dashboard/accounts/${a.id}`" class="flex min-w-0 flex-col rounded-control">
          <span class="truncate text-label text-ink">{{ a.name }}</span>
          <span class="truncate text-caption text-tertiary">{{ ownerLabel(a.business_id) }}</span>
        </RouterLink>
        <span :class="['num shrink-0 text-right text-label font-semibold', a.current_balance < 0 ? 'text-expense' : '']">
          {{ formatRupiah(a.current_balance) }}
        </span>
      </li>
    </ul>
  </section>
</template>
