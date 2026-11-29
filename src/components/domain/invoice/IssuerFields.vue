<script setup lang="ts">
import { PhImage, PhPlus, PhTrash, PhX } from '@phosphor-icons/vue'
import AutoComplete, { type AutoCompleteOptionSelectEvent } from 'primevue/autocomplete'
import Button from 'primevue/button'
import FileUpload, { type FileUploadSelectEvent } from 'primevue/fileupload'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import { computed, onUnmounted, ref, watch } from 'vue'

import { useAppToast } from '@/composables/common/useAppToast'
import { useIssuerProfilesQuery } from '@/composables/invoice/useInvoiceQueries'
import { invoiceService } from '@/services/invoice.service'
import { transactionService } from '@/services/transaction.service'
import type { BankAccount, IssuerProfile } from '@/types/invoice'

const issuer = defineModel<IssuerProfile>({ required: true })
const props = withDefaults(defineProps<{ errors?: Record<string, string | undefined> }>(), { errors: () => ({}) })

const toast = useAppToast()

function set<K extends keyof IssuerProfile>(key: K, v: IssuerProfile[K]) {
  issuer.value = { ...issuer.value, [key]: v }
}

const query = ref('')
const profilesQuery = useIssuerProfilesQuery(query)
const suggestions = computed(() => profilesQuery.data.value ?? [])
function onSelect(event: AutoCompleteOptionSelectEvent) {
  const p = event.value as IssuerProfile
  issuer.value = { ...issuer.value, ...p, bank_accounts: [...(p.bank_accounts ?? [])] }
}

const banks = computed(() => issuer.value?.bank_accounts ?? [])
function setBank(idx: number, key: keyof BankAccount, v: string) {
  set('bank_accounts', banks.value.map((b, i) => (i === idx ? { ...b, [key]: v } : b)))
}
function addBank() {
  set('bank_accounts', [...banks.value, { bank: '', number: '', holder: issuer.value.business_name ?? '' }])
}
function removeBank(idx: number) {
  set('bank_accounts', banks.value.filter((_, i) => i !== idx))
}

const logoSrc = ref<string | null>(null)
const blobUrls: string[] = []
onUnmounted(() => {
  blobUrls.forEach((url) => URL.revokeObjectURL(url))
})

watch(
  () => issuer.value?.logo_attachment_id,
  async (val) => {
    if (!val) {
      logoSrc.value = null
      return
    }
    if (val.startsWith('data:') || val.startsWith('blob:') || val.startsWith('http') || val.startsWith('/')) {
      logoSrc.value = val
      return
    }
    try {
      const url = await transactionService.fetchContentBlobUrl(`v1/attachments/${val}/content`)
      blobUrls.push(url)
      logoSrc.value = url
    } catch {
      logoSrc.value = null
    }
  },
  { immediate: true },
)

const logoUrl = computed(() => logoSrc.value)
async function onLogo(event: FileUploadSelectEvent) {
  const file = (event.files as File[])[0]
  if (!file) return
  try {
    const att = await invoiceService.uploadLogo(file)
    set('logo_attachment_id', att.id)
    toast.success('Logo diunggah')
  } catch (err) {
    toast.error('Gagal mengunggah logo', err instanceof Error ? err.message : undefined)
  }
}
const err = (k: string) => props.errors[`issuer.${k}`]
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-start gap-4">
      <div class="flex min-w-0 flex-1 basis-64 flex-col gap-1">
        <label for="iss-name" class="text-label text-secondary">Nama bisnis</label>
        <AutoComplete
          :model-value="issuer.business_name"
          input-id="iss-name"
          :suggestions="suggestions"
          option-label="business_name"
          placeholder="mis. Studio Rapi"
          fluid
          complete-on-focus
          :invalid="!!err('business_name')"
          @update:model-value="typeof $event === 'string' && set('business_name', $event)"
          @complete="query = $event.query"
          @option-select="onSelect"
        >
          <template #option="{ option }">
            <div class="flex flex-col">
              <span>{{ option.business_name }}</span>
              <span v-if="option.email || option.address" class="text-caption text-tertiary">{{ option.email || option.address }}</span>
            </div>
          </template>
        </AutoComplete>
      </div>
      <div class="flex flex-col gap-1">
        <span class="text-label text-secondary">Logo</span>
        <div class="flex items-center gap-2">
          <div v-if="logoUrl" class="flex h-10 items-center rounded-control bg-paper px-2">
            <img :src="logoUrl" alt="Logo bisnis" class="h-8 w-auto max-w-24 object-contain" />
          </div>
          <FileUpload
            mode="basic"
            auto
            custom-upload
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            :max-file-size="2 * 1024 * 1024"
            :choose-label="logoUrl ? 'Ganti' : 'Unggah'"
            invalid-file-size-message="{0}: maksimal {1}"
            @select="onLogo"
          >
            <template #chooseicon><PhImage class="size-4" aria-hidden="true" /></template>
          </FileUpload>
          <Button v-if="issuer.logo_attachment_id" text rounded size="small" severity="secondary" aria-label="Hapus logo" @click="set('logo_attachment_id', null)">
            <template #icon><PhX class="size-4" aria-hidden="true" /></template>
          </Button>
        </div>
      </div>
    </div>

    <div class="flex flex-col gap-1">
      <label for="iss-address" class="text-label text-secondary">Alamat</label>
      <Textarea id="iss-address" :model-value="issuer.address" rows="2" auto-resize fluid @update:model-value="set('address', $event)" />
    </div>
    <div class="grid gap-4 sm:grid-cols-3">
      <div class="flex min-w-0 flex-col gap-1">
        <label for="iss-email" class="text-label text-secondary">Email</label>
        <InputText id="iss-email" :model-value="issuer.email" type="email" fluid :invalid="!!err('email')" @update:model-value="set('email', $event ?? '')" />
      </div>
      <div class="flex min-w-0 flex-col gap-1">
        <label for="iss-phone" class="text-label text-secondary">Telepon</label>
        <InputText id="iss-phone" :model-value="issuer.phone" type="tel" fluid @update:model-value="set('phone', $event ?? '')" />
      </div>
      <div class="flex min-w-0 flex-col gap-1">
        <label for="iss-npwp" class="text-label text-secondary">NPWP</label>
        <InputText id="iss-npwp" :model-value="issuer.npwp" fluid @update:model-value="set('npwp', $event ?? '')" />
      </div>
    </div>

    <div class="flex flex-col gap-2">
      <span class="text-label text-secondary">Rekening pembayaran</span>
      <ul v-if="banks.length" class="flex flex-col gap-2">
        <li v-for="(b, idx) in banks" :key="idx" class="grid grid-cols-12 items-center gap-2">
          <InputText :model-value="b.bank" placeholder="Bank" size="small" class="col-span-4 sm:col-span-3" :aria-label="`Bank ${idx + 1}`" @update:model-value="setBank(idx, 'bank', $event ?? '')" />
          <InputText :model-value="b.number" placeholder="Nomor rekening" size="small" class="col-span-7 sm:col-span-4" :aria-label="`Nomor rekening ${idx + 1}`" @update:model-value="setBank(idx, 'number', $event ?? '')" />
          <InputText :model-value="b.holder" placeholder="Atas nama" size="small" class="col-span-11 sm:col-span-4" :aria-label="`Atas nama ${idx + 1}`" @update:model-value="setBank(idx, 'holder', $event ?? '')" />
          <Button text rounded size="small" severity="secondary" class="col-span-1 justify-self-end" :aria-label="`Hapus rekening ${idx + 1}`" @click="removeBank(idx)">
            <template #icon><PhTrash class="size-4" aria-hidden="true" /></template>
          </Button>
        </li>
      </ul>
      <Button label="Tambah rekening" text size="small" class="self-start" @click="addBank">
        <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
      </Button>
    </div>
  </div>
</template>
