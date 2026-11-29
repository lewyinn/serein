<script setup lang="ts">
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Select from 'primevue/select'
import SelectButton from 'primevue/selectbutton'
import { computed, reactive, watch } from 'vue'

import ContactSelect from '@/components/domain/contact/ContactSelect.vue'
import { useAccountsQuery } from '@/composables/account/useAccountQueries'
import { useCategoriesQuery } from '@/composables/category/useCategoryQueries'
import { useProjectsQuery } from '@/composables/project/useProjectQueries'
import { parseApiDate, toApiDate } from '@/lib/dates'
import { useWorkspaceStore } from '@/stores/workspace'
import type { Scope } from '@/types/common'
import type { TransactionFilters, TransactionKind, TransactionStatus } from '@/types/transaction'

const props = withDefaults(defineProps<{ filters: TransactionFilters; lockAccount?: boolean; businessFilters?: boolean }>(), {
  lockAccount: false,
  businessFilters: false,
})
const emit = defineEmits<{ apply: [filters: TransactionFilters]; cancel: [] }>()
// Di workspace Pribadi/bisnis, tipe sudah ditentukan oleh workspace.
const workspace = useWorkspaceStore()

const draft = reactive({
  kind: null as TransactionKind | null,
  scope: null as Scope | null,
  status: null as TransactionStatus | null,
  accountId: null as string | null,
  categoryId: null as string | null,
  contactId: null as string | null,
  projectId: null as string | null,
  range: null as Array<Date | null> | null,
})

watch(
  () => props.filters,
  (f) => {
    draft.kind = f.kind ?? null
    draft.scope = f.scope ?? null
    draft.status = f.status ?? null
    draft.accountId = f.account_id ?? null
    draft.categoryId = f.category_id ?? null
    draft.contactId = f.contact_id ?? null
    draft.projectId = f.project_id ?? null
    const from = parseApiDate(f.from)
    draft.range = from ? [from, parseApiDate(f.to)] : null
  },
  { immediate: true },
)

const kindOptions = [
  { label: 'Pengeluaran', value: 'expense' },
  { label: 'Pemasukan', value: 'income' },
  { label: 'Transfer', value: 'transfer' },
]
const scopeOptions = [
  { label: 'Personal', value: 'personal' },
  { label: 'Bisnis', value: 'business' },
]
const statusOptions = [
  { label: 'Tercatat', value: 'posted' },
  { label: 'Menunggu', value: 'pending' },
  { label: 'Dilewati', value: 'skipped' },
]

const accountsQuery = useAccountsQuery()
// Filter klien/vendor & project hanya di Transaksi Bisnis.
const projectsQuery = useProjectsQuery()
const projectOptions = computed(() =>
  props.businessFilters ? (projectsQuery.data.value ?? []).map((p) => ({ label: p.name, value: p.id })) : [],
)
const categoriesQuery = useCategoriesQuery()

const accountOptions = computed(() =>
  (accountsQuery.data.value ?? []).map((a) => ({ label: a.name, value: a.id })),
)

const allCategories = computed(() =>
  (categoriesQuery.data.value ?? []).map((c) => ({
    label: c.name,
    value: c.id,
    kind: c.kind,
    scope: c.scope,
  })),
)

const categoryOptions = computed(() =>
  allCategories.value.filter(
    (c) =>
      (!draft.kind || c.kind === draft.kind) &&
      (!draft.scope || c.scope === 'both' || c.scope === draft.scope),
  ),
)

watch(
  () => draft.kind,
  (k) => {
    if (k === 'transfer') {
      draft.categoryId = null
      draft.scope = null
    }
  },
)

function apply() {
  const [from, to] = draft.range ?? []
  emit('apply', {
    q: props.filters.q,
    kind: draft.kind ?? undefined,
    scope: draft.scope ?? undefined,
    status: draft.status ?? undefined,
    account_id: props.lockAccount ? props.filters.account_id : (draft.accountId ?? undefined),
    category_id: draft.categoryId ?? undefined,
    project_id: props.businessFilters ? (draft.projectId ?? undefined) : props.filters.project_id,
    contact_id: props.businessFilters ? (draft.contactId ?? undefined) : undefined,
    from: from ? toApiDate(from) : undefined,
    to: to ? toApiDate(to) : from ? toApiDate(from) : undefined,
  })
}

function clear() {
  draft.kind = null
  draft.scope = null
  draft.status = null
  if (!props.lockAccount) draft.accountId = null
  draft.categoryId = null
  draft.contactId = null
  draft.projectId = null
  draft.range = null
}
</script>

<template>
  <div class="flex w-80 max-w-full flex-col gap-4">
    <div class="flex flex-col gap-1">
      <span id="tf-kind" class="text-label text-secondary">Jenis</span>
      <SelectButton v-model="draft.kind" :options="kindOptions" option-label="label" option-value="value" aria-labelledby="tf-kind" size="small" class="flex-wrap" />
    </div>
    <div v-if="draft.kind !== 'transfer' && !props.filters.scope && workspace.kind === 'all'" class="flex flex-col gap-1">
      <span id="tf-scope" class="text-label text-secondary">Tipe</span>
      <SelectButton v-model="draft.scope" :options="scopeOptions" option-label="label" option-value="value" aria-labelledby="tf-scope" size="small" />
    </div>
    <div class="flex flex-col gap-1">
      <span id="tf-status" class="text-label text-secondary">Status</span>
      <SelectButton v-model="draft.status" :options="statusOptions" option-label="label" option-value="value" aria-labelledby="tf-status" size="small" class="flex-wrap" />
    </div>
    <div v-if="!lockAccount" class="flex flex-col gap-1">
      <label for="tf-account" class="text-label text-secondary">Akun</label>
      <Select v-model="draft.accountId" input-id="tf-account" :options="accountOptions" option-label="label" option-value="value" placeholder="Semua akun" show-clear fluid />
    </div>
    <div v-if="draft.kind !== 'transfer'" class="flex flex-col gap-1">
      <label for="tf-category" class="text-label text-secondary">Kategori</label>
      <Select v-model="draft.categoryId" input-id="tf-category" :options="categoryOptions" option-label="label" option-value="value" filter placeholder="Semua kategori" show-clear fluid />
    </div>
    <template v-if="businessFilters && draft.kind !== 'transfer'">
      <div class="flex flex-col gap-1">
        <label for="tf-contact" class="text-label text-secondary">Klien / vendor</label>
        <ContactSelect v-model="draft.contactId" input-id="tf-contact" placeholder="Semua kontak" />
      </div>
      <div class="flex flex-col gap-1">
        <label for="tf-project" class="text-label text-secondary">Project</label>
        <Select v-model="draft.projectId" input-id="tf-project" :options="projectOptions" option-label="label" option-value="value" filter placeholder="Semua project" show-clear fluid />
      </div>
    </template>
    <div class="flex flex-col gap-1">
      <label for="tf-range" class="text-label text-secondary">Rentang tanggal</label>
      <DatePicker v-model="draft.range" input-id="tf-range" selection-mode="range" :manual-input="false" date-format="d M yy" show-button-bar fluid placeholder="Semua tanggal" />
    </div>
    <div class="flex justify-between gap-2 border-t border-border pt-3">
      <Button label="Reset" text severity="secondary" size="small" @click="clear" />
      <div class="flex gap-2">
        <Button label="Batal" severity="secondary" outlined size="small" @click="emit('cancel')" />
        <Button label="Terapkan" size="small" @click="apply" />
      </div>
    </div>
  </div>
</template>
