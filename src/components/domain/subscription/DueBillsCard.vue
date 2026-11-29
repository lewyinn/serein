<script setup lang="ts">
import { PhBellRinging, PhCheckCircle, PhFileText } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import { computed, ref } from 'vue'

import BillPayDialog from '@/components/domain/subscription/BillPayDialog.vue'
import { usePermission } from '@/composables/common/usePermission'
import { billStatus, directionText, dueText, isBillOpen, isExpense } from '@/composables/subscription/subscriptionLabels'
import { useSkipBillMutation } from '@/composables/subscription/useSubscriptionMutations'
import { useDueBillsQuery } from '@/composables/subscription/useSubscriptionQueries'
import { formatDate } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import type { SubscriptionBill } from '@/types/subscription'

const props = withDefaults(defineProps<{ title?: string; limit?: number; hideWhenEmpty?: boolean }>(), {
  title: 'Tagihan langganan jatuh tempo',
  limit: 0,
  hideWhenEmpty: false,
})
const emit = defineEmits<{ open: [subscriptionId: string] }>()

const { can } = usePermission()
const dueQuery = useDueBillsQuery()
const skipMut = useSkipBillMutation()
const bills = computed(() => dueQuery.data.value ?? [])

// Tagihan klien (uang masuk) dan tagihan platform (uang keluar) dijumlah terpisah.
const dueNow = computed(() => bills.value.filter((b) => b.status !== 'upcoming' && isBillOpen(b.status)))
const toCollect = computed(() => dueNow.value.filter((b) => !isExpense(b.direction)).reduce((sum, b) => sum + b.amount, 0))
const toPay = computed(() => dueNow.value.filter((b) => isExpense(b.direction)).reduce((sum, b) => sum + b.amount, 0))

const paying = ref<SubscriptionBill | null>(null)
</script>

<template>
  <Card v-if="!props.hideWhenEmpty || bills.length">
    <template #title>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="flex items-center gap-2 text-h2"><PhBellRinging class="size-4.5 text-accent" aria-hidden="true" />{{ title }}</h2>
        <span v-if="toCollect > 0 || toPay > 0" class="flex flex-wrap gap-x-3 text-label text-secondary">
          <span v-if="toCollect > 0">Tagih <span class="num text-income">{{ formatRupiah(toCollect) }}</span></span>
          <span v-if="toPay > 0">Bayar <span class="num text-expense">{{ formatRupiah(toPay) }}</span></span>
        </span>
      </div>
    </template>
    <template #content>
      <div v-if="dueQuery.isPending.value" class="flex flex-col gap-2">
        <Skeleton v-for="i in 3" :key="i" class="h-14" />
      </div>
      <p v-else-if="!bills.length" class="flex items-center gap-2 text-label text-secondary">
        <PhCheckCircle class="size-4 text-income" aria-hidden="true" /> Tidak ada tagihan yang perlu diingatkan.
      </p>
      <ul v-else class="flex flex-col divide-y divide-border">
        <li v-for="b in limit ? bills.slice(0, limit) : bills" :key="`${b.subscription_id}-${b.due_on}`" class="flex flex-wrap items-center gap-3 py-2.5">
          <div
            class="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5 rounded-control"
            role="button"
            tabindex="0"
            @click="emit('open', b.subscription_id)"
            @keydown.enter.prevent="emit('open', b.subscription_id)"
          >
            <span class="truncate text-label font-semibold text-ink">{{ b.client_name }} <span class="font-normal text-secondary">· {{ b.name }}</span></span>
            <span class="flex flex-wrap items-center gap-2 text-caption text-tertiary">
              <Tag :severity="isExpense(b.direction) ? 'secondary' : 'info'" :value="directionText(b.direction).billLabel" />
              <Tag :severity="billStatus(b.status).severity" :value="b.status === 'invoiced' ? billStatus(b.status).label : dueText(b)" />
              Periode {{ formatDate(b.due_on) }}
            </span>
          </div>
          <span :class="['num text-label', isExpense(b.direction) ? 'text-expense' : 'text-ink']">{{ formatRupiah(b.amount) }}</span>
          <Button
            v-if="b.status === 'invoiced' && b.invoice_id"
            as="router-link"
            :to="`/dashboard/invoices/${b.invoice_id}`"
            label="Lihat invoice"
            size="small"
            text
            severity="secondary"
          >
            <template #icon><PhFileText class="size-4" aria-hidden="true" /></template>
          </Button>
          <div v-else-if="can('finance.write') && isBillOpen(b.status)" class="flex items-center gap-1">
            <Button :label="directionText(b.direction).payAction" size="small" @click="paying = b" />
            <Button
              label="Lewati"
              size="small"
              text
              severity="secondary"
              :loading="skipMut.isPending.value && skipMut.variables.value?.dueOn === b.due_on"
              @click="skipMut.mutate({ id: b.subscription_id, dueOn: b.due_on })"
            />
          </div>
        </li>
      </ul>
      <p v-if="limit && bills.length > limit" class="pt-2 text-caption text-tertiary">+{{ bills.length - limit }} tagihan lain</p>
    </template>
  </Card>
  <BillPayDialog :bill="paying" @close="paying = null" />
</template>
