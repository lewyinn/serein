<script setup lang="ts">
import { useLocalStorage } from '@vueuse/core'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'
import { computed, ref, watch } from 'vue'

import { useAccountsQuery } from '@/composables/account/useAccountQueries'
import { useBusinessOptions } from '@/composables/business/useBusinessQueries'
import { useRecordPaymentMutation } from '@/composables/invoice/useInvoiceMutations'
import { toApiDate } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import type { Invoice, InvoicePayment } from '@/types/invoice'

const props = defineProps<{ visible: boolean; invoice: Invoice }>()
const emit = defineEmits<{ 'update:visible': [value: boolean]; paid: [payment: InvoicePayment] }>()

interface PaymentForm {
  paidOn: Date | null
  amount: number | null
  accountId: string | null
  note: string
}

const accountsQuery = useAccountsQuery(false)
const recordMut = useRecordPaymentMutation()
const accountOptions = computed(() =>
  (accountsQuery.data.value ?? []).map((a) => ({ label: a.name, value: a.id })),
)
const lastAccountId = useLocalStorage<string | null>('clario_last_payment_account', null)
const { businesses } = useBusinessOptions()

/** Urutan: akun default bisnis invoice → akun terakhir dipakai → akun pertama. */
function defaultAccountId(): string | null {
  const opts = accountOptions.value
  const bizAccount = businesses.value.find((b) => b.id === props.invoice.business_id)?.default_account_id
  if (bizAccount && opts.some((a) => a.value === bizAccount)) return bizAccount
  if (lastAccountId.value && opts.some((a) => a.value === lastAccountId.value)) {
    return lastAccountId.value
  }
  return opts[0]?.value ?? null
}

const form = ref<PaymentForm>({ paidOn: new Date(), amount: props.invoice.amount_due, accountId: defaultAccountId(), note: '' })
const submitted = ref(false)
const errors = computed(() => ({
  paidOn: form.value.paidOn ? undefined : 'Pilih tanggal bayar',
  amount:
    form.value.amount !== null && form.value.amount > 0 && form.value.amount <= props.invoice.amount_due
      ? undefined
      : `Nominal 1 – ${formatRupiah(props.invoice.amount_due)}`,
  accountId: form.value.accountId ? undefined : 'Pilih akun penerima',
}))
const show = (msg: string | undefined) => (submitted.value ? msg : undefined)
const formError = ref<string | null>(null)

watch(
  () => props.visible,
  (open) => {
    if (!open) return
    formError.value = null
    submitted.value = false
    form.value = { paidOn: new Date(), amount: props.invoice.amount_due, accountId: defaultAccountId(), note: '' }
  },
)

watch(accountOptions, () => {
  if (props.visible && !form.value.accountId) {
    form.value.accountId = defaultAccountId()
  }
})

async function submit() {
  submitted.value = true
  if (errors.value.paidOn || errors.value.amount || errors.value.accountId || recordMut.isPending.value) return
  const v = form.value
  formError.value = null
  const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : undefined
  try {
    const payment = await recordMut.mutateAsync({
      id: props.invoice.id,
      idempotencyKey,
      body: {
        paid_on: toApiDate(v.paidOn as Date),
        amount: Math.trunc(v.amount ?? 0),
        account_id: v.accountId as string,
        note: v.note.trim(),
      },
    })
    lastAccountId.value = v.accountId
    emit('paid', payment)
    emit('update:visible', false)
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Gagal mencatat pembayaran'
  }
}
</script>

<template>
  <Dialog :visible="visible" modal dismissable-mask header="Catat pembayaran" class="w-full max-w-md" @update:visible="emit('update:visible', $event)">
    <form class="flex flex-col gap-4" novalidate @submit.prevent="submit">
      <p class="text-label text-secondary">
        Sisa tagihan <span class="num font-semibold text-ink">{{ formatRupiah(invoice.amount_due) }}</span> dari {{ formatRupiah(invoice.total) }}.
        Pembayaran dicatat sebagai pemasukan di akun yang dipilih.
      </p>
      <Message v-if="formError" severity="error" size="small">{{ formError }}</Message>

      <div class="flex flex-col gap-1">
        <label for="pay-amount" class="text-label text-secondary">Nominal</label>
        <div class="flex gap-2">
          <InputNumber v-model="form.amount" input-id="pay-amount" locale="id-ID" prefix="Rp " :max-fraction-digits="0" :min="0" input-class="num" fluid autofocus :invalid="!!show(errors.amount)" />
          <Button label="Lunasi" severity="secondary" outlined @click="form.amount = invoice.amount_due" />
        </div>
        <Message v-if="show(errors.amount)" severity="error" size="small" variant="simple">{{ show(errors.amount) }}</Message>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex min-w-0 flex-col gap-1">
          <label for="pay-date" class="text-label text-secondary">Tanggal bayar</label>
          <DatePicker v-model="form.paidOn" input-id="pay-date" date-format="d M yy" :max-date="new Date()" fluid :invalid="!!show(errors.paidOn)" />
          <Message v-if="show(errors.paidOn)" severity="error" size="small" variant="simple">{{ show(errors.paidOn) }}</Message>
        </div>
        <div class="flex min-w-0 flex-col gap-1">
          <label for="pay-account" class="text-label text-secondary">Masuk ke akun</label>
          <Select v-model="form.accountId" input-id="pay-account" :options="accountOptions" option-label="label" option-value="value" placeholder="Pilih akun" fluid :invalid="!!show(errors.accountId)" />
          <Message v-if="show(errors.accountId)" severity="error" size="small" variant="simple">{{ show(errors.accountId) }}</Message>
        </div>
      </div>

      <div class="flex flex-col gap-1">
        <label for="pay-note" class="text-label text-secondary">Catatan (opsional)</label>
        <InputText id="pay-note" v-model="form.note" placeholder="mis. Transfer DP 50%" fluid />
      </div>

      <div class="flex justify-end gap-2 border-t border-border pt-4">
        <Button label="Batal" severity="secondary" outlined :disabled="recordMut.isPending.value" @click="emit('update:visible', false)" />
        <Button type="submit" label="Catat pembayaran" :loading="recordMut.isPending.value" />
      </div>
    </form>
  </Dialog>
</template>
