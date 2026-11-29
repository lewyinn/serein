<script setup lang="ts">
import { PhArrowDownLeft, PhArrowUpRight, PhBuildings, PhCalendarCheck, PhHardDrives, PhPlus, PhRepeat, PhScales } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Skeleton from 'primevue/skeleton'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import Tabs from 'primevue/tabs'
import Tag from 'primevue/tag'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import DueBillsCard from '@/components/domain/subscription/DueBillsCard.vue'
import SubscriptionDrawer from '@/components/domain/subscription/SubscriptionDrawer.vue'
import SubscriptionFormDialog from '@/components/domain/subscription/SubscriptionFormDialog.vue'
import EmptyState from '@/components/shared/EmptyState.vue'
import QueryErrorState from '@/components/shared/QueryErrorState.vue'
import StatCard from '@/components/shared/StatCard.vue'
import { useWorkspace } from '@/composables/business/useWorkspace'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { billingModeLabel, defaultBillingMode } from '@/composables/subscription/subscriptionLabels'
import { useSubscriptionsQuery, useSubscriptionSummaryQuery } from '@/composables/subscription/useSubscriptionQueries'
import { formatDate, formatRelativeDay } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import { subscriptionService } from '@/services/subscription.service'
import type { Subscription, SubscriptionDirection } from '@/types/subscription'

const route = useRoute()
const router = useRouter()
const { can } = usePermission()
const canWrite = computed(() => can('finance.write'))

// Langganan berada di dalam modul Bisnis (bisa difilter per bisnis spesifik atau tampil semua bisnis).
const ws = useWorkspace()
const inBusiness = computed(() => ws.kind.value === 'business')
const hasAnyBusiness = computed(() => ws.businesses.value.length > 0 || !ws.query.isSuccess.value)

const subsQuery = useSubscriptionsQuery()
const summaryQuery = useSubscriptionSummaryQuery()
const subs = computed(() => subsQuery.data.value ?? [])
const summary = computed(() => summaryQuery.data.value ?? null)

// Tab aktif disimpan di URL (?tab=platform) agar tautan dan tombol kembali tetap konsisten.
const tab = computed<SubscriptionDirection>({
  get: () => (route.query.tab === 'platform' ? 'expense' : 'income'),
  set: (v) => {
    const { tab: _tab, ...rest } = route.query
    void router.replace({ query: v === 'expense' ? { ...rest, tab: 'platform' } : rest })
  },
})
const directionOf = (s: Subscription): SubscriptionDirection => (s.direction === 'expense' ? 'expense' : 'income')
const tabSubs = computed(() => subs.value.filter((s) => directionOf(s) === tab.value))
const tabActive = computed(() => tabSubs.value.filter((s) => s.active))
const tabUnpaid = computed(() => ({
  count: tabActive.value.reduce((sum, s) => sum + s.unpaid_count, 0),
  amount: tabActive.value.reduce((sum, s) => sum + s.unpaid_amount, 0),
}))
const countOf = (d: SubscriptionDirection) => subs.value.filter((s) => directionOf(s) === d).length

usePageHeader(
  'Langganan & Platform',
  () =>
    `${inBusiness.value ? (ws.activeBusiness.value?.name ?? 'Bisnis') : 'Semua Bisnis'} · ${summary.value?.active_income ?? 0} klien, ${summary.value?.active_expense ?? 0} platform aktif`,
)

const openId = computed(() => (typeof route.query.open === 'string' ? route.query.open : null))
const openSub = computed(() => subs.value.find((s) => s.id === openId.value) ?? null)
function open(id: string) {
  void router.replace({ query: { ...route.query, open: id } })
}
function closeDrawer() {
  const { open: _open, ...rest } = route.query
  void router.replace({ query: rest })
}

// Langganan yang dibuka lewat tautan ikut memindahkan tab ke jenisnya.
watch(openSub, (s) => {
  if (s && directionOf(s) !== tab.value) {
    const { tab: _tab, ...rest } = route.query
    void router.replace({ query: directionOf(s) === 'expense' ? { ...rest, tab: 'platform' } : rest })
  }
})

// Tautan ?open= dari kalender/notifikasi: pindah ke workspace bisnis pemilik langganan.
watch(
  [openId, inBusiness],
  async ([id, isBiz]) => {
    if (!id || isBiz) return
    try {
      const sub = await subscriptionService.get(id)
      if (sub.business_id) ws.setWorkspace(sub.business_id)
    } catch {
      // Langganan tidak ditemukan: biarkan pengguna memilih bisnis sendiri.
    }
  },
  { immediate: true },
)

const formTarget = ref<Subscription | 'new' | null>(null)

const copy = computed(() =>
  tab.value === 'expense'
    ? {
        intro: 'Tagihan rutin yang Anda bayar, misalnya Vercel, AWS, atau Figma. Serein mengingatkan jatuh temponya dan mencatatnya sebagai pengeluaran.',
        newLabel: 'Langganan platform baru',
        emptyTitle: 'Belum ada langganan platform',
        emptyDesc: 'Catat layanan yang Anda bayar rutin, seperti hosting, domain, atau lisensi desain, supaya biaya bulanan bisnis terlihat jelas.',
        unpaid: 'belum dibayar',
      }
    : {
        intro: 'Klien yang bayar rutin: Serein mengingatkan jatuh temponya dan mencatat pembayaran sebagai pemasukan.',
        newLabel: 'Langganan klien baru',
        emptyTitle: 'Belum ada langganan klien',
        emptyDesc: 'Catat klien yang bayar rutin, misalnya maintenance website bulanan atau hosting tahunan. Serein akan mengingatkan saat waktunya menagih.',
        unpaid: 'belum dibayar',
      },
)

const isAuto = (s: Subscription) => (s.billing_mode || defaultBillingMode(directionOf(s))) !== defaultBillingMode(directionOf(s))
</script>

<template>
  <EmptyState
    v-if="!hasAnyBusiness"
    :icon="PhBuildings"
    title="Buat bisnis pertama Anda dulu"
    description="Langganan klien dan platform dikelola di dalam workspace bisnis."
  >
    <div class="flex flex-wrap justify-center gap-2">
      <Button label="Kelola bisnis" @click="router.push('/dashboard/businesses')" />
    </div>
  </EmptyState>
  <div v-else class="flex flex-col gap-4">
    <QueryErrorState v-if="subsQuery.isError.value" :error="subsQuery.error.value" @retry="subsQuery.refetch()" />

    <div class="grid gap-4 sm:grid-cols-3">
      <StatCard
        label="MRR"
        :icon="PhArrowDownLeft"
        :value="summary?.mrr"
        :loading="summaryQuery.isPending.value"
        :hint="`Pendapatan rutin per bulan dari ${summary?.active_income ?? 0} klien`"
      />
      <StatCard
        label="Biaya platform per bulan"
        :icon="PhArrowUpRight"
        :value="summary?.monthly_burn_rate"
        :loading="summaryQuery.isPending.value"
        :hint="`${summary?.active_expense ?? 0} langganan platform aktif`"
      />
      <StatCard
        label="Arus kas rutin bersih"
        :icon="PhScales"
        :value="summary?.net_recurring_cashflow"
        :loading="summaryQuery.isPending.value"
        hint="MRR dikurangi biaya platform"
      />
    </div>

    <DueBillsCard v-if="subs.length" @open="open" />

    <Tabs v-model:value="tab">
      <TabList>
        <Tab value="income">Langganan klien <span class="num text-tertiary">({{ countOf('income') }})</span></Tab>
        <Tab value="expense">Platform &amp; vendor <span class="num text-tertiary">({{ countOf('expense') }})</span></Tab>
      </TabList>
    </Tabs>

    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex min-w-0 flex-col gap-0.5">
        <p class="text-secondary">{{ copy.intro }}</p>
        <p v-if="tabUnpaid.count" class="text-caption text-tertiary">
          {{ tabUnpaid.count }} periode {{ copy.unpaid }} · <span class="num">{{ formatRupiah(tabUnpaid.amount) }}</span>
        </p>
      </div>
      <Button v-if="canWrite" :label="copy.newLabel" @click="formTarget = 'new'">
        <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
      </Button>
    </div>

    <div v-if="subsQuery.isPending.value" class="grid gap-4 md:grid-cols-2">
      <Skeleton v-for="i in 4" :key="i" class="h-32" />
    </div>
    <EmptyState
      v-else-if="!tabSubs.length"
      :icon="tab === 'expense' ? PhHardDrives : PhRepeat"
      :title="copy.emptyTitle"
      :description="copy.emptyDesc"
      :action-label="canWrite ? 'Buat langganan' : undefined"
      @action="formTarget = 'new'"
    />
    <ul v-else class="grid gap-4 md:grid-cols-2">
      <li v-for="s in tabSubs" :key="s.id" class="min-w-0">
        <Card :class="['h-full', !s.active && 'opacity-70']">
          <template #content>
            <div
              class="flex cursor-pointer flex-col gap-3 rounded-control"
              role="button"
              tabindex="0"
              @click="open(s.id)"
              @keydown.enter.prevent="open(s.id)"
            >
              <div class="flex items-start justify-between gap-3">
                <div class="flex min-w-0 flex-col gap-0.5">
                  <span class="truncate font-semibold">{{ s.client_name }}</span>
                  <span class="truncate text-label text-secondary">{{ s.name }}</span>
                </div>
                <div class="flex shrink-0 flex-col items-end gap-0.5">
                  <span :class="['num font-semibold', tab === 'expense' ? 'text-expense' : 'text-income']">{{ formatRupiah(s.amount) }}</span>
                  <span v-if="s.monthly_amount && s.monthly_amount !== s.amount" class="num text-caption text-tertiary">≈ {{ formatRupiah(s.monthly_amount) }}/bln</span>
                </div>
              </div>
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="flex items-center gap-1.5 text-label text-secondary">
                  <PhRepeat class="size-3.5 shrink-0" aria-hidden="true" />{{ s.rule_text }}
                </span>
                <span v-if="s.active && s.next_due_on" class="flex items-center gap-1.5 text-label">
                  <PhCalendarCheck class="size-3.5 text-tertiary" aria-hidden="true" />
                  {{ formatDate(s.next_due_on) }}
                  <span class="text-tertiary">· {{ formatRelativeDay(s.next_due_on) }}</span>
                </span>
              </div>
              <div class="flex flex-wrap gap-1">
                <Tag v-if="!inBusiness && s.business_name" severity="secondary" :value="s.business_name" />
                <Tag v-if="isAuto(s)" severity="info" :value="billingModeLabel(s)" />
                <Tag v-if="!s.active" severity="secondary" value="Dijeda" />
                <Tag v-if="s.unpaid_count" severity="danger" :value="`${s.unpaid_count} ${copy.unpaid}`" />
                <Tag v-else-if="s.active" severity="success" value="Lancar" />
              </div>
            </div>
          </template>
        </Card>
      </li>
    </ul>

    <SubscriptionDrawer :subscription="openSub" @close="closeDrawer" @edit="formTarget = $event" />
    <SubscriptionFormDialog :subscription="formTarget" :direction="tab" @close="formTarget = null" @saved="open($event.id)" />
  </div>
</template>
