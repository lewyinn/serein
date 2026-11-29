<script setup lang="ts">
import { useLocalStorage, useMediaQuery } from '@vueuse/core'
import { PhPaperclip, PhX } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Drawer from 'primevue/drawer'
import FileUpload, { type FileUploadSelectEvent } from 'primevue/fileupload'
import Message from 'primevue/message'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { useAccountsQuery } from '@/composables/account/useAccountQueries'
import { useWorkspace } from '@/composables/business/useWorkspace'
import { useAppToast } from '@/composables/common/useAppToast'
import { mergeFieldErrors, transactionFieldErrors } from '@/composables/transaction/transaction-form'
import { useCreateTransactionMutation } from '@/composables/transaction/useTransactionMutations'
import { toApiDate } from '@/lib/dates'
import { transactionService } from '@/services/transaction.service'
import { useUiStore } from '@/stores/ui'
import type { Scope } from '@/types/common'
import type { TransactionFormValues } from '@/types/transaction'

import TransactionFields from './TransactionFields.vue'

const route = useRoute()
const ui = useUiStore()
const toast = useAppToast()
const isMobile = useMediaQuery('(max-width: 767px)')
const accountsQuery = useAccountsQuery(false)
const createMut = useCreateTransactionMutation()
const ws = useWorkspace()

const lastAccountId = useLocalStorage<string | null>('clario_last_account', null)

const isBusinessRoute = computed(
  () =>
    route.path.startsWith('/dashboard/business') ||
    route.path.startsWith('/dashboard/projects') ||
    route.path.startsWith('/dashboard/invoices') ||
    route.path.startsWith('/dashboard/subscriptions'),
)

const MAX_FILE_BYTES = 10 * 1024 * 1024
const MAX_FILES = 5

function defaultAccountId(): string | null {
  const active = accountsQuery.data.value ?? []
  if (lastAccountId.value && active.some((a) => a.id === lastAccountId.value)) {
    return lastAccountId.value
  }
  return active[0]?.id ?? null
}

function emptyForm(keep?: Pick<TransactionFormValues, 'kind' | 'accountId' | 'scope'> | null): TransactionFormValues {
  const targetScope: Scope = keep?.scope ?? (isBusinessRoute.value ? 'business' : 'personal')
  return {
    kind: keep?.kind ?? 'expense',
    amount: null,
    transferFee: null,
    accountId: keep?.accountId ?? defaultAccountId(),
    toAccountId: null,
    categoryId: null,
    occurredOn: new Date(),
    scope: targetScope,
    businessId: targetScope === 'business' ? ws.defaultBusinessId.value : null,
    projectId: null,
    description: '',
    contactId: null,
    transferPurpose: 'normal',
  }
}

const form = ref<TransactionFormValues>(emptyForm())
const submitted = ref(false)
const files = ref<File[]>([])
const formError = ref<string | null>(null)
const uploading = ref(false)
let keepOpen = false

const saving = computed(() => createMut.isPending.value || uploading.value)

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
const serverErrors = ref<Record<string, string>>({})
const shownErrors = computed(() => mergeFieldErrors(errors.value, serverErrors.value))
watch(form, () => (serverErrors.value = {}), { deep: true })

function onSelectFiles(event: FileUploadSelectEvent) {
  const picked = (event.files as File[]).filter((f) => f.size <= MAX_FILE_BYTES)
  files.value = [...files.value, ...picked].slice(0, MAX_FILES)
}

function reset(keep: Pick<TransactionFormValues, 'kind' | 'accountId' | 'scope'> | null) {
  form.value = emptyForm(keep)
  submitted.value = false
  files.value = []
  formError.value = null
  serverErrors.value = {}
}

watch(
  () => accountsQuery.data.value,
  () => {
    if (ui.quickAddOpen && !form.value.accountId) {
      form.value.accountId = defaultAccountId()
    }
  },
)

async function submit() {
  submitted.value = true
  if (Object.values(errors.value).some(Boolean) || saving.value) {
    keepOpen = false
    return
  }
  const v = form.value
  formError.value = null
  const isTransfer = v.kind === 'transfer'
  const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : undefined

  try {
    const created = await createMut.mutateAsync({
      idempotencyKey,
      body: {
        kind: v.kind,
        scope: isTransfer ? undefined : v.scope,
        account_id: v.accountId!,
        to_account_id: isTransfer ? v.toAccountId ?? undefined : undefined,
        category_id: isTransfer ? undefined : v.categoryId ?? undefined,
        amount: Math.trunc(v.amount ?? 0),
        transfer_fee: isTransfer ? Math.trunc(v.transferFee ?? 0) : 0,
        occurred_on: v.occurredOn ? toApiDate(v.occurredOn) : toApiDate(new Date()),
        description: v.description.trim(),
        business_id: !isTransfer && v.scope === 'business' ? v.businessId : undefined,
        project_id: !isTransfer ? v.projectId ?? undefined : undefined,
        contact_id: !isTransfer && v.scope === 'business' && v.contactId ? v.contactId : undefined,
        transfer_purpose: isTransfer ? (v.transferPurpose ?? 'normal') : undefined,
      },
    })

    if (files.value.length > 0) {
      uploading.value = true
      try {
        for (const file of files.value) {
          await transactionService.uploadAttachment(created.id, file)
        }
      } catch (uploadErr) {
        toast.warn('Transaksi tersimpan, sebagian lampiran gagal diunggah', uploadErr instanceof Error ? uploadErr.message : undefined)
      } finally {
        uploading.value = false
      }
    }

    lastAccountId.value = v.accountId
    if (keepOpen) reset({ kind: v.kind, accountId: v.accountId, scope: v.scope })
    else ui.quickAddOpen = false
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Gagal mencatat transaksi'
    serverErrors.value = transactionFieldErrors(err)
  } finally {
    keepOpen = false
  }
}

function submitAndNew() {
  keepOpen = true
  void submit()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault()
    submitAndNew()
  }
}

watch(
  () => ui.quickAddOpen,
  (open) => {
    if (open) reset(null)
  },
)

const title = computed(() =>
  form.value.kind === 'income' ? 'Catat pemasukan' : form.value.kind === 'transfer' ? 'Catat transfer' : 'Catat pengeluaran',
)
const container = computed(() => (isMobile.value ? Drawer : Dialog))
const containerProps = computed(() =>
  isMobile.value
    ? { position: 'bottom', header: title.value, pt: { root: { class: 'h-auto max-h-full rounded-t-panel' } } }
    : { modal: true, header: title.value, dismissableMask: true, class: 'w-full max-w-xl' },
)
</script>

<template>
  <component :is="container" v-model:visible="ui.quickAddOpen" v-bind="containerProps">
    <form class="flex flex-col gap-4 pt-1" novalidate @submit.prevent="submit" @keydown="onKeydown">
      <Message v-if="formError" severity="error" size="small">{{ formError }}</Message>

      <TransactionFields v-model="form" id-prefix="qa" :errors="shownErrors" :show-errors="submitted" show-contact show-purpose autofocus-amount />

      <div class="flex flex-col gap-2">
        <FileUpload
          mode="basic"
          :auto="false"
          multiple
          accept="image/jpeg,image/png,image/webp,image/heic,application/pdf"
          :max-file-size="MAX_FILE_BYTES"
          :file-limit="MAX_FILES"
          choose-label="Lampirkan struk"
          invalid-file-size-message="{0}: ukuran melebihi {1}"
          :choose-button-props="{ severity: 'secondary', outlined: true }"
          @select="onSelectFiles"
        >
          <template #chooseicon><PhPaperclip class="size-4" aria-hidden="true" /></template>
        </FileUpload>
        <ul v-if="files.length" class="flex flex-wrap gap-2">
          <li v-for="(f, i) in files" :key="f.name + i" class="flex items-center gap-1 rounded-full border border-border py-0.5 pl-3 pr-1 text-caption">
            <span class="max-w-40 truncate">{{ f.name }}</span>
            <Button text rounded size="small" severity="secondary" :aria-label="`Hapus ${f.name}`" @click="files.splice(i, 1)">
              <template #icon><PhX class="size-3.5" aria-hidden="true" /></template>
            </Button>
          </li>
        </ul>
      </div>

      <div class="mt-1 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <span class="hidden text-caption text-tertiary sm:inline">Ctrl+Enter simpan & buat lagi</span>
        <div class="ml-auto flex gap-2.5">
          <Button label="Simpan & buat lagi" severity="secondary" outlined :loading="saving" @click="submitAndNew" />
          <Button type="submit" label="Simpan" :loading="saving" />
        </div>
      </div>
    </form>
  </component>
</template>
