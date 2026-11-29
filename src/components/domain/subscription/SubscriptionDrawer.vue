<script setup lang="ts">
import { PhArrowUUpLeft, PhFileText, PhPause, PhPencilSimple, PhPlay, PhTrash } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Drawer from 'primevue/drawer'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import { computed, ref } from 'vue'

import BillPayDialog from '@/components/domain/subscription/BillPayDialog.vue'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { usePermission } from '@/composables/common/usePermission'
import { billCaption, billingModeLabel, billStatus, directionText, isBillOpen } from '@/composables/subscription/subscriptionLabels'
import {
  useDeleteSubscriptionMutation,
  useSetSubscriptionActiveMutation,
  useSkipBillMutation,
  useUndoBillMutation,
} from '@/composables/subscription/useSubscriptionMutations'
import { useSubscriptionBillsQuery } from '@/composables/subscription/useSubscriptionQueries'
import { formatDate } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import type { Subscription, SubscriptionBill } from '@/types/subscription'

const props = defineProps<{ subscription: Subscription | null }>()
const emit = defineEmits<{ close: []; edit: [sub: Subscription] }>()

const visible = computed({ get: () => !!props.subscription, set: (v) => !v && emit('close') })
const { can } = usePermission()
const canWrite = computed(() => can('finance.write'))
const ask = useAppConfirm()

const text = computed(() => directionText(props.subscription?.direction))
const expense = computed(() => props.subscription?.direction === 'expense')

const billsQuery = useSubscriptionBillsQuery(() => props.subscription?.id ?? null)
const activeMut = useSetSubscriptionActiveMutation()
const deleteMut = useDeleteSubscriptionMutation()
const skipMut = useSkipBillMutation()
const undoMut = useUndoBillMutation()
const paying = ref<SubscriptionBill | null>(null)

async function undo(b: SubscriptionBill) {
  const paid = b.status === 'paid'
  const ok = await ask({
    header: paid ? 'Batalkan pembayaran?' : 'Batalkan lewati?',
    message: paid
      ? `Transaksi ${text.value.ledger} ${formatRupiah(b.amount)} untuk periode ${formatDate(b.due_on)} ikut dihapus.`
      : `Periode ${formatDate(b.due_on)} kembali menjadi belum dibayar.`,
    acceptLabel: 'Batalkan',
    danger: paid,
  })
  if (ok) await undoMut.mutateAsync({ id: b.subscription_id, dueOn: b.due_on })
}

async function remove() {
  const s = props.subscription
  if (!s) return
  const ok = await ask({
    header: `Hapus langganan ${s.client_name}?`,
    message: `Pengingat dan riwayat periode hilang. Transaksi ${text.value.ledger} yang sudah tercatat tetap ada.`,
    acceptLabel: 'Hapus',
    danger: true,
  })
  if (!ok) return
  await deleteMut.mutateAsync(s.id)
  emit('close')
}
</script>

<template>
  <Drawer v-model:visible="visible" position="right" :pt="{ root: { class: 'w-full md:w-drawer' } }">
    <template #header>
      <div v-if="subscription" class="flex min-w-0 flex-1 flex-col">
        <span class="truncate text-h2">{{ subscription.client_name }}</span>
        <span class="truncate text-label text-secondary">{{ subscription.name }} · {{ expense ? 'Platform & vendor' : 'Langganan klien' }}</span>
      </div>
    </template>

    <div v-if="subscription" class="flex flex-col gap-5">
      <dl class="grid grid-cols-2 gap-x-4 gap-y-3 rounded-card border border-border p-4 text-label">
        <div class="flex flex-col gap-0.5">
          <dt class="text-caption text-tertiary">Nominal</dt>
          <dd class="num text-ink">{{ formatRupiah(subscription.amount) }}</dd>
        </div>
        <div class="flex flex-col gap-0.5">
          <dt class="text-caption text-tertiary">Siklus</dt>
          <dd class="text-ink">{{ subscription.rule_text }}</dd>
        </div>
        <div class="flex flex-col gap-0.5">
          <dt class="text-caption text-tertiary">Setara per bulan</dt>
          <dd class="num text-ink">{{ formatRupiah(subscription.monthly_amount) }}</dd>
        </div>
        <div class="flex flex-col gap-0.5">
          <dt class="text-caption text-tertiary">Mode tagihan</dt>
          <dd class="text-ink">{{ billingModeLabel(subscription) }}</dd>
        </div>
        <div class="flex flex-col gap-0.5">
          <dt class="text-caption text-tertiary">{{ text.account }}</dt>
          <dd class="text-ink">{{ subscription.account_name || '—' }}</dd>
        </div>
        <div class="flex flex-col gap-0.5">
          <dt class="text-caption text-tertiary">Pengingat</dt>
          <dd class="text-ink">{{ subscription.remind_days_before ? `${subscription.remind_days_before} hari sebelumnya` : 'Saat jatuh tempo' }}</dd>
        </div>
        <div class="flex flex-col gap-0.5">
          <dt class="text-caption text-tertiary">Mulai</dt>
          <dd class="text-ink">{{ formatDate(subscription.starts_on) }}<template v-if="subscription.ends_on"> – {{ formatDate(subscription.ends_on) }}</template></dd>
        </div>
        <div class="flex flex-col gap-0.5">
          <dt class="text-caption text-tertiary">{{ text.paidTotal }}</dt>
          <dd :class="['num', expense ? 'text-expense' : 'text-income']">{{ formatRupiah(subscription.paid_total) }}</dd>
        </div>
        <div v-if="subscription.notes" class="col-span-2 flex flex-col gap-0.5">
          <dt class="text-caption text-tertiary">Catatan</dt>
          <dd class="whitespace-pre-line text-secondary">{{ subscription.notes }}</dd>
        </div>
      </dl>

      <div v-if="canWrite" class="flex flex-wrap gap-2">
        <Button label="Ubah" severity="secondary" outlined size="small" @click="emit('edit', subscription)">
          <template #icon><PhPencilSimple class="size-4" /></template>
        </Button>
        <Button
          :label="subscription.active ? 'Jeda' : 'Aktifkan'"
          severity="secondary"
          outlined
          size="small"
          :loading="activeMut.isPending.value"
          @click="activeMut.mutate({ id: subscription.id, active: !subscription.active })"
        >
          <template #icon><component :is="subscription.active ? PhPause : PhPlay" class="size-4" /></template>
        </Button>
        <Button label="Hapus" severity="danger" text size="small" class="ml-auto" @click="remove">
          <template #icon><PhTrash class="size-4" /></template>
        </Button>
      </div>

      <section class="flex flex-col gap-2">
        <h3 class="text-label font-semibold text-ink">Riwayat periode</h3>
        <p v-if="!subscription.active" class="text-caption text-tertiary">Langganan dijeda: tidak ada pengingat sampai diaktifkan lagi.</p>
        <div v-if="billsQuery.isPending.value" class="flex flex-col gap-2">
          <Skeleton v-for="i in 4" :key="i" class="h-12" />
        </div>
        <ul v-else class="flex flex-col divide-y divide-border rounded-card border border-border">
          <li v-for="b in billsQuery.data.value ?? []" :key="b.due_on" class="flex flex-wrap items-center gap-3 px-3 py-2.5">
            <div class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="text-label text-ink">{{ formatDate(b.due_on) }}</span>
              <span class="text-caption text-tertiary">{{ billCaption(b, formatDate(b.paid_on)) }}</span>
            </div>
            <span class="num text-label text-secondary">{{ formatRupiah(b.amount) }}</span>
            <Tag :severity="billStatus(b.status).severity" :value="billStatus(b.status).label" />
            <Button
              v-if="b.status === 'invoiced' && b.invoice_id"
              v-tooltip.left="'Lihat invoice'"
              as="router-link"
              :to="`/dashboard/invoices/${b.invoice_id}`"
              text
              rounded
              severity="secondary"
              size="small"
              aria-label="Lihat invoice periode ini"
            >
              <template #icon><PhFileText class="size-4" /></template>
            </Button>
            <div v-else-if="canWrite" class="flex items-center gap-1">
              <template v-if="isBillOpen(b.status)">
                <Button :label="text.payAction" size="small" @click="paying = b" />
                <Button label="Lewati" size="small" text severity="secondary" @click="skipMut.mutate({ id: b.subscription_id, dueOn: b.due_on })" />
              </template>
              <Button v-else v-tooltip.left="'Batalkan'" text rounded severity="secondary" size="small" aria-label="Batalkan status periode" @click="undo(b)">
                <template #icon><PhArrowUUpLeft class="size-4" /></template>
              </Button>
            </div>
          </li>
        </ul>
      </section>
    </div>
    <BillPayDialog :bill="paying" :account-id="subscription?.account_id" @close="paying = null" />
  </Drawer>
</template>
