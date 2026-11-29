<script setup lang="ts">
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'
import SelectButton from 'primevue/selectbutton'
import { computed, watch } from 'vue'

import BusinessSelect from '@/components/domain/business/BusinessSelect.vue'
import ContactSelect from '@/components/domain/contact/ContactSelect.vue'
import { useAccountsQuery, useSeparatedAccounts } from '@/composables/account/useAccountQueries'
import { useBusinessOptions } from '@/composables/business/useBusinessQueries'
import { useCategoriesQuery } from '@/composables/category/useCategoryQueries'
import { useProjectsQuery } from '@/composables/project/useProjectQueries'
import { TRANSFER_PURPOSE_OPTIONS, accountUsable, sameAccountHome } from '@/composables/transaction/transaction-form'
import { categoryIcon } from '@/lib/category-icons'
import { formatRupiah } from '@/lib/money'
import type { Account } from '@/types/account'
import type { Scope } from '@/types/common'
import type { TransactionKind, TransferPurpose } from '@/types/transaction'

export interface TransactionFieldsModel {
  kind: TransactionKind
  amount: number | null
  transferFee: number | null
  accountId: string | null
  toAccountId: string | null
  categoryId: string | null
  occurredOn?: Date | null
  scope: Scope
  businessId: string | null
  projectId?: string | null
  description: string
  contactId?: string | null
  transferPurpose?: TransferPurpose
}

const form = defineModel<TransactionFieldsModel>({ required: true })

const props = withDefaults(
  defineProps<{
    idPrefix: string
    errors?: Record<string, string | undefined>
    showKind?: boolean
    showDate?: boolean
    showProject?: boolean
    /** Pilihan kontak klien/vendor untuk transaksi bisnis. */
    showContact?: boolean
    /** Pilihan tujuan transfer (biasa / suntik modal / prive). */
    showPurpose?: boolean
    showErrors?: boolean
    autofocusAmount?: boolean
  }>(),
  {
    errors: () => ({}),
    showKind: true,
    showDate: true,
    showProject: true,
    showContact: false,
    showPurpose: false,
    showErrors: false,
    autofocusAmount: false,
  },
)

const err = (field: string) => (props.showErrors ? props.errors[field] : undefined)
const isTransfer = computed(() => form.value.kind === 'transfer')

const kindOptions = [
  { label: 'Pengeluaran', value: 'expense' },
  { label: 'Pemasukan', value: 'income' },
  { label: 'Transfer', value: 'transfer' },
]
const scopeOptions = [
  { label: 'Personal', value: 'personal' },
  { label: 'Bisnis', value: 'business' },
]

// Semua akun diambil tanpa saringan workspace; pada mode terpisah disaring di sini sesuai tipe & bisnis form.
const accountsQuery = useAccountsQuery(false, { allWorkspaces: true })
const separated = useSeparatedAccounts()
const { businesses } = useBusinessOptions()
const categoriesQuery = useCategoriesQuery({ archived: false })

function usageHint(a: Account): string | undefined {
  if (!separated.value) return undefined
  if (a.usage_scope === 'personal') return 'Pribadi'
  if (a.usage_scope === 'business') {
    return a.business_id ? (businesses.value.find((b) => b.id === a.business_id)?.name ?? 'Bisnis') : 'Semua bisnis'
  }
  return undefined
}

const allAccounts = computed(() => accountsQuery.data.value ?? [])
const accountOptions = computed(() =>
  allAccounts.value
    .filter(
      (a) =>
        !separated.value ||
        isTransfer.value ||
        a.id === form.value.accountId ||
        accountUsable(a, form.value.scope, form.value.businessId),
    )
    .map((a) => ({ label: a.name, value: a.id, hint: usageHint(a) })),
)
const toAccountOptions = computed(() =>
  allAccounts.value
    .filter((a) => a.id !== form.value.accountId)
    .map((a) => ({ label: a.name, value: a.id, hint: usageHint(a) })),
)

// Saat user mengganti tipe/bisnis, akun yang tidak cocok diganti akun pertama yang cocok.
// Form yang baru diisi ulang (mis. membuka transaksi lain) dibiarkan apa adanya.
watch(
  () => [form.value, form.value.scope, form.value.businessId, form.value.kind] as const,
  ([obj], [prevObj]) => {
    if (obj !== prevObj || !separated.value || isTransfer.value || !form.value.accountId) return
    const acc = allAccounts.value.find((a) => a.id === form.value.accountId)
    if (!acc || accountUsable(acc, form.value.scope, form.value.businessId)) return
    form.value.accountId =
      allAccounts.value.find((a) => accountUsable(a, form.value.scope, form.value.businessId))?.id ?? null
  },
)

const purposeOptions = TRANSFER_PURPOSE_OPTIONS
/** Transfer antar workspace tanpa tanda suntik modal/prive akan ditolak server. */
const crossWorkspace = computed(() => {
  if (!separated.value || !isTransfer.value) return false
  const from = allAccounts.value.find((a) => a.id === form.value.accountId)
  const to = allAccounts.value.find((a) => a.id === form.value.toAccountId)
  return !!from && !!to && !sameAccountHome(from, to)
})

const contactKind = computed(() => (form.value.kind === 'income' ? 'client' : 'vendor'))
const showContactField = computed(() => props.showContact && !isTransfer.value && form.value.scope === 'business')
watch(
  () => [form.value, form.value.kind, form.value.scope] as const,
  ([obj, kind, scope], [prevObj, prevKind]) => {
    if (obj !== prevObj || !form.value.contactId) return
    if (scope !== 'business' || kind === 'transfer' || kind !== prevKind) form.value.contactId = null
  },
)

const allCategories = computed(() => {
  const raw = categoriesQuery.data.value ?? []
  const byId = new Map(raw.map((c) => [c.id, c]))
  return raw.map((c) => {
    const parent = c.parent_id ? byId.get(c.parent_id) : undefined
    return {
      value: c.id,
      label: parent ? `${parent.name} › ${c.name}` : c.name,
      kind: c.kind,
      scope: c.scope,
      color: c.color,
      icon: c.icon,
    }
  })
})

const categoryOptions = computed(() => {
  if (isTransfer.value) return []
  return allCategories.value.filter((c) => c.kind === form.value.kind && (c.scope === 'both' || c.scope === form.value.scope))
})

const frequentOptions = computed(() =>
  categoryOptions.value.slice(0, 6).map((o) => ({ ...o, label: o.label.split(' › ').pop()! })),
)
const selectedCategory = computed(() => categoryOptions.value.find((o) => o.value === form.value.categoryId) ?? null)

watch([() => form.value.kind, () => form.value.scope], () => {
  if (form.value.categoryId && !categoryOptions.value.some((o) => o.value === form.value.categoryId)) form.value.categoryId = null
})

const projectsQuery = useProjectsQuery({ status: 'active' })
const projectOptions = computed(() =>
  (projectsQuery.data.value ?? []).map((p) => ({ label: p.name, value: p.id })),
)

const id = (name: string) => `${props.idPrefix}-${name}`
</script>

<template>
  <div class="flex flex-col gap-4">
    <SelectButton
      v-if="showKind"
      v-model="form.kind"
      :options="kindOptions"
      option-label="label"
      option-value="value"
      :allow-empty="false"
      aria-label="Jenis transaksi"
      class="w-full"
      :pt="{ pcToggleButton: { root: { class: 'flex-1' } } }"
    />

    <div class="flex flex-col gap-1.5">
      <label :for="id('amount')" class="text-label text-secondary">Nominal</label>
      <InputNumber
        v-model="form.amount"
        :input-id="id('amount')"
        locale="id-ID"
        prefix="Rp "
        :max-fraction-digits="0"
        :min="0"
        :autofocus="autofocusAmount"
        input-class="num text-stat"
        fluid
        :invalid="!!err('amount')"
        :aria-describedby="id('amount-err')"
      />
      <Message v-if="err('amount')" :id="id('amount-err')" severity="error" size="small" variant="simple">{{ err('amount') }}</Message>
    </div>

    <div v-if="!isTransfer" class="flex flex-col gap-2">
      <span :id="id('category-label')" class="text-label text-secondary">Kategori</span>
      <div v-if="frequentOptions.length" role="group" :aria-labelledby="id('category-label')" class="flex flex-wrap gap-2">
        <Button
          v-for="option in frequentOptions"
          :key="option.value"
          type="button"
          size="small"
          :severity="form.categoryId === option.value ? 'primary' : 'secondary'"
          :outlined="form.categoryId !== option.value"
          :aria-pressed="form.categoryId === option.value"
          @click="form.categoryId = form.categoryId === option.value ? null : option.value"
        >
          <span class="flex items-center gap-1.5">
            <component :is="categoryIcon(option.icon)" class="size-3.5 shrink-0" :style="{ color: option.color }" aria-hidden="true" />
            <span>{{ option.label }}</span>
          </span>
        </Button>
      </div>
      <Select
        v-model="form.categoryId"
        :input-id="id('category')"
        :options="categoryOptions"
        option-label="label"
        option-value="value"
        filter
        filter-placeholder="Cari kategori"
        placeholder="Pilih atau cari kategori…"
        show-clear
        empty-message="Belum ada kategori untuk jenis & tipe ini"
        fluid
        :invalid="!!err('categoryId')"
        :aria-labelledby="id('category-label')"
      >
        <template #value="{ placeholder }">
          <span v-if="selectedCategory" class="flex items-center gap-2">
            <component :is="categoryIcon(selectedCategory.icon)" class="size-4 shrink-0" :style="{ color: selectedCategory.color }" aria-hidden="true" />
            <span class="truncate">{{ selectedCategory.label }}</span>
          </span>
          <span v-else class="text-tertiary">{{ placeholder }}</span>
        </template>
        <template #option="{ option }">
          <span class="flex items-center gap-2">
            <component :is="categoryIcon(option.icon)" class="size-4 shrink-0" :style="{ color: option.color }" aria-hidden="true" />
            <span>{{ option.label }}</span>
          </span>
        </template>
      </Select>
      <Message v-if="err('categoryId')" severity="error" size="small" variant="simple">{{ err('categoryId') }}</Message>
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <div class="flex min-w-0 flex-col gap-1.5">
        <label :for="id('account')" class="text-label text-secondary">{{ isTransfer ? 'Dari akun' : 'Akun' }}</label>
        <Select v-model="form.accountId" :input-id="id('account')" :options="accountOptions" option-label="label" option-value="value" placeholder="Pilih akun" empty-message="Belum ada akun untuk workspace ini" fluid :invalid="!!err('accountId')">
          <template #option="{ option }">
            <span class="flex min-w-0 items-center justify-between gap-2">
              <span class="truncate">{{ option.label }}</span>
              <span v-if="option.hint" class="shrink-0 text-caption text-tertiary">{{ option.hint }}</span>
            </span>
          </template>
        </Select>
        <Message v-if="err('accountId')" severity="error" size="small" variant="simple">{{ err('accountId') }}</Message>
      </div>
      <div v-if="isTransfer" class="flex min-w-0 flex-col gap-1.5">
        <label :for="id('to-account')" class="text-label text-secondary">Ke akun</label>
        <Select v-model="form.toAccountId" :input-id="id('to-account')" :options="toAccountOptions" option-label="label" option-value="value" placeholder="Pilih akun tujuan" fluid :invalid="!!err('toAccountId')">
          <template #option="{ option }">
            <span class="flex min-w-0 items-center justify-between gap-2">
              <span class="truncate">{{ option.label }}</span>
              <span v-if="option.hint" class="shrink-0 text-caption text-tertiary">{{ option.hint }}</span>
            </span>
          </template>
        </Select>
        <Message v-if="err('toAccountId')" severity="error" size="small" variant="simple">{{ err('toAccountId') }}</Message>
      </div>
      <div v-if="isTransfer && showPurpose" class="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
        <label :for="id('purpose')" class="text-label text-secondary">Tujuan transfer</label>
        <Select
          :model-value="form.transferPurpose ?? 'normal'"
          :input-id="id('purpose')"
          :options="purposeOptions"
          option-label="label"
          option-value="value"
          fluid
          :invalid="!!err('transferPurpose')"
          @update:model-value="form.transferPurpose = $event"
        >
          <template #option="{ option }">
            <span class="flex min-w-0 flex-col">
              <span>{{ option.label }}</span>
              <span class="text-caption text-tertiary">{{ option.hint }}</span>
            </span>
          </template>
        </Select>
        <small v-if="crossWorkspace && (form.transferPurpose ?? 'normal') === 'normal'" class="text-caption text-warning">
          Akun asal dan tujuan beda workspace. Pilih suntik modal atau tarik prive.
        </small>
        <Message v-if="err('transferPurpose')" severity="error" size="small" variant="simple">{{ err('transferPurpose') }}</Message>
      </div>
      <div v-if="isTransfer" class="flex min-w-0 flex-col gap-1.5 sm:col-span-2">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <label :for="id('transfer-fee')" class="text-label text-secondary">Biaya admin (opsional)</label>
          <span v-if="form.amount && form.transferFee && form.transferFee > 0" class="num text-caption text-tertiary">
            Total keluar dari akun asal: {{ formatRupiah(Math.trunc(form.amount) + Math.trunc(form.transferFee)) }}
          </span>
        </div>
        <InputNumber
          v-model="form.transferFee"
          :input-id="id('transfer-fee')"
          locale="id-ID"
          prefix="Rp "
          placeholder="Rp 0 (gratis)"
          :max-fraction-digits="0"
          :min="0"
          input-class="num"
          fluid
          :invalid="!!err('transferFee')"
        />
        <Message v-if="err('transferFee')" severity="error" size="small" variant="simple">{{ err('transferFee') }}</Message>
      </div>
      <div v-if="showDate" :class="['flex min-w-0 flex-col gap-1.5', isTransfer && 'sm:col-span-2']">
        <label :for="id('date')" class="text-label text-secondary">Tanggal</label>
        <DatePicker v-model="form.occurredOn" :input-id="id('date')" date-format="d M yy" show-icon icon-display="input" fluid :invalid="!!err('occurredOn')" />
        <Message v-if="err('occurredOn')" severity="error" size="small" variant="simple">{{ err('occurredOn') }}</Message>
      </div>
      <div v-if="!isTransfer" :class="['flex min-w-0 flex-col gap-1.5', (!showProject || !projectOptions.length) && 'sm:col-span-2']">
        <span :id="id('scope-label')" class="text-label text-secondary">Tipe</span>
        <SelectButton
          v-model="form.scope"
          :options="scopeOptions"
          option-label="label"
          option-value="value"
          :allow-empty="false"
          :aria-labelledby="id('scope-label')"
          class="w-full"
          :pt="{ pcToggleButton: { root: { class: 'flex-1' } } }"
        />
      </div>
      <div v-if="showProject && !isTransfer && projectOptions.length" class="flex min-w-0 flex-col gap-1.5">
        <label :for="id('project')" class="text-label text-secondary">Project (opsional)</label>
        <Select v-model="form.projectId" :input-id="id('project')" :options="projectOptions" option-label="label" option-value="value" placeholder="Tanpa project" show-clear fluid />
      </div>
    </div>

    <div v-if="!isTransfer && form.scope === 'business'" class="flex flex-col gap-1.5">
      <label :for="id('business')" class="text-label text-secondary">Bisnis</label>
      <BusinessSelect v-model="form.businessId" :input-id="id('business')" :invalid="!!err('businessId')" />
      <Message v-if="err('businessId')" severity="error" size="small" variant="simple">{{ err('businessId') }}</Message>
    </div>

    <div v-if="showContactField" class="flex flex-col gap-1.5">
      <label :for="id('contact')" class="text-label text-secondary">{{ form.kind === 'income' ? 'Klien' : 'Vendor' }} (opsional)</label>
      <ContactSelect
        :model-value="form.contactId ?? null"
        :input-id="id('contact')"
        :kind="contactKind"
        :placeholder="form.kind === 'income' ? 'Tanpa klien' : 'Tanpa vendor'"
        :invalid="!!err('contactId')"
        @update:model-value="form.contactId = $event"
      />
      <Message v-if="err('contactId')" severity="error" size="small" variant="simple">{{ err('contactId') }}</Message>
    </div>

    <div class="flex flex-col gap-1.5">
      <label :for="id('description')" class="text-label text-secondary">Deskripsi</label>
      <InputText :id="id('description')" v-model="form.description" placeholder="mis. Makan siang" fluid />
    </div>
  </div>
</template>
