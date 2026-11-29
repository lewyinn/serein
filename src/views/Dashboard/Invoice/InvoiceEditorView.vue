<script setup lang="ts">
import { PhArrowLeft, PhCopy, PhPaperPlaneTilt } from '@phosphor-icons/vue'
import { useEventListener, useLocalStorage, useMediaQuery, watchDebounced } from '@vueuse/core'
import { addDays } from 'date-fns'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import Panel from 'primevue/panel'
import Select from 'primevue/select'
import SelectButton from 'primevue/selectbutton'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import Tabs from 'primevue/tabs'
import Textarea from 'primevue/textarea'
import { computed, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'

import BusinessSelect from '@/components/domain/business/BusinessSelect.vue'
import CopyFromInvoiceDialog from '@/components/domain/invoice/CopyFromInvoiceDialog.vue'
import CustomerFields from '@/components/domain/invoice/CustomerFields.vue'
import InvoiceItemsEditor from '@/components/domain/invoice/InvoiceItemsEditor.vue'
import InvoicePaper from '@/components/domain/invoice/InvoicePaper.vue'
import InvoiceTotals from '@/components/domain/invoice/InvoiceTotals.vue'
import IssuerFields from '@/components/domain/invoice/IssuerFields.vue'
import TaxLinesEditor from '@/components/domain/invoice/TaxLinesEditor.vue'
import { useWorkspace } from '@/composables/business/useWorkspace'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { useCreateInvoiceMutation, useUpdateInvoiceMutation } from '@/composables/invoice/useInvoiceMutations'
import { useInvoiceQuery } from '@/composables/invoice/useInvoiceQueries'
import { useProjectsQuery } from '@/composables/project/useProjectQueries'
import { useSettingsQuery } from '@/composables/settings/useSettingsQueries'
import { formatDateTime, parseApiDate, toApiDate } from '@/lib/dates'
import { lineAmount, tryCalculateInvoice } from '@/lib/invoice-calc'
import { canEditInvoice } from '@/lib/invoice-status'
import type {
  CustomerProfile,
  Invoice,
  InvoiceCalcInput,
  InvoiceCalcResult,
  InvoiceForm,
  InvoiceFormItem,
  InvoiceInput,
  InvoicePaperData,
  IssuerProfile,
  TaxMode,
} from '@/types/invoice'
import type { Business } from '@/types/business'
import type { InvoiceSettings } from '@/types/settings'

const route = useRoute()
const router = useRouter()
const ask = useAppConfirm()
const toast = useAppToast()
const ws = useWorkspace()

const defaultSettings: InvoiceSettings = {
  number_format: 'INV/{YYYY}/{MM}/{SEQ:4}',
  default_due_days: 14,
  default_notes: 'Terima kasih atas kepercayaannya.',
  default_terms: 'Pembayaran maksimal 14 hari setelah invoice diterima.',
}

const id = computed(() => (route.name === 'invoice-edit' ? String(route.params.id) : null))
const detailQuery = useInvoiceQuery(id)
const projectsQuery = useProjectsQuery()
const settingsQuery = useSettingsQuery()
const createMut = useCreateInvoiceMutation()
const updateMut = useUpdateInvoiceMutation()

const original = computed(() => detailQuery.data.value?.invoice ?? null)
const etag = computed(() => detailQuery.data.value?.etag ?? null)
const editable = computed(() => !original.value || canEditInvoice(original.value))

usePageHeader(() => (id.value ? `Edit ${original.value?.number ?? 'draft'}` : 'Invoice baru'), () => original.value?.customer.name ?? '')

let rowSeq = 0
function rowKey(): string {
  rowSeq += 1
  return `r${Date.now().toString(36)}${rowSeq}`
}
function emptyItem(): InvoiceFormItem {
  return { key: rowKey(), description: '', qty: '1', unit: '', unitPrice: null }
}
function emptyIssuer(): IssuerProfile {
  return { business_name: '', address: '', email: '', phone: '', npwp: '', logo_attachment_id: null, bank_accounts: [] }
}
function emptyCustomer(): CustomerProfile {
  return { name: '', company: '', address: '', email: '', phone: '', npwp: '' }
}
/** Profil penerbit dari bisnis yang dipilih. */
function issuerFor(business: Business | null | undefined): IssuerProfile {
  const src = business?.issuer ?? null
  return {
    ...emptyIssuer(),
    ...(src ?? {}),
    business_name: src?.business_name || business?.name || '',
    bank_accounts: [...(src?.bank_accounts ?? [])],
  }
}
function emptyInvoiceForm(
  settings: InvoiceSettings,
  projectId: string | null = null,
  business: Business | null = null,
  today = new Date(),
): InvoiceForm {
  return {
    businessId: business?.id ?? null,
    projectId,
    contactId: null,
    issueDate: today,
    dueDate: addDays(today, settings.default_due_days || 14),
    issuer: issuerFor(business),
    customer: emptyCustomer(),
    items: [emptyItem()],
    discountType: 'percent',
    discountValue: '',
    taxes: [],
    notes: settings.default_notes ?? '',
    terms: settings.default_terms ?? '',
  }
}
function fromInvoice(inv: Invoice): InvoiceForm {
  return {
    businessId: inv.business_id ?? null,
    projectId: inv.project_id,
    contactId: inv.contact_id ?? null,
    issueDate: parseApiDate(inv.issue_date),
    dueDate: parseApiDate(inv.due_date),
    issuer: { ...emptyIssuer(), ...inv.issuer, bank_accounts: [...(inv.issuer.bank_accounts ?? [])] },
    customer: { ...emptyCustomer(), ...inv.customer },
    items: (inv.items ?? []).map((it) => ({
      key: rowKey(),
      description: it.description,
      qty: it.qty,
      unit: it.unit ?? '',
      unitPrice: it.unit_price,
    })),
    discountType: inv.discount?.type ?? 'percent',
    discountValue: inv.discount && inv.discount.value !== '0' ? inv.discount.value : '',
    taxes: (inv.taxes ?? []).map((t) => ({ key: rowKey(), name: t.name, rate: t.rate, mode: t.mode as TaxMode })),
    notes: inv.notes ?? '',
    terms: inv.terms ?? '',
  }
}
function normalizeDecimal(value: string): string {
  return (value ?? '').trim().replace(',', '.')
}
function filledItems(v: InvoiceForm): InvoiceFormItem[] {
  return v.items.filter((it) => it.description.trim() || it.unitPrice !== null)
}
function toCalcInput(v: InvoiceForm): InvoiceCalcInput {
  const discountValue = normalizeDecimal(v.discountValue)
  return {
    items: filledItems(v).map((it) => ({
      description: it.description.trim(),
      qty: normalizeDecimal(it.qty),
      unit: it.unit.trim() || undefined,
      unit_price: Math.trunc(it.unitPrice ?? 0),
    })),
    discount: discountValue && discountValue !== '0' ? { type: v.discountType, value: discountValue } : null,
    taxes: v.taxes.map((t) => ({ name: t.name.trim(), rate: normalizeDecimal(t.rate), mode: t.mode })),
  }
}
function formToPaper(v: InvoiceForm, calc: InvoiceCalcResult | null, base?: Pick<Invoice, 'number' | 'status'>): InvoicePaperData {
  const amounts = new Map<string, number>()
  if (calc) filledItems(v).forEach((it, i) => amounts.set(it.key, calc.item_amounts[i] ?? 0))
  return {
    number: base?.number ?? null,
    status: base?.status ?? 'draft',
    issue_date: v.issueDate ? toApiDate(v.issueDate) : null,
    due_date: v.dueDate ? toApiDate(v.dueDate) : null,
    issuer: v.issuer,
    customer: v.customer,
    items: filledItems(v).map((it) => ({
      key: it.key,
      description: it.description,
      qty: normalizeDecimal(it.qty) || '0',
      unit: it.unit,
      unit_price: it.unitPrice ?? 0,
      amount: amounts.get(it.key) ?? lineAmount(normalizeDecimal(it.qty), it.unitPrice),
    })),
    discount: normalizeDecimal(v.discountValue) ? { type: v.discountType, value: normalizeDecimal(v.discountValue) } : null,
    taxes: v.taxes.map((t, j) => ({ key: t.key, name: t.name, rate: normalizeDecimal(t.rate) || '0', mode: t.mode, amount: calc?.tax_amounts[j] ?? null })),
    subtotal: calc?.subtotal ?? null,
    discount_amount: calc?.discount_amount ?? null,
    dpp: calc?.dpp ?? null,
    total: calc?.total ?? null,
    notes: v.notes,
    terms: v.terms,
  }
}

const queryProjectId = typeof route.query.project_id === 'string' ? route.query.project_id : null
const form = ref<InvoiceForm>(emptyInvoiceForm(defaultSettings, queryProjectId))
const initialSnapshot = ref('')
const isDirty = computed(() => JSON.stringify(form.value) !== initialSnapshot.value)

type StoredDraft = { savedAt: string; values: Omit<InvoiceForm, 'issueDate' | 'dueDate'> & { issueDate: string | null; dueDate: string | null } }
const draftKey = computed(() => `clario_invoice_draft_${id.value ?? 'new'}`)
const stored = useLocalStorage<StoredDraft | null>(draftKey, null, { serializer: { read: (v) => (v ? JSON.parse(v) : null), write: (v) => JSON.stringify(v) } })
const restorable = ref<StoredDraft | null>(null)
let loaded = false
let saved = false

const activeSettings = computed(() => settingsQuery.data.value?.invoice ?? defaultSettings)

function defaultBusiness(): Business | null {
  const id = ws.defaultBusinessId.value
  return id ? (ws.businesses.value.find((b) => b.id === id) ?? null) : null
}

/** Invoice baru: memilih bisnis mengisi ulang profil penerbit dari bisnis tersebut. */
function onBusinessChange(businessId: string | null) {
  form.value.businessId = businessId
  if (original.value) return
  const biz = ws.businesses.value.find((b) => b.id === businessId) ?? null
  form.value.issuer = issuerFor(biz)
}

function load(source: Invoice | null) {
  form.value = source ? fromInvoice(source) : emptyInvoiceForm(activeSettings.value, queryProjectId, defaultBusiness())
  initialSnapshot.value = JSON.stringify(form.value)
  restorable.value = stored.value
  loaded = true
}
watch(original, (inv, prev) => {
  if (inv && inv.id !== prev?.id) load(inv)
}, { immediate: true })
watch(
  [() => settingsQuery.data.value?.invoice, () => ws.businesses.value],
  ([invSettings]) => {
    if (!id.value && invSettings && !isDirty.value) {
      load(null)
    }
  },
)
if (!id.value) load(null)

watchDebounced(
  form,
  (v) => {
    if (!loaded || !isDirty.value || saved) return
    stored.value = {
      savedAt: new Date().toISOString(),
      values: { ...v, issueDate: v.issueDate ? toApiDate(v.issueDate) : null, dueDate: v.dueDate ? toApiDate(v.dueDate) : null },
    }
  },
  { debounce: 1000, deep: true },
)
function restoreDraft() {
  const d = restorable.value
  if (!d) return
  form.value = { ...d.values, contactId: d.values.contactId ?? null, issueDate: parseApiDate(d.values.issueDate), dueDate: parseApiDate(d.values.dueDate) }
  restorable.value = null
}
function discardDraft() {
  stored.value = null
  restorable.value = null
}

const calcInput = computed(() => toCalcInput(form.value))
const local = computed(() => (calcInput.value.items.length ? tryCalculateInvoice(calcInput.value) : { result: null, error: null }))
const itemAmounts = computed(() => {
  const amounts = local.value.result?.item_amounts ?? []
  let k = 0
  return (form.value.items ?? []).map((it) => (it.description.trim() || it.unitPrice !== null ? (amounts[k++] ?? null) : null))
})
const logoUrl = computed(() => form.value.issuer?.logo_attachment_id ?? null)
const paper = computed(() => formToPaper(form.value, local.value.result, original.value ?? undefined))

const errors = ref<Record<string, string | undefined>>({})
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
function validate(v: InvoiceForm): boolean {
  const e: Record<string, string> = {}
  if (!v.businessId) e.businessId = 'Pilih bisnis penerbit invoice'
  if (!v.customer.name?.trim()) e['customer.name'] = 'Nama pelanggan wajib diisi'
  if (v.customer.email && !EMAIL.test(v.customer.email)) e['customer.email'] = 'Format email tidak valid'
  if (v.issuer.email && !EMAIL.test(v.issuer.email)) e['issuer.email'] = 'Format email tidak valid'
  if (!v.issueDate) e.issueDate = 'Pilih tanggal terbit'
  if (!v.dueDate) e.dueDate = 'Pilih jatuh tempo'
  else if (v.issueDate && v.dueDate < v.issueDate) e.dueDate = 'Jatuh tempo tidak boleh sebelum tanggal terbit'
  const filledIdx = v.items.map((it, i) => (it.description.trim() || it.unitPrice !== null ? i : -1)).filter((i) => i >= 0)
  if (!filledIdx.length) e.items = 'Tambahkan minimal satu item'
  v.items.forEach((it, i) => {
    if (filledIdx.includes(i) && it.unitPrice === null) e[`items[${i}].unitPrice`] = 'Harga wajib diisi'
  })
  const { error } = tryCalculateInvoice(toCalcInput(v))
  if (error) {
    const m = /^(items|taxes)\.(\d+)\.(\w+)$/.exec(error.field)
    if (m) {
      const idx = m[1] === 'items' ? (filledIdx[Number(m[2])] ?? 0) : Number(m[2])
      const field = m[3] === 'unit_price' ? 'unitPrice' : m[3]
      e[`${m[1]}[${idx}].${field}`] = error.message
    }
    e._calc = error.message
  }
  errors.value = e
  return !Object.keys(e).length
}

const formError = ref<string | null>(null)
const saving = computed(() => createMut.isPending.value || updateMut.isPending.value)

function toApiPayload(v: InvoiceForm): InvoiceInput {
  const calc = toCalcInput(v)
  return {
    business_id: v.businessId ?? undefined,
    project_id: v.projectId ?? undefined,
    contact_id: v.contactId ?? undefined,
    issue_date: toApiDate(v.issueDate as Date),
    due_date: toApiDate(v.dueDate as Date),
    issuer: v.issuer,
    customer: v.customer,
    items: calc.items,
    discount: calc.discount ?? undefined,
    taxes: calc.taxes,
    notes: v.notes.trim(),
    terms: v.terms.trim(),
  }
}

function finish(invoiceId: string) {
  saved = true
  stored.value = null
  void router.push(`/dashboard/invoices/${invoiceId}`)
}

async function persistDraft(): Promise<{ invoiceId: string; currentEtag: string | null } | null> {
  const payload = toApiPayload(form.value)
  if (original.value) {
    const res = await updateMut.mutateAsync({
      id: original.value.id,
      etag: etag.value,
      body: {
        ...payload,
        contact_id: form.value.contactId ?? (original.value.contact_id ? '' : undefined),
        clear_project_id: !!original.value.project_id && !form.value.projectId ? true : undefined,
        clear_discount: !!original.value.discount && !payload.discount ? true : undefined,
      },
    })
    return { invoiceId: res.invoice.id, currentEtag: res.etag }
  }
  const res = await createMut.mutateAsync(payload)
  return { invoiceId: res.invoice.id, currentEtag: res.etag }
}

async function saveDraft() {
  formError.value = null
  if (!validate(form.value)) {
    formError.value = errors.value._calc ?? 'Periksa kembali isian yang ditandai.'
    return
  }
  try {
    const res = await persistDraft()
    if (!res) return
    toast.success('Draft invoice disimpan')
    finish(res.invoiceId)
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Gagal menyimpan draft invoice'
  }
}

async function issue() {
  formError.value = null
  if (!validate(form.value)) {
    formError.value = errors.value._calc ?? 'Periksa kembali isian yang ditandai.'
    return
  }
  const ok = await ask({
    header: 'Terbitkan invoice?',
    message: 'Nomor akan diberikan dan tidak bisa diubah. Pastikan isi invoice sudah benar.',
    acceptLabel: 'Terbitkan',
  })
  if (!ok) return
  try {
    const res = await persistDraft()
    if (!res) return
    await updateMut.mutateAsync({
      id: res.invoiceId,
      etag: res.currentEtag,
      body: { status: 'sent' },
    })
    toast.success('Invoice diterbitkan')
    finish(res.invoiceId)
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Gagal menerbitkan invoice'
  }
}

onBeforeRouteLeave(async () => {
  if (saved || !isDirty.value) return true
  return ask({ header: 'Tinggalkan editor?', message: 'Perubahan belum disimpan. Salinan lokal tetap tersimpan di perangkat ini.', acceptLabel: 'Tinggalkan', danger: true })
})
useEventListener(window, 'beforeunload', (e: BeforeUnloadEvent) => {
  if (!saved && isDirty.value) e.preventDefault()
})

const projectOptions = computed(() =>
  (projectsQuery.data.value ?? []).map((p) => ({ label: p.name, value: p.id })),
)
const discountOptions = [
  { label: 'Persen', value: 'percent' },
  { label: 'Nominal', value: 'amount' },
]
const discountNumber = computed(() => (form.value.discountValue === '' ? null : Number(form.value.discountValue)))
function setDueIn(days: number) {
  form.value.dueDate = addDays(form.value.issueDate ?? new Date(), days)
}

const copyOpen = ref(false)
function applyCopy({ source, issuer, customer, items }: { source: Invoice; issuer: boolean; customer: boolean; items: boolean }) {
  if (issuer) form.value.issuer = fromInvoice(source).issuer
  if (customer) form.value.customer = fromInvoice(source).customer
  if (items) {
    const copied = fromInvoice(source).items.map((it) => ({ ...it, key: rowKey() }))
    form.value.items = copied.length ? copied : [emptyItem()]
  }
}

const isWide = useMediaQuery('(min-width: 1280px)')
const view = ref<'form' | 'preview'>('form')
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <Button as="router-link" :to="id ? `/dashboard/invoices/${id}` : '/dashboard/invoices'" label="Kembali" text severity="secondary">
        <template #icon><PhArrowLeft class="size-4" aria-hidden="true" /></template>
      </Button>
      <div v-if="editable" class="flex flex-wrap gap-2">
        <Button label="Salin dari invoice lain" severity="secondary" text :disabled="saving" @click="copyOpen = true">
          <template #icon><PhCopy class="size-4" aria-hidden="true" /></template>
        </Button>
        <Button label="Simpan draft" severity="secondary" outlined :loading="saving" @click="saveDraft" />
        <Button v-if="!original || original.status === 'draft'" label="Terbitkan" severity="warn" :loading="saving" @click="issue">
          <template #icon><PhPaperPlaneTilt class="size-4" aria-hidden="true" /></template>
        </Button>
      </div>
    </div>

    <Message v-if="!editable" severity="warn">
      Invoice ini sudah dibayar atau dibatalkan sehingga tidak bisa diedit. Hapus pembayarannya dulu bila perlu mengubah isi.
    </Message>

    <template v-else>
      <Message v-if="restorable" severity="info">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <span>Ada salinan lokal yang belum disimpan ({{ formatDateTime(restorable.savedAt) }}).</span>
          <div class="flex gap-2">
            <Button label="Buang" size="small" text severity="secondary" @click="discardDraft" />
            <Button label="Pulihkan" size="small" @click="restoreDraft" />
          </div>
        </div>
      </Message>
      <Message v-if="formError" severity="error">{{ formError }}</Message>

      <Tabs v-if="!isWide" v-model:value="view">
        <TabList>
          <Tab value="form">Form</Tab>
          <Tab value="preview">Preview</Tab>
        </TabList>
      </Tabs>

      <div class="grid items-start gap-4 xl:grid-cols-2">
        <div v-show="isWide || view === 'form'" class="flex min-w-0 flex-col gap-4">
          <Panel header="Dari" toggleable>
            <div class="flex flex-col gap-4">
              <div class="flex flex-col gap-1">
                <label for="ie-business" class="text-label text-secondary">Bisnis</label>
                <BusinessSelect
                  :model-value="form.businessId"
                  input-id="ie-business"
                  :invalid="!!errors.businessId"
                  @update:model-value="onBusinessChange"
                />
                <Message v-if="errors.businessId" severity="error" size="small" variant="simple">{{ errors.businessId }}</Message>
                <span v-if="!original" class="text-caption text-tertiary">Profil penerbit & format nomor mengikuti bisnis yang dipilih.</span>
              </div>
              <IssuerFields v-model="form.issuer" :errors="errors" />
            </div>
          </Panel>
          <Panel header="Kepada" toggleable>
            <CustomerFields
              v-model="form.customer"
              v-model:contact-id="form.contactId"
              with-contact
              :errors="errors"
              @contact-picked="$event.default_due_days > 0 && setDueIn($event.default_due_days)"
            />
          </Panel>
          <Panel header="Detail" toggleable>
            <div class="flex flex-col gap-4">
              <div class="flex flex-col gap-1">
                <label for="ie-project" class="text-label text-secondary">Project (opsional)</label>
                <Select v-model="form.projectId" input-id="ie-project" :options="projectOptions" option-label="label" option-value="value" placeholder="Tanpa project" show-clear filter fluid />
              </div>
              <div class="grid gap-4 sm:grid-cols-2">
                <div class="flex min-w-0 flex-col gap-1">
                  <label for="ie-issue" class="text-label text-secondary">Tanggal terbit</label>
                  <DatePicker v-model="form.issueDate" input-id="ie-issue" date-format="d M yy" show-icon icon-display="input" fluid :invalid="!!errors.issueDate" />
                  <Message v-if="errors.issueDate" severity="error" size="small" variant="simple">{{ errors.issueDate }}</Message>
                </div>
                <div class="flex min-w-0 flex-col gap-1">
                  <label for="ie-due" class="text-label text-secondary">Jatuh tempo</label>
                  <DatePicker v-model="form.dueDate" input-id="ie-due" date-format="d M yy" :min-date="form.issueDate ?? undefined" show-icon icon-display="input" fluid :invalid="!!errors.dueDate" />
                  <div class="flex gap-1">
                    <Button v-for="d in [7, 14, 30]" :key="d" :label="`+${d} hari`" size="small" text severity="secondary" @click="setDueIn(d)" />
                  </div>
                  <Message v-if="errors.dueDate" severity="error" size="small" variant="simple">{{ errors.dueDate }}</Message>
                </div>
              </div>
            </div>
          </Panel>
          <Panel header="Item" toggleable>
            <Message v-if="errors.items" severity="error" size="small" variant="simple">{{ errors.items }}</Message>
            <InvoiceItemsEditor v-model="form.items" :amounts="itemAmounts" :errors="errors" />
          </Panel>
          <Panel header="Diskon & pajak" toggleable>
            <div class="flex flex-col gap-5">
              <div class="flex flex-wrap items-end gap-3">
                <div class="flex flex-col gap-1">
                  <span id="ie-disc" class="text-label text-secondary">Diskon</span>
                  <SelectButton :model-value="form.discountType" :options="discountOptions" option-label="label" option-value="value" :allow-empty="false" size="small" aria-labelledby="ie-disc" @update:model-value="form.discountType = $event; form.discountValue = ''" />
                </div>
                <InputNumber
                  :model-value="discountNumber"
                  locale="id-ID"
                  :prefix="form.discountType === 'amount' ? 'Rp ' : undefined"
                  :suffix="form.discountType === 'percent' ? ' %' : undefined"
                  :min="0"
                  :max="form.discountType === 'percent' ? 100 : undefined"
                  :max-fraction-digits="form.discountType === 'percent' ? 2 : 0"
                  input-class="num w-40 text-right"
                  aria-label="Nilai diskon"
                  placeholder="0"
                  @update:model-value="form.discountValue = $event === null || $event === undefined ? '' : String($event)"
                />
              </div>
              <div class="flex flex-col gap-2">
                <span class="text-label text-secondary">Pajak</span>
                <TaxLinesEditor v-model="form.taxes" :amounts="local.result?.tax_amounts ?? []" :errors="errors" />
              </div>
              <InvoiceTotals :calc="local.result" :taxes="form.taxes ?? []" :error="local.error?.message" />
            </div>
          </Panel>
          <Panel header="Catatan & syarat" toggleable collapsed>
            <div class="flex flex-col gap-4">
              <div class="flex flex-col gap-1">
                <label for="ie-notes" class="text-label text-secondary">Catatan</label>
                <Textarea id="ie-notes" v-model="form.notes" rows="2" auto-resize fluid />
              </div>
              <div class="flex flex-col gap-1">
                <label for="ie-terms" class="text-label text-secondary">Syarat pembayaran</label>
                <Textarea id="ie-terms" v-model="form.terms" rows="2" auto-resize fluid />
              </div>
            </div>
          </Panel>
        </div>

        <div v-show="isWide || view === 'preview'" class="min-w-0 rounded-panel bg-surface-sunken p-3 sm:p-6 xl:sticky xl:top-4">
          <InvoicePaper :data="paper" :logo-url="logoUrl" />
        </div>
      </div>
    </template>

    <CopyFromInvoiceDialog v-model:visible="copyOpen" @apply="applyCopy" />
  </div>
</template>
