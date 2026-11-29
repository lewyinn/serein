<script setup lang="ts">
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import SelectButton from 'primevue/selectbutton'
import { computed, shallowRef, watch } from 'vue'

import { useReconcileAccountMutation } from '@/composables/account/useAccountMutations'
import { toApiDate } from '@/lib/dates'
import { formatRupiah, formatSigned } from '@/lib/money'
import type { Account } from '@/types/account'
import type { Scope } from '@/types/common'

const { visible, account } = defineProps<{
  visible: boolean
  account: Account | null
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  reconciled: [account: Account]
}>()

const reconcileMut = useReconcileAccountMutation()

const actualBalance = shallowRef<number | null>(null)
const occurredOn = shallowRef<Date>(new Date())
const scope = shallowRef<Scope>('personal')
const notes = shallowRef('')
const submitted = shallowRef(false)
const formError = shallowRef<string | null>(null)
const idempotencyKey = shallowRef<string>('')

const scopeOptions = [
  { label: 'Personal', value: 'personal' as const },
  { label: 'Bisnis', value: 'business' as const },
]

watch(
  () => [visible, account?.id] as const,
  ([open]) => {
    if (!open || !account) return
    actualBalance.value = account.current_balance
    occurredOn.value = new Date()
    scope.value = 'personal'
    notes.value = ''
    submitted.value = false
    formError.value = null
    idempotencyKey.value = crypto.randomUUID()
  },
  { immediate: true },
)

const currentBalance = computed(() => account?.current_balance ?? 0)
const diff = computed(() => {
  if (actualBalance.value === null || actualBalance.value === undefined) return 0
  return Math.trunc(actualBalance.value) - currentBalance.value
})
const balanceError = computed(() =>
  submitted.value && (actualBalance.value === null || actualBalance.value === undefined)
    ? 'Masukkan saldo sebenarnya saat ini'
    : undefined,
)

const diffLabel = computed(() => {
  if (diff.value === 0) return 'Saldo sudah sesuai — tidak ada transaksi baru'
  if (diff.value > 0) return `Dicatat sebagai pemasukan ${formatRupiah(diff.value)}`
  return `Dicatat sebagai pengeluaran ${formatRupiah(Math.abs(diff.value))}`
})

async function submit() {
  submitted.value = true
  if (!account || balanceError.value) return
  formError.value = null
  try {
    const res = await reconcileMut.mutateAsync({
      id: account.id,
      idempotencyKey: idempotencyKey.value,
      body: {
        actual_balance: Math.trunc(actualBalance.value!),
        occurred_on: toApiDate(occurredOn.value),
        scope: scope.value,
        notes: notes.value.trim() || undefined,
      },
    })
    emit('reconciled', res.account)
    emit('update:visible', false)
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Gagal menyesuaikan saldo akun'
  }
}
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    dismissable-mask
    :header="account ? `Sesuaikan saldo — ${account.name}` : 'Sesuaikan saldo'"
    class="w-full max-w-md"
    @update:visible="emit('update:visible', $event)"
  >
    <form class="flex flex-col gap-5 pt-1" novalidate @submit.prevent="submit">
      <Message v-if="formError" severity="error" size="small">{{ formError }}</Message>

      <div class="flex items-center justify-between rounded-control border border-border bg-surface-muted px-3.5 py-2.5">
        <span class="text-label text-secondary">Saldo tercatat di Serein</span>
        <span class="num font-semibold text-ink">{{ formatRupiah(currentBalance) }}</span>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="rec-actual" class="text-label text-secondary">Saldo sebenarnya saat ini</label>
        <InputNumber
          v-model="actualBalance"
          input-id="rec-actual"
          locale="id-ID"
          prefix="Rp "
          :max-fraction-digits="0"
          input-class="num"
          autofocus
          fluid
          :invalid="!!balanceError"
        />
        <small v-if="account?.type === 'credit_card'" class="text-caption text-tertiary">
          Tulis negatif untuk tagihan, mis. −1.500.000.
        </small>
        <Message v-if="balanceError" severity="error" size="small" variant="simple">{{ balanceError }}</Message>
      </div>

      <div class="flex flex-col gap-1 rounded-control border border-border bg-surface-sunken px-3.5 py-3">
        <div class="flex items-center justify-between gap-2">
          <span class="text-caption text-tertiary">Selisih penyesuaian</span>
          <span
            :class="[
              'num font-semibold',
              diff > 0 ? 'text-income' : diff < 0 ? 'text-expense' : 'text-secondary',
            ]"
          >
            {{ diff === 0 ? 'Rp 0' : formatSigned(Math.abs(diff), diff > 0 ? 'income' : 'expense') }}
          </span>
        </div>
        <p class="text-caption text-secondary">{{ diffLabel }}</p>
      </div>

      <div v-if="diff !== 0" class="grid gap-4 sm:grid-cols-2">
        <div class="flex min-w-0 flex-col gap-1.5">
          <label for="rec-date" class="text-label text-secondary">Tanggal</label>
          <DatePicker v-model="occurredOn" input-id="rec-date" date-format="d M yy" fluid />
        </div>
        <div class="flex min-w-0 flex-col gap-1.5">
          <span id="rec-scope" class="text-label text-secondary">Cakupan</span>
          <SelectButton
            v-model="scope"
            :options="scopeOptions"
            option-label="label"
            option-value="value"
            :allow-empty="false"
            aria-labelledby="rec-scope"
            class="w-full"
            :pt="{ pcToggleButton: { root: { class: 'flex-1' } } }"
          />
        </div>
      </div>

      <div v-if="diff !== 0" class="flex flex-col gap-1.5">
        <label for="rec-notes" class="text-label text-secondary">Catatan (opsional)</label>
        <InputText id="rec-notes" v-model="notes" placeholder="mis. Selisih uang parkir & jajan kecil" fluid />
      </div>

      <div class="mt-1 flex justify-end gap-2.5 border-t border-border pt-4">
        <Button label="Batal" severity="secondary" outlined :disabled="reconcileMut.isPending.value" @click="emit('update:visible', false)" />
        <Button
          type="submit"
          :label="diff === 0 ? 'Tutup' : 'Simpan penyesuaian'"
          :loading="reconcileMut.isPending.value"
        />
      </div>
    </form>
  </Dialog>
</template>
