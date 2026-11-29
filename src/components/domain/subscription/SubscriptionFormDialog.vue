<script setup lang="ts">
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import DatePicker from 'primevue/datepicker'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import RadioButton from 'primevue/radiobutton'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import BusinessSelect from '@/components/domain/business/BusinessSelect.vue'
import ContactSelect from '@/components/domain/contact/ContactSelect.vue'
import RRuleBuilder from '@/components/domain/schedule/RRuleBuilder.vue'
import { useAccountsQuery } from '@/composables/account/useAccountQueries'
import { useContactOptions } from '@/composables/bizops/useBizOpsQueries'
import { useWorkspace } from '@/composables/business/useWorkspace'
import { useCategoriesQuery } from '@/composables/category/useCategoryQueries'
import { useProjectsQuery } from '@/composables/project/useProjectQueries'
import { billingModeOptions, defaultBillingMode, directionText } from '@/composables/subscription/subscriptionLabels'
import { useSaveSubscriptionMutation } from '@/composables/subscription/useSubscriptionMutations'
import { parseApiDate, toApiDate } from '@/lib/dates'
import { defaultRRuleState, fromRRule, needsLastDayFallback, type RRuleState, toRRule } from '@/lib/rrule'
import type { BillingMode, Subscription, SubscriptionDirection } from '@/types/subscription'

/**
 * `subscription` null = tutup, 'new' = buat baru, objek = ubah.
 * `direction` menentukan jenis langganan baru (mengikuti tab aktif); saat mengubah, jenis ikut data.
 */
const props = withDefaults(defineProps<{ subscription: Subscription | 'new' | null; direction?: SubscriptionDirection }>(), {
  direction: 'income',
})
const emit = defineEmits<{ close: []; saved: [sub: Subscription] }>()

const accountsQuery = useAccountsQuery(false)
const categoriesQuery = useCategoriesQuery({ archived: false })
const projectsQuery = useProjectsQuery({ status: 'active' })
const ws = useWorkspace()
const saveMut = useSaveSubscriptionMutation()

const editing = computed(() => (props.subscription && props.subscription !== 'new' ? props.subscription : null))
const dir = computed<SubscriptionDirection>(() => editing.value?.direction ?? props.direction)
const text = computed(() => directionText(dir.value))
const { contacts } = useContactOptions(() => text.value.contactKind)

const accountOptions = computed(() => (accountsQuery.data.value ?? []).map((a) => ({ label: a.name, value: a.id })))
const categoryOptions = computed(() =>
  (categoriesQuery.data.value ?? [])
    .filter((c) => c.kind === dir.value && c.scope !== 'personal')
    .map((c) => ({ label: c.name, value: c.id })),
)
const projectOptions = computed(() => (projectsQuery.data.value ?? []).map((p) => ({ label: p.name, value: p.id })))

interface FormState {
  clientName: string
  contactId: string | null
  name: string
  amount: number | null
  accountId: string | null
  categoryId: string | null
  projectId: string | null
  businessId: string | null
  billingMode: BillingMode
  startsOn: Date | null
  endsOn: Date | null
  lastDayFallback: boolean
  remindDays: number | null
  notes: string
}

function blank(): FormState {
  return {
    clientName: '', contactId: null, name: '', amount: null, accountId: accountOptions.value[0]?.value ?? null,
    categoryId: null, projectId: null, businessId: ws.defaultBusinessId.value, billingMode: defaultBillingMode(props.direction),
    startsOn: new Date(), endsOn: null, lastDayFallback: true, remindDays: 3, notes: '',
  }
}

const form = ref<FormState>(blank())
const rule = ref<RRuleState>(defaultRRuleState())
const submitted = ref(false)

const modeOptions = computed(() => billingModeOptions(dir.value, Math.trunc(form.value.remindDays ?? 0)))

watch(
  () => props.subscription,
  (s) => {
    submitted.value = false
    if (!s) return
    if (s === 'new') {
      form.value = blank()
      rule.value = { ...defaultRRuleState(), monthDay: new Date().getDate() }
      return
    }
    form.value = {
      clientName: s.client_name, contactId: s.contact_id ?? null, name: s.name, amount: s.amount, accountId: s.account_id,
      categoryId: s.category_id, projectId: s.project_id, businessId: s.business_id ?? null,
      billingMode: s.billing_mode || defaultBillingMode(s.direction),
      startsOn: parseApiDate(s.starts_on), endsOn: parseApiDate(s.ends_on), lastDayFallback: s.last_day_fallback,
      remindDays: s.remind_days_before, notes: s.notes,
    }
    rule.value = fromRRule(s.rrule) ?? defaultRRuleState()
  },
  { immediate: true },
)

// Langganan baru: tanggal tagihan bulanan mengikuti tanggal mulai.
watch(
  () => form.value.startsOn,
  (d) => {
    if (d && props.subscription === 'new' && rule.value.freq === 'monthly') rule.value = { ...rule.value, monthDay: d.getDate() }
  },
)

// Memilih kontak dari direktori mengisi nama klien/vendor, kecuali sudah diketik manual.
watch(
  () => form.value.contactId,
  (id, prevId) => {
    const pick = contacts.value.find((c) => c.id === id)
    if (!pick) return
    const prevName = contacts.value.find((c) => c.id === prevId)?.name
    const current = form.value.clientName.trim()
    if (!current || current === prevName) form.value.clientName = pick.name
  },
)

const rrule = computed(() => toRRule(rule.value))
const errors = computed(() => {
  const v = form.value
  return {
    clientName: v.clientName.trim() ? null : `Nama ${text.value.party.toLowerCase()} wajib diisi`,
    name: v.name.trim() ? null : 'Nama layanan wajib diisi',
    amount: v.amount && v.amount > 0 ? null : 'Nominal harus lebih dari 0',
    accountId: v.accountId ? null : `Pilih ${text.value.account.toLowerCase()}`,
    businessId: v.businessId ? null : 'Pilih workspace bisnis dulu',
    startsOn: v.startsOn ? null : 'Pilih tanggal tagihan pertama',
    endsOn: !v.endsOn || !v.startsOn || v.endsOn >= v.startsOn ? null : 'Harus setelah tanggal mulai',
    rule: rrule.value ? null : 'Pilih minimal satu hari untuk siklus mingguan',
  }
})
const show = (key: keyof typeof errors.value) => (submitted.value ? errors.value[key] : null)

async function submit() {
  submitted.value = true
  if (Object.values(errors.value).some(Boolean)) return
  const v = form.value
  const sub = await saveMut.mutateAsync({
    id: editing.value?.id,
    body: {
      client_name: v.clientName.trim(),
      name: v.name.trim(),
      amount: Math.trunc(v.amount!),
      account_id: v.accountId!,
      category_id: v.categoryId,
      project_id: v.projectId,
      business_id: v.businessId!,
      rrule: rrule.value!,
      starts_on: toApiDate(v.startsOn!),
      ends_on: v.endsOn ? toApiDate(v.endsOn) : null,
      last_day_fallback: v.lastDayFallback,
      remind_days_before: Math.trunc(v.remindDays ?? 0),
      active: editing.value?.active ?? true,
      notes: v.notes.trim(),
      direction: dir.value,
      billing_mode: v.billingMode,
      contact_id: v.contactId,
    },
  })
  emit('saved', sub)
  emit('close')
}

const header = computed(() => {
  const kind = dir.value === 'expense' ? 'langganan platform' : 'langganan klien'
  const base = editing.value ? `Ubah ${kind}` : `${kind.charAt(0).toUpperCase()}${kind.slice(1)} baru`
  return `${base}${ws.activeBusiness.value ? ` · ${ws.activeBusiness.value.name}` : ''}`
})
</script>

<template>
  <Dialog
    :visible="!!subscription"
    modal
    dismissable-mask
    :header="header"
    class="w-full max-w-2xl"
    @update:visible="!$event && emit('close')"
  >
    <form class="flex flex-col gap-5 pt-1" novalidate @submit.prevent="submit">
      <Message v-if="accountsQuery.isSuccess.value && !accountOptions.length" severity="warn" size="small">
        <span class="flex flex-wrap items-center gap-x-1">
          {{ dir === 'expense' ? 'Belum ada akun untuk membayar.' : 'Belum ada akun untuk menerima pembayaran.' }} Buat dulu di menu
          <RouterLink to="/dashboard/accounts" class="font-semibold underline underline-offset-2" @click="emit('close')">Akun</RouterLink>
        </span>
      </Message>
      <Message v-if="show('businessId')" severity="error" size="small">{{ show('businessId') }}</Message>
      <div v-if="ws.kind.value !== 'business'" class="flex flex-col gap-1.5">
        <label for="sub-biz" class="text-label text-secondary">Workspace Bisnis</label>
        <BusinessSelect v-model="form.businessId" input-id="sub-biz" :invalid="!!show('businessId')" />
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <label for="sub-contact" class="text-label text-secondary">{{ dir === 'expense' ? 'Vendor dari direktori (opsional)' : 'Klien dari direktori (opsional)' }}</label>
          <ContactSelect v-model="form.contactId" input-id="sub-contact" :kind="text.contactKind" placeholder="Tanpa kontak" />
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="sub-client" class="text-label text-secondary">{{ text.party }}</label>
          <InputText id="sub-client" v-model="form.clientName" maxlength="120" :placeholder="text.partyPlaceholder" fluid :invalid="!!show('clientName')" />
          <Message v-if="show('clientName')" severity="error" size="small" variant="simple">{{ show('clientName') }}</Message>
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="sub-name" class="text-label text-secondary">{{ text.service }}</label>
          <InputText id="sub-name" v-model="form.name" maxlength="120" :placeholder="text.servicePlaceholder" fluid :invalid="!!show('name')" />
          <Message v-if="show('name')" severity="error" size="small" variant="simple">{{ show('name') }}</Message>
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="sub-amount" class="text-label text-secondary">Nominal per periode</label>
          <InputNumber v-model="form.amount" input-id="sub-amount" locale="id-ID" prefix="Rp " :max-fraction-digits="0" :min="0" input-class="num" fluid :invalid="!!show('amount')" />
          <Message v-if="show('amount')" severity="error" size="small" variant="simple">{{ show('amount') }}</Message>
        </div>
        <div class="flex flex-col gap-1.5 sm:col-span-2">
          <label for="sub-account" class="text-label text-secondary">{{ text.account }}</label>
          <Select v-model="form.accountId" input-id="sub-account" :options="accountOptions" option-label="label" option-value="value" placeholder="Pilih akun" fluid :invalid="!!show('accountId')" />
          <Message v-if="show('accountId')" severity="error" size="small" variant="simple">{{ show('accountId') }}</Message>
        </div>
      </div>

      <section class="flex flex-col gap-3 rounded-card border border-border p-4">
        <h3 id="sub-mode-title" class="text-label font-semibold text-ink">Mode tagihan</h3>
        <div role="radiogroup" aria-labelledby="sub-mode-title" class="flex flex-col gap-3">
          <div v-for="opt in modeOptions" :key="opt.value" class="flex items-start gap-2.5">
            <RadioButton v-model="form.billingMode" :input-id="`sub-mode-${opt.value}`" name="billing-mode" :value="opt.value" />
            <label :for="`sub-mode-${opt.value}`" class="flex min-w-0 flex-col gap-0.5">
              <span class="text-label text-ink">{{ opt.label }}</span>
              <span class="text-caption text-tertiary">{{ opt.hint }}</span>
            </label>
          </div>
        </div>
      </section>

      <section class="flex flex-col gap-3 rounded-card border border-border p-4">
        <h3 class="text-label font-semibold text-ink">Siklus tagihan</h3>
        <RRuleBuilder v-model="rule" />
        <Message v-if="show('rule')" severity="error" size="small" variant="simple">{{ show('rule') }}</Message>
        <div v-if="needsLastDayFallback(rule)" class="flex items-center gap-2">
          <Checkbox v-model="form.lastDayFallback" input-id="sub-fallback" binary />
          <label for="sub-fallback" class="text-label">Pakai hari terakhir bila bulan tidak punya tanggal ini</label>
        </div>
        <div class="grid gap-4 sm:grid-cols-3">
          <div class="flex flex-col gap-1.5">
            <label for="sub-start" class="text-label text-secondary">Tagihan pertama</label>
            <DatePicker v-model="form.startsOn" input-id="sub-start" date-format="d M yy" show-icon icon-display="input" fluid :invalid="!!show('startsOn')" />
            <Message v-if="show('startsOn')" severity="error" size="small" variant="simple">{{ show('startsOn') }}</Message>
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="sub-end" class="text-label text-secondary">Berakhir (opsional)</label>
            <DatePicker v-model="form.endsOn" input-id="sub-end" date-format="d M yy" :min-date="form.startsOn ?? undefined" show-icon icon-display="input" show-clear placeholder="Tanpa akhir" fluid :invalid="!!show('endsOn')" />
            <Message v-if="show('endsOn')" severity="error" size="small" variant="simple">{{ show('endsOn') }}</Message>
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="sub-remind" class="text-label text-secondary">{{ form.billingMode === 'auto_invoice' ? 'Buat invoice sebelum' : 'Ingatkan sebelum' }}</label>
            <InputNumber v-model="form.remindDays" input-id="sub-remind" :min="0" :max="60" suffix=" hari" fluid />
          </div>
        </div>
        <p class="text-caption text-tertiary">Isi "Tagihan pertama" dengan periode pertama yang belum dibayar; periode sebelumnya tidak dihitung.</p>
      </section>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <label for="sub-category" class="text-label text-secondary">Kategori {{ text.ledger }} (opsional)</label>
          <Select v-model="form.categoryId" input-id="sub-category" :options="categoryOptions" option-label="label" option-value="value" placeholder="Tanpa kategori" show-clear filter fluid />
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="sub-project" class="text-label text-secondary">Project (opsional)</label>
          <Select v-model="form.projectId" input-id="sub-project" :options="projectOptions" option-label="label" option-value="value" placeholder="Tanpa project" show-clear filter fluid />
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="sub-notes" class="text-label text-secondary">Catatan (opsional)</label>
        <Textarea
          id="sub-notes"
          v-model="form.notes"
          rows="2"
          maxlength="2000"
          auto-resize
          :placeholder="dir === 'expense' ? 'mis. Dipakai untuk hosting semua situs klien' : 'mis. Termasuk hosting & 2x revisi per bulan'"
          fluid
        />
      </div>
    </form>
    <template #footer>
      <Button label="Batal" severity="secondary" outlined @click="emit('close')" />
      <Button :label="editing ? 'Simpan perubahan' : 'Buat langganan'" :loading="saveMut.isPending.value" @click="submit" />
    </template>
  </Dialog>
</template>
