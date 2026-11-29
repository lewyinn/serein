<script setup lang="ts">
import { PhTrash } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import ProgressBar from 'primevue/progressbar'
import Timeline from 'primevue/timeline'
import { computed } from 'vue'

import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { useDeletePaymentMutation } from '@/composables/invoice/useInvoiceMutations'
import { formatDate, formatDateTime } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import type { Invoice } from '@/types/invoice'

const props = defineProps<{ invoice: Invoice; canWrite: boolean }>()
const emit = defineEmits<{ deletePayment: [paymentId: string] }>()

const ask = useAppConfirm()
const deletePayMut = useDeletePaymentMutation()

const pct = computed(() => (props.invoice.total > 0 ? Math.min(100, Math.round((props.invoice.amount_paid * 100) / props.invoice.total)) : 0))
const payments = computed(() => [...(props.invoice.payments ?? [])].sort((a, b) => b.paid_on.localeCompare(a.paid_on)))

const timeline = computed(() => {
  const inv = props.invoice
  const events: Array<{ at: string; label: string; detail?: string }> = [{ at: inv.created_at, label: 'Draft dibuat' }]
  if (inv.sent_at) events.push({ at: inv.sent_at, label: 'Diterbitkan', detail: inv.number ?? undefined })
  for (const p of inv.payments ?? []) {
    events.push({ at: p.created_at, label: `Pembayaran ${formatRupiah(p.amount)}`, detail: [formatDate(p.paid_on), p.account_name].filter(Boolean).join(' · ') })
  }
  if (inv.paid_at) events.push({ at: inv.paid_at, label: 'Lunas' })
  if (inv.voided_at) events.push({ at: inv.voided_at, label: 'Dibatalkan (void)' })
  return events.sort((a, b) => a.at.localeCompare(b.at))
})

async function onDeletePayment(id: string, amount: number) {
  const ok = await ask({
    header: 'Hapus pembayaran?',
    message: `Pembayaran ${formatRupiah(amount)} dan transaksi pemasukannya akan dihapus. Status invoice dihitung ulang.`,
    acceptLabel: 'Hapus',
    danger: true,
  })
  if (!ok) return
  await deletePayMut.mutateAsync({ id: props.invoice.id, paymentId: id })
  emit('deletePayment', id)
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <Card v-if="invoice.status !== 'draft'">
      <template #title><h2 class="text-h2">Pembayaran</h2></template>
      <template #content>
        <div class="flex flex-col gap-3">
          <div class="flex items-baseline justify-between gap-2">
            <span class="num text-h1">{{ formatRupiah(invoice.amount_paid) }}</span>
            <span class="text-label text-secondary">dari {{ formatRupiah(invoice.total) }}</span>
          </div>
          <ProgressBar :value="pct" :show-value="false" class="h-2" :aria-label="`Dibayar ${pct}%`" />
          <p class="text-label text-secondary">
            Sisa <span class="num font-semibold text-ink">{{ formatRupiah(invoice.amount_due) }}</span>
          </p>

          <ul v-if="payments.length" class="flex flex-col divide-y divide-border border-t border-border">
            <li v-for="p in payments" :key="p.id" class="flex items-center justify-between gap-2 py-2">
              <div class="flex min-w-0 flex-col">
                <span class="num font-semibold">{{ formatRupiah(p.amount) }}</span>
                <span class="truncate text-caption text-tertiary">
                  {{ formatDate(p.paid_on) }}<template v-if="p.account_name"> · {{ p.account_name }}</template><template v-if="p.note"> · {{ p.note }}</template>
                </span>
              </div>
              <Button
                v-if="canWrite && invoice.status !== 'void'"
                text
                rounded
                size="small"
                severity="secondary"
                :aria-label="`Hapus pembayaran ${formatRupiah(p.amount)}`"
                @click="onDeletePayment(p.id, p.amount)"
              >
                <template #icon><PhTrash class="size-4" aria-hidden="true" /></template>
              </Button>
            </li>
          </ul>
          <p v-else class="text-label text-tertiary">Belum ada pembayaran.</p>
        </div>
      </template>
    </Card>

    <Card>
      <template #title><h2 class="text-h2">Aktivitas</h2></template>
      <template #content>
        <Timeline :value="timeline" :pt="{ eventOpposite: { class: 'hidden' } }">
          <template #content="{ item }">
            <div class="flex flex-col pb-3">
              <span class="text-label font-semibold">{{ item.label }}</span>
              <span class="text-caption text-tertiary">{{ formatDateTime(item.at) }}<template v-if="item.detail"> · {{ item.detail }}</template></span>
            </div>
          </template>
        </Timeline>
      </template>
    </Card>
  </div>
</template>
