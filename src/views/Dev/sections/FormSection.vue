<script setup lang="ts">
import { PhMagnifyingGlass } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import DatePicker from 'primevue/datepicker'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputNumber from 'primevue/inputnumber'
import InputOtp from 'primevue/inputotp'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Panel from 'primevue/panel'
import Password from 'primevue/password'
import RadioButton from 'primevue/radiobutton'
import Select from 'primevue/select'
import SelectButton from 'primevue/selectbutton'
import ToggleSwitch from 'primevue/toggleswitch'
import { computed, ref } from 'vue'

import { useAppToast } from '@/composables/common/useAppToast'
import { toApiDate } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'

const form = ref({ email: '', amount: null as number | null, rate: 11 as number | null, date: new Date() })
const submitted = ref(false)
const errors = computed(() => ({
  email: !form.value.email.trim() ? 'Email wajib diisi' : /^\S+@\S+\.\S+$/.test(form.value.email) ? undefined : 'Format email tidak valid',
  amount: form.value.amount !== null && form.value.amount > 0 ? undefined : 'Nominal harus lebih dari 0',
  rate: form.value.rate !== null && form.value.rate >= 0 && form.value.rate <= 100 ? undefined : 'Persen 0–100',
}))

const toast = useAppToast()
const payload = ref<string>('')
function onSubmit() {
  submitted.value = true
  if (errors.value.email || errors.value.amount || errors.value.rate) return
  const values = form.value
  payload.value = JSON.stringify(
    { email: values.email, amount: values.amount, rate: String(values.rate), occurred_on: toApiDate(values.date) },
    null,
    2,
  )
  toast.success('Contoh tersimpan', formatRupiah(values.amount))
}

const kind = ref('expense')
const kindOptions = [
  { label: 'Pengeluaran', value: 'expense' },
  { label: 'Pemasukan', value: 'income' },
  { label: 'Transfer', value: 'transfer' },
]
const account = ref<string | null>(null)
const accounts = [
  { label: 'BCA', value: 'bca' },
  { label: 'Cash', value: 'cash' },
  { label: 'GoPay', value: 'gopay' },
]
const active = ref(true)
const agree = ref(false)
const mode = ref('auto')
const password = ref('')
const otp = ref('')
const search = ref('')
</script>

<template>
  <Panel header="Form: input, pilihan, tanggal, validasi" toggleable>
    <div class="grid gap-6 lg:grid-cols-2">
      <form class="flex min-w-0 flex-col gap-4" novalidate @submit.prevent="onSubmit">
        <div class="flex flex-col gap-1">
          <label for="ui-email" class="text-label text-secondary">Email</label>
          <InputText id="ui-email" v-model="form.email" :invalid="submitted && !!errors.email" aria-describedby="ui-email-err" />
          <Message v-if="submitted && errors.email" id="ui-email-err" severity="error" size="small" variant="simple">
            {{ errors.email }}
          </Message>
        </div>

        <div class="flex flex-col gap-1">
          <label for="ui-amount" class="text-label text-secondary">Nominal (InputNumber id-ID, tanpa desimal)</label>
          <InputNumber
            v-model="form.amount"
            input-id="ui-amount"
            locale="id-ID"
            prefix="Rp "
            :use-grouping="true"
            :max-fraction-digits="0"
            fluid
            :invalid="submitted && !!errors.amount"
            input-class="num text-stat"
            aria-describedby="ui-amount-err"
          />
          <Message v-if="submitted && errors.amount" id="ui-amount-err" severity="error" size="small" variant="simple">
            {{ errors.amount }}
          </Message>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="flex flex-col gap-1">
            <label for="ui-rate" class="text-label text-secondary">Persen pajak (maks 2 desimal)</label>
            <InputNumber
              v-model="form.rate"
              input-id="ui-rate"
              locale="id-ID"
              suffix="%"
              :min-fraction-digits="0"
              :max-fraction-digits="2"
              fluid
              :invalid="submitted && !!errors.rate"
            />
            <Message v-if="submitted && errors.rate" severity="error" size="small" variant="simple">{{ errors.rate }}</Message>
          </div>
          <div class="flex flex-col gap-1">
            <label for="ui-date" class="text-label text-secondary">Tanggal (DatePicker, locale id)</label>
            <DatePicker v-model="form.date" input-id="ui-date" date-format="dd M yy" show-icon icon-display="input" fluid />
          </div>
        </div>

        <Button type="submit" label="Simpan contoh" class="self-start" />
        <pre v-if="payload" class="rounded-control bg-surface-muted p-3 font-mono text-caption">{{ payload }}</pre>
      </form>

      <div class="flex min-w-0 flex-col gap-4">
        <IconField>
          <InputIcon><PhMagnifyingGlass class="size-4" /></InputIcon>
          <InputText v-model="search" placeholder="Cari transaksi, invoice…" aria-label="Cari" class="w-full" />
        </IconField>

        <SelectButton v-model="kind" :options="kindOptions" option-label="label" option-value="value" :allow-empty="false" />

        <Select v-model="account" :options="accounts" option-label="label" option-value="value" placeholder="Pilih akun" />

        <div class="flex flex-wrap items-center gap-6">
          <label class="flex items-center gap-2">
            <ToggleSwitch v-model="active" input-id="ui-active" />
            <span>Aktif</span>
          </label>
          <label class="flex items-center gap-2">
            <Checkbox v-model="agree" binary input-id="ui-agree" />
            <span>Fallback hari terakhir</span>
          </label>
          <label class="flex items-center gap-2">
            <RadioButton v-model="mode" value="auto" input-id="ui-auto" />
            <span>Otomatis</span>
          </label>
          <label class="flex items-center gap-2">
            <RadioButton v-model="mode" value="confirm" input-id="ui-confirm" />
            <span>Konfirmasi dulu</span>
          </label>
        </div>

        <div class="flex flex-col gap-1">
          <label for="ui-pass" class="text-label text-secondary">Password (meter bawaan)</label>
          <Password v-model="password" input-id="ui-pass" toggle-mask fluid />
        </div>

        <div class="flex flex-col gap-1">
          <span class="text-label text-secondary">Kode 2FA (InputOtp)</span>
          <InputOtp v-model="otp" :length="6" integer-only />
        </div>
      </div>
    </div>
  </Panel>
</template>
