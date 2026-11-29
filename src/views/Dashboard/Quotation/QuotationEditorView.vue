<script setup lang="ts">
import { PhArrowLeft, PhPaperPlaneTilt } from '@phosphor-icons/vue'
import { useEventListener, useMediaQuery } from '@vueuse/core'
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
import CustomerFields from '@/components/domain/invoice/CustomerFields.vue'
import InvoiceItemsEditor from '@/components/domain/invoice/InvoiceItemsEditor.vue'
import InvoicePaper from '@/components/domain/invoice/InvoicePaper.vue'
import InvoiceTotals from '@/components/domain/invoice/InvoiceTotals.vue'
import TaxLinesEditor from '@/components/domain/invoice/TaxLinesEditor.vue'
import {
  emptyQuotationForm,
  formToPaper,
  fromQuotation,
  issuerFor,
  toCalcInput,
  toPayload,
} from '@/components/domain/quotation/quotation-form'
import { useWorkspace } from '@/composables/business/useWorkspace'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { useProjectsQuery } from '@/composables/project/useProjectQueries'
import {
  useCreateQuotationMutation,
  useSendQuotationMutation,
  useUpdateQuotationMutation,
} from '@/composables/quotation/useQuotationMutations'
import { useQuotationQuery } from '@/composables/quotation/useQuotationQueries'
import { tryCalculateInvoice } from '@/lib/invoice-calc'
import { ApiError } from '@/types/common'
import type { Quotation, QuotationForm } from '@/types/quotation'

const route = useRoute()
const router = useRouter()
const ask = useAppConfirm()
const toast = useAppToast()
const ws = useWorkspace()

const id = computed(() => (route.name === 'quotation-edit' ? String(route.params.id) : null))
const detailQuery = useQuotationQuery(id)
const projectsQuery = useProjectsQuery()
const createMut = useCreateQuotationMutation()
const updateMut = useUpdateQuotationMutation()
const sendMut = useSendQuotationMutation()

const original = computed(() => detailQuery.data.value?.quotation ?? null)
const etag = computed(() => detailQuery.data.value?.etag ?? null)
const editable = computed(() => !original.value || original.value.status === 'draft')

usePageHeader(() => (id.value ? `Edit ${original.value?.number ?? 'draft quotation'}` : 'Quotation baru'), () => original.value?.customer.name ?? '')

const queryProjectId = typeof route.query.project_id === 'string' ? route.query.project_id : null
const form = ref<QuotationForm>(emptyQuotationForm(ws.defaultBusinessId.value, queryProjectId))
const initialSnapshot = ref(JSON.stringify(form.value))
const isDirty = computed(() => JSON.stringify(form.value) !== initialSnapshot.value)
let saved = false

function load(source: Quotation | null) {
  form.value = source ? fromQuotation(source) : emptyQuotationForm(ws.defaultBusinessId.value, queryProjectId)
  initialSnapshot.value = JSON.stringify(form.value)
}
watch(original, (q, prev) => {
  if (q && q.id !== prev?.id) load(q)
}, { immediate: true })
// Quotation baru: bisnis default menyusul setelah daftar bisnis termuat.
watch(
  () => ws.defaultBusinessId.value,
  (bizId) => {
    if (!id.value && !isDirty.value && bizId && !form.value.businessId) load(null)
  },
)

/** Profil penerbit mengikuti bisnis terpilih; saat edit tanpa ganti bisnis, pakai snapshot tersimpan. */
const issuer = computed(() => {
  if (original.value && original.value.business_id === form.value.businessId) return original.value.issuer
  return issuerFor(ws.businesses.value.find((b) => b.id === form.value.businessId))
})

const calcInput = computed(() => toCalcInput(form.value))
const local = computed(() => (calcInput.value.items.length ? tryCalculateInvoice(calcInput.value) : { result: null, error: null }))
const itemAmounts = computed(() => {
  const amounts = local.value.result?.item_amounts ?? []
  let k = 0
  return form.value.items.map((it) => (it.description.trim() || it.unitPrice !== null ? (amounts[k++] ?? null) : null))
})
const paper = computed(() => formToPaper(form.value, local.value.result, issuer.value, original.value?.number ?? null))

const errors = ref<Record<string, string | undefined>>({})
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
function validate(v: QuotationForm): boolean {
  const e: Record<string, string> = {}
  if (!v.businessId) e.businessId = 'Pilih bisnis yang menawarkan'
  if (!v.customer.name?.trim()) e['customer.name'] = 'Nama klien wajib diisi'
  if (v.customer.email && !EMAIL.test(v.customer.email)) e['customer.email'] = 'Format email tidak valid'
  if (!v.issueDate) e.issueDate = 'Pilih tanggal quotation'
  if (!v.validUntil) e.validUntil = 'Pilih batas berlaku'
  else if (v.issueDate && v.validUntil < v.issueDate) e.validUntil = 'Batas berlaku tidak boleh sebelum tanggal quotation'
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
const saving = computed(() => createMut.isPending.value || updateMut.isPending.value || sendMut.isPending.value)

async function persist(): Promise<string> {
  const body = toPayload(form.value)
  if (original.value) {
    const res = await updateMut.mutateAsync({ id: original.value.id, body, etag: etag.value })
    return res.quotation.id
  }
  return (await createMut.mutateAsync(body)).quotation.id
}

function describe(err: unknown, fallback: string): string {
  if (err instanceof ApiError && err.status === 412) return 'Quotation ini sudah diubah di tempat lain. Muat ulang halaman lalu ulangi perubahan.'
  return err instanceof Error ? err.message : fallback
}

function finish(quotationId: string) {
  saved = true
  void router.push(`/dashboard/quotations/${quotationId}`)
}

async function save(send: boolean) {
  formError.value = null
  if (!validate(form.value)) {
    formError.value = errors.value._calc ?? 'Periksa lagi isian yang ditandai.'
    return
  }
  if (send) {
    const ok = await ask({
      header: 'Kirim quotation?',
      message: 'Nomor quotation dan link publik akan dibuat. Setelah dikirim, isinya tidak bisa diubah lagi.',
      acceptLabel: 'Kirim',
    })
    if (!ok) return
  }
  try {
    const quotationId = await persist()
    if (send) {
      await sendMut.mutateAsync(quotationId)
      toast.success('Quotation dikirim')
    } else {
      toast.success('Draft quotation disimpan')
    }
    finish(quotationId)
  } catch (err) {
    formError.value = describe(err, 'Gagal menyimpan quotation')
  }
}

onBeforeRouteLeave(async () => {
  if (saved || !isDirty.value) return true
  return ask({ header: 'Tinggalkan editor?', message: 'Perubahan yang belum disimpan akan hilang.', acceptLabel: 'Tinggalkan', danger: true })
})
useEventListener(window, 'beforeunload', (e: BeforeUnloadEvent) => {
  if (!saved && isDirty.value) e.preventDefault()
})

const projectOptions = computed(() => (projectsQuery.data.value ?? []).map((p) => ({ label: p.name, value: p.id })))
const discountOptions = [
  { label: 'Persen', value: 'percent' },
  { label: 'Nominal', value: 'amount' },
]
const discountNumber = computed(() => (form.value.discountValue === '' ? null : Number(form.value.discountValue)))
function setValidFor(days: number) {
  form.value.validUntil = addDays(form.value.issueDate ?? new Date(), days)
}

const isWide = useMediaQuery('(min-width: 1280px)')
const view = ref<'form' | 'preview'>('form')
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <Button as="router-link" :to="id ? `/dashboard/quotations/${id}` : '/dashboard/quotations'" label="Kembali" text severity="secondary">
        <template #icon><PhArrowLeft class="size-4" aria-hidden="true" /></template>
      </Button>
      <div v-if="editable" class="flex flex-wrap gap-2">
        <Button label="Simpan draft" severity="secondary" outlined :loading="saving" @click="save(false)" />
        <Button label="Simpan & kirim" severity="warn" :loading="saving" @click="save(true)">
          <template #icon><PhPaperPlaneTilt class="size-4" aria-hidden="true" /></template>
        </Button>
      </div>
    </div>

    <Message v-if="!editable" severity="warn">
      Quotation ini sudah dikirim, jadi isinya tidak bisa diubah. Buat quotation baru bila perlu revisi.
    </Message>

    <template v-else>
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
            <div class="flex flex-col gap-1">
              <label for="qe-business" class="text-label text-secondary">Bisnis</label>
              <BusinessSelect v-model="form.businessId" input-id="qe-business" :invalid="!!errors.businessId" />
              <Message v-if="errors.businessId" severity="error" size="small" variant="simple">{{ errors.businessId }}</Message>
              <span class="text-caption text-tertiary">Profil penerbit dan format nomor mengikuti bisnis ini. Ubah profilnya di Kelola Bisnis.</span>
            </div>
          </Panel>
          <Panel header="Kepada" toggleable>
            <CustomerFields v-model="form.customer" v-model:contact-id="form.contactId" with-contact :errors="errors" />
          </Panel>
          <Panel header="Detail" toggleable>
            <div class="flex flex-col gap-4">
              <div class="flex flex-col gap-1">
                <label for="qe-project" class="text-label text-secondary">Project (opsional)</label>
                <Select v-model="form.projectId" input-id="qe-project" :options="projectOptions" option-label="label" option-value="value" placeholder="Tanpa project" show-clear filter fluid />
              </div>
              <div class="grid gap-4 sm:grid-cols-2">
                <div class="flex min-w-0 flex-col gap-1">
                  <label for="qe-issue" class="text-label text-secondary">Tanggal quotation</label>
                  <DatePicker v-model="form.issueDate" input-id="qe-issue" date-format="d M yy" show-icon icon-display="input" fluid :invalid="!!errors.issueDate" />
                  <Message v-if="errors.issueDate" severity="error" size="small" variant="simple">{{ errors.issueDate }}</Message>
                </div>
                <div class="flex min-w-0 flex-col gap-1">
                  <label for="qe-valid" class="text-label text-secondary">Berlaku hingga</label>
                  <DatePicker v-model="form.validUntil" input-id="qe-valid" date-format="d M yy" :min-date="form.issueDate ?? undefined" show-icon icon-display="input" fluid :invalid="!!errors.validUntil" />
                  <div class="flex gap-1">
                    <Button v-for="d in [7, 14, 30]" :key="d" :label="`${d} hari`" size="small" text severity="secondary" @click="setValidFor(d)" />
                  </div>
                  <Message v-if="errors.validUntil" severity="error" size="small" variant="simple">{{ errors.validUntil }}</Message>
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
                  <span id="qe-disc" class="text-label text-secondary">Diskon</span>
                  <SelectButton :model-value="form.discountType" :options="discountOptions" option-label="label" option-value="value" :allow-empty="false" size="small" aria-labelledby="qe-disc" @update:model-value="form.discountType = $event; form.discountValue = ''" />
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
              <InvoiceTotals :calc="local.result" :taxes="form.taxes" :error="local.error?.message" />
            </div>
          </Panel>
          <Panel header="Catatan & syarat" toggleable collapsed>
            <div class="flex flex-col gap-4">
              <div class="flex flex-col gap-1">
                <label for="qe-notes" class="text-label text-secondary">Catatan</label>
                <Textarea id="qe-notes" v-model="form.notes" rows="2" auto-resize fluid placeholder="mis. Lingkup pekerjaan dan jadwal pengerjaan" />
              </div>
              <div class="flex flex-col gap-1">
                <label for="qe-terms" class="text-label text-secondary">Syarat</label>
                <Textarea id="qe-terms" v-model="form.terms" rows="2" auto-resize fluid />
              </div>
            </div>
          </Panel>
        </div>

        <div v-show="isWide || view === 'preview'" class="min-w-0 rounded-panel bg-surface-sunken p-3 sm:p-6 xl:sticky xl:top-4">
          <InvoicePaper :data="paper" :logo-url="issuer.logo_attachment_id ?? null" variant="quotation" />
        </div>
      </div>
    </template>
  </div>
</template>
