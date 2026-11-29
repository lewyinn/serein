<script setup lang="ts">
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import Select from 'primevue/select'
import { computed, ref, watch } from 'vue'

import { useAccountsQuery } from '@/composables/account/useAccountQueries'
import { usePayBillMutation } from '@/composables/subscription/useSubscriptionMutations'
import { formatDate, toApiDate } from '@/lib/dates'
import type { SubscriptionBill } from '@/types/subscription'

const props = defineProps<{ bill: SubscriptionBill | null; accountId?: string | null }>()
const emit = defineEmits<{ close: [] }>()

const accountsQuery = useAccountsQuery(false)
const accountOptions = computed(() => (accountsQuery.data.value ?? []).map((a) => ({ label: a.name, value: a.id })))
const payMut = usePayBillMutation()

const paidOn = ref<Date | null>(new Date())
const account = ref<string | null>(null)
const amount = ref<number | null>(null)
const submitted = ref(false)

watch(
  () => props.bill,
  (b) => {
    if (!b) return
    paidOn.value = new Date()
    account.value = props.accountId ?? null
    amount.value = b.amount
    submitted.value = false
  },
  { immediate: true },
)

const expense = computed(() => props.bill?.direction === 'expense')
const amountError = computed(() => (amount.value && amount.value > 0 ? null : 'Nominal harus lebih dari 0'))

async function submit() {
  submitted.value = true
  const b = props.bill
  if (!b || amountError.value || !paidOn.value) return
  await payMut.mutateAsync({
    id: b.subscription_id,
    dueOn: b.due_on,
    body: { paid_on: toApiDate(paidOn.value), account_id: account.value ?? undefined, amount: Math.trunc(amount.value!) },
  })
  emit('close')
}
</script>

<template>
  <Dialog
    :visible="!!bill"
    modal
    dismissable-mask
    :header="expense ? 'Catat pembayaran platform' : 'Tandai lunas'"
    class="w-full max-w-md"
    @update:visible="!$event && emit('close')"
  >
    <form v-if="bill" class="flex flex-col gap-4 pt-1" novalidate @submit.prevent="submit">
      <p class="text-label text-secondary">
        {{ bill.client_name }} · {{ bill.name }}, periode {{ formatDate(bill.due_on) }}.
        {{ expense ? 'Pembayaran dicatat sebagai pengeluaran bisnis.' : 'Pembayaran dicatat sebagai pemasukan bisnis.' }}
      </p>
      <div class="flex flex-col gap-1.5">
        <label for="bp-amount" class="text-label text-secondary">{{ expense ? 'Nominal dibayar' : 'Nominal diterima' }}</label>
        <InputNumber v-model="amount" input-id="bp-amount" locale="id-ID" prefix="Rp " :max-fraction-digits="0" :min="0" input-class="num" fluid :invalid="submitted && !!amountError" />
        <Message v-if="submitted && amountError" severity="error" size="small" variant="simple">{{ amountError }}</Message>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <label for="bp-date" class="text-label text-secondary">Tanggal bayar</label>
          <DatePicker v-model="paidOn" input-id="bp-date" date-format="d M yy" show-icon icon-display="input" fluid />
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="bp-account" class="text-label text-secondary">{{ expense ? 'Dibayar dari akun' : 'Masuk ke akun' }}</label>
          <Select v-model="account" input-id="bp-account" :options="accountOptions" option-label="label" option-value="value" placeholder="Akun di langganan" show-clear fluid />
        </div>
      </div>
    </form>
    <template #footer>
      <Button label="Batal" severity="secondary" outlined @click="emit('close')" />
      <Button :label="expense ? 'Catat pengeluaran' : 'Catat pembayaran'" :loading="payMut.isPending.value" @click="submit" />
    </template>
  </Dialog>
</template>
