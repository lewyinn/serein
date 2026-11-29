<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import { PhLock, PhPaperclip, PhTrash } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Divider from 'primevue/divider'
import Drawer from 'primevue/drawer'
import FileUpload, { type FileUploadSelectEvent } from 'primevue/fileupload'
import Message from 'primevue/message'
import Tag from 'primevue/tag'
import { computed, ref, watch } from 'vue'

import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { usePermission } from '@/composables/common/usePermission'
import {
  useDeleteAttachmentMutation,
  useDeleteTransactionMutation,
  useUpdateTransactionMutation,
  useUploadAttachmentMutation,
} from '@/composables/transaction/useTransactionMutations'
import { useTransactionAttachmentsQuery, useTransactionQuery } from '@/composables/transaction/useTransactionQueries'
import { TRANSFER_PURPOSE_OPTIONS, mergeFieldErrors, transactionFieldErrors } from '@/composables/transaction/transaction-form'
import { formatDate, formatDateTime, parseApiDate, toApiDate } from '@/lib/dates'
import { formatRupiah, formatSigned } from '@/lib/money'
import { transactionKindTag, transactionStatusTag } from '@/lib/tags'
import type { Transaction, TransactionFormValues } from '@/types/transaction'

import AttachmentThumb from './AttachmentThumb.vue'
import TransactionFields from './TransactionFields.vue'

const props = defineProps<{ transactionId: string | null; transaction?: Transaction | null }>()
const emit = defineEmits<{ close: []; updated: [tx: Transaction]; deleted: [id: string] }>()

const visible = computed({
  get: () => !!props.transactionId,
  set: (v) => {
    if (!v) emit('close')
  },
})
const isMobile = useMediaQuery('(max-width: 767px)')
const { can } = usePermission()
const ask = useAppConfirm()

const detailQuery = useTransactionQuery(() => props.transactionId)
const attachmentsQuery = useTransactionAttachmentsQuery(() => props.transactionId)
const updateMut = useUpdateTransactionMutation()
const deleteMut = useDeleteTransactionMutation()
const uploadAttMut = useUploadAttachmentMutation()
const deleteAttMut = useDeleteAttachmentMutation()

const tx = computed(() => detailQuery.data.value ?? props.transaction ?? null)
const attachments = computed(() => attachmentsQuery.data.value ?? tx.value?.attachments ?? [])

const readOnly = computed(() => !can('finance.write') || !!tx.value?.invoice_payment_id)
const MAX_FILES = 5
const MAX_FILE_BYTES = 10 * 1024 * 1024

function emptyForm(): TransactionFormValues {
  return {
    kind: 'expense',
    amount: null,
    transferFee: null,
    accountId: null,
    toAccountId: null,
    categoryId: null,
    occurredOn: new Date(),
    scope: 'personal',
    businessId: null,
    projectId: null,
    description: '',
    contactId: null,
    transferPurpose: 'normal',
  }
}

function fromTransaction(t: Transaction): TransactionFormValues {
  return {
    kind: t.kind,
    amount: t.amount,
    transferFee: t.transfer_fee > 0 ? t.transfer_fee : null,
    accountId: t.account_id,
    toAccountId: t.to_account_id ?? null,
    categoryId: t.category_id ?? null,
    occurredOn: parseApiDate(t.occurred_on),
    scope: t.scope ?? 'personal',
    businessId: t.business_id ?? null,
    projectId: t.project_id ?? null,
    description: t.description ?? '',
    contactId: t.contact_id ?? null,
    transferPurpose: t.transfer_purpose ?? 'normal',
  }
}

const form = ref<TransactionFormValues>(emptyForm())
const initialSnapshot = ref('')
const submitted = ref(false)
const formError = ref<string | null>(null)

const errors = computed<Record<string, string | undefined>>(() => {
  const v = form.value
  return {
    amount: v.amount !== null && v.amount > 0 ? undefined : 'Nominal harus lebih dari 0',
    transferFee: v.kind !== 'transfer' || v.transferFee === null || v.transferFee >= 0 ? undefined : 'Biaya admin tidak boleh negatif',
    accountId: v.accountId ? undefined : 'Pilih akun',
    toAccountId: v.kind !== 'transfer' || (!!v.toAccountId && v.toAccountId !== v.accountId) ? undefined : v.toAccountId ? 'Akun tujuan harus berbeda' : 'Pilih akun tujuan',
    categoryId: v.kind === 'transfer' || !!v.categoryId ? undefined : 'Pilih kategori',
    occurredOn: v.occurredOn ? undefined : 'Pilih tanggal',
    businessId: v.kind === 'transfer' || v.scope !== 'business' || v.businessId ? undefined : 'Pilih bisnis',
  }
})
const purposeLabel = computed(() => {
  const p = tx.value?.kind === 'transfer' ? tx.value.transfer_purpose : undefined
  if (!p || p === 'normal') return null
  return TRANSFER_PURPOSE_OPTIONS.find((o) => o.value === p)?.label ?? null
})
const serverErrors = ref<Record<string, string>>({})
const shownErrors = computed(() => mergeFieldErrors(errors.value, serverErrors.value))
watch(form, () => (serverErrors.value = {}), { deep: true })
const isDirty = computed(() => JSON.stringify(form.value) !== initialSnapshot.value)

watch(
  tx,
  (t) => {
    if (t) {
      form.value = fromTransaction(t)
      initialSnapshot.value = JSON.stringify(form.value)
    }
    submitted.value = false
    formError.value = null
  },
  { immediate: true },
)

async function save() {
  submitted.value = true
  if (Object.values(errors.value).some(Boolean) || !tx.value) return
  const v = form.value
  formError.value = null
  const isTransfer = v.kind === 'transfer'
  try {
    const updated = await updateMut.mutateAsync({
      id: tx.value.id,
      body: {
        kind: v.kind,
        scope: isTransfer ? undefined : v.scope,
        account_id: v.accountId ?? tx.value.account_id,
        to_account_id: isTransfer ? v.toAccountId ?? undefined : '',
        category_id: isTransfer ? '' : v.categoryId ?? undefined,
        amount: Math.trunc(v.amount ?? tx.value.amount),
        transfer_fee: isTransfer ? Math.trunc(v.transferFee ?? 0) : 0,
        occurred_on: v.occurredOn ? toApiDate(v.occurredOn) : tx.value.occurred_on,
        business_id: !isTransfer && v.scope === 'business' ? v.businessId : undefined,
        project_id: !isTransfer ? v.projectId ?? '' : '',
        contact_id: !isTransfer && v.scope === 'business' ? (v.contactId ?? '') : '',
        transfer_purpose: isTransfer ? (v.transferPurpose ?? 'normal') : undefined,
        description: v.description.trim(),
      },
    })
    emit('updated', updated)
    emit('close')
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Gagal memperbarui transaksi'
    serverErrors.value = transactionFieldErrors(err)
  }
}

async function onDelete() {
  if (!tx.value) return
  const ok = await ask({
    header: 'Hapus transaksi?',
    message: `${formatSigned(tx.value.amount, tx.value.kind)} pada ${formatDate(tx.value.occurred_on)} akan dihapus dan saldo akun disesuaikan.`,
    acceptLabel: 'Hapus',
    danger: true,
  })
  if (!ok) return
  const deletedId = tx.value.id
  await deleteMut.mutateAsync(deletedId)
  emit('deleted', deletedId)
  emit('close')
}

async function onUpload(event: FileUploadSelectEvent) {
  if (!tx.value) return
  const room = MAX_FILES - attachments.value.length
  const files = (event.files as File[]).filter((f) => f.size <= MAX_FILE_BYTES).slice(0, Math.max(room, 0))
  for (const file of files) {
    await uploadAttMut.mutateAsync({ txId: tx.value.id, file })
  }
}

async function onRemoveAttachment(id: string, filename: string) {
  if (!tx.value) return
  const ok = await ask({ header: 'Hapus lampiran?', message: `${filename} akan dihapus permanen.`, acceptLabel: 'Hapus', danger: true })
  if (!ok) return
  await deleteAttMut.mutateAsync({ txId: tx.value.id, attachmentId: id })
}

const amountClass = computed(() => {
  const k = tx.value?.kind
  return k === 'income' ? 'text-income' : k === 'expense' ? 'text-expense' : 'text-transfer'
})
</script>

<template>
  <Drawer
    v-model:visible="visible"
    :position="isMobile ? 'full' : 'right'"
    :pt="{ root: { class: 'w-full md:w-drawer' } }"
  >
    <template #header>
      <div class="flex min-w-0 flex-col gap-1">
        <h2 class="text-h2">Detail transaksi</h2>
        <div v-if="tx" class="flex flex-wrap gap-1">
          <Tag :severity="transactionKindTag(tx.kind).severity" :value="transactionKindTag(tx.kind).label" />
          <Tag :severity="transactionStatusTag(tx.status).severity" :value="transactionStatusTag(tx.status).label" />
        </div>
      </div>
    </template>

    <div v-if="tx" class="flex flex-col gap-5">
      <div class="flex flex-col gap-0.5">
        <p :class="['num text-stat', amountClass]">{{ formatSigned(tx.amount, tx.kind) }}</p>
        <p v-if="tx.kind === 'transfer' && tx.transfer_fee > 0" class="num text-label text-expense">
          Biaya admin -{{ formatRupiah(tx.transfer_fee) }} · Total keluar {{ formatRupiah(tx.amount + tx.transfer_fee) }}
        </p>
      </div>

      <Message v-if="tx.invoice_payment_id" severity="info" size="small">
        <template #icon><PhLock class="size-4" aria-hidden="true" /></template>
        Transaksi ini dibuat dari pembayaran invoice. Ubah atau hapus lewat invoice terkait.
      </Message>
      <Message v-if="formError" severity="error" size="small">{{ formError }}</Message>

      <form v-if="!readOnly" class="flex flex-col gap-4" novalidate @submit.prevent="save">
        <TransactionFields v-model="form" id-prefix="td" :errors="shownErrors" :show-errors="submitted" show-contact show-purpose />
        <div class="flex flex-wrap justify-between gap-2">
          <Button severity="danger" text label="Hapus" :loading="deleteMut.isPending.value" @click="onDelete">
            <template #icon><PhTrash class="size-4" aria-hidden="true" /></template>
          </Button>
          <div class="flex gap-2">
            <Button label="Batal" severity="secondary" outlined :disabled="updateMut.isPending.value" @click="emit('close')" />
            <Button type="submit" label="Simpan" :disabled="!isDirty" :loading="updateMut.isPending.value" />
          </div>
        </div>
      </form>

      <dl v-else class="grid grid-cols-3 gap-x-4 gap-y-3 text-label">
        <dt class="text-tertiary">Tanggal</dt>
        <dd class="col-span-2">{{ formatDate(tx.occurred_on) }}</dd>
        <dt class="text-tertiary">Akun</dt>
        <dd class="col-span-2">{{ tx.kind === 'transfer' ? `${tx.account_name} → ${tx.to_account_name}` : tx.account_name }}</dd>
        <dt v-if="tx.kind === 'transfer' && tx.transfer_fee > 0" class="text-tertiary">Biaya admin</dt>
        <dd v-if="tx.kind === 'transfer' && tx.transfer_fee > 0" class="num col-span-2 text-expense">{{ formatRupiah(tx.transfer_fee) }}</dd>
        <dt v-if="tx.category_name" class="text-tertiary">Kategori</dt>
        <dd v-if="tx.category_name" class="col-span-2">{{ tx.category_name }}</dd>
        <dt v-if="purposeLabel" class="text-tertiary">Tujuan transfer</dt>
        <dd v-if="purposeLabel" class="col-span-2">{{ purposeLabel }}</dd>
        <dt v-if="tx.business_name" class="text-tertiary">Bisnis</dt>
        <dd v-if="tx.business_name" class="col-span-2">{{ tx.business_name }}</dd>
        <dt class="text-tertiary">Deskripsi</dt>
        <dd class="col-span-2">{{ tx.description || '—' }}</dd>
      </dl>

      <Divider />

      <section class="flex flex-col gap-3" aria-labelledby="td-attachments">
        <div class="flex items-center justify-between gap-2">
          <h3 id="td-attachments" class="text-body font-semibold">Lampiran</h3>
          <FileUpload
            v-if="!readOnly && attachments.length < MAX_FILES"
            mode="basic"
            auto
            custom-upload
            multiple
            accept="image/jpeg,image/png,image/webp,image/heic,application/pdf"
            :max-file-size="MAX_FILE_BYTES"
            choose-label="Tambah"
            invalid-file-size-message="{0}: ukuran melebihi {1}"
            @select="onUpload"
          >
            <template #chooseicon><PhPaperclip class="size-4" aria-hidden="true" /></template>
          </FileUpload>
        </div>
        <ul v-if="attachments.length" class="flex flex-wrap gap-2">
          <li v-for="a in attachments" :key="a.id">
            <AttachmentThumb :attachment="a" :removable="!readOnly" @remove="onRemoveAttachment(a.id, a.filename)" />
          </li>
        </ul>
        <p v-else class="text-label text-tertiary">Belum ada lampiran. Foto struk atau PDF, maks 10 MB.</p>
      </section>

      <p class="text-caption text-tertiary">
        Dibuat {{ formatDateTime(tx.created_at) }} · diperbarui {{ formatDateTime(tx.updated_at) }}
      </p>
    </div>
  </Drawer>
</template>
