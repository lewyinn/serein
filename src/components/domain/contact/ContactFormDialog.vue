<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import SelectButton from 'primevue/selectbutton'
import Textarea from 'primevue/textarea'
import ToggleSwitch from 'primevue/toggleswitch'
import { computed, ref, watch } from 'vue'

import BusinessSelect from '@/components/domain/business/BusinessSelect.vue'
import { useSaveContactMutation } from '@/composables/bizops/useBizOpsMutations'
import { useWorkspace } from '@/composables/business/useWorkspace'
import type { Contact, ContactKind } from '@/types/bizops'

/** `contact` null = tutup, 'new' = buat baru, objek = ubah. */
const props = withDefaults(defineProps<{ contact: Contact | 'new' | null; defaultKind?: ContactKind }>(), { defaultKind: 'client' })
const emit = defineEmits<{ close: []; saved: [contact: Contact] }>()

const saveMut = useSaveContactMutation()
const ws = useWorkspace()

const kindOptions = [
  { label: 'Klien', value: 'client' },
  { label: 'Vendor', value: 'vendor' },
  { label: 'Keduanya', value: 'both' },
]

interface FormState {
  kind: ContactKind
  businessId: string | null
  name: string
  picName: string
  email: string
  phone: string
  address: string
  taxId: string
  dueDays: number | null
  notes: string
  archived: boolean
}

function emptyForm(): FormState {
  return {
    kind: props.defaultKind,
    businessId: ws.activeBusiness.value?.id ?? null,
    name: '',
    picName: '',
    email: '',
    phone: '',
    address: '',
    taxId: '',
    dueDays: 14,
    notes: '',
    archived: false,
  }
}

const form = ref<FormState>(emptyForm())
const submitted = ref(false)
const formError = ref<string | null>(null)
const editing = computed(() => (props.contact && props.contact !== 'new' ? props.contact : null))

watch(
  () => props.contact,
  (c) => {
    submitted.value = false
    formError.value = null
    if (!c) return
    form.value =
      c === 'new'
        ? emptyForm()
        : {
            kind: c.kind,
            businessId: c.business_id,
            name: c.name,
            picName: c.pic_name,
            email: c.email,
            phone: c.phone,
            address: c.address,
            taxId: c.tax_id,
            dueDays: c.default_due_days,
            notes: c.notes,
            archived: !!c.archived_at,
          }
  },
  { immediate: true },
)

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const errors = computed(() => {
  const v = form.value
  return {
    name: v.name.trim() && v.name.trim().length <= 150 ? null : 'Nama wajib diisi (maks 150 karakter)',
    email: !v.email.trim() || EMAIL.test(v.email.trim()) ? null : 'Format email tidak valid',
    dueDays: v.dueDays === null || (v.dueDays >= 0 && v.dueDays <= 365) ? null : 'Isi 0–365 hari',
  }
})
const show = (key: keyof typeof errors.value) => (submitted.value ? errors.value[key] : null)

async function submit() {
  submitted.value = true
  if (Object.values(errors.value).some(Boolean) || saveMut.isPending.value) return
  const v = form.value
  try {
    const saved = await saveMut.mutateAsync({
      id: editing.value?.id,
      body: {
        business_id: v.businessId,
        kind: v.kind,
        name: v.name.trim(),
        pic_name: v.picName.trim(),
        email: v.email.trim(),
        phone: v.phone.trim(),
        address: v.address.trim(),
        tax_id: v.taxId.trim(),
        default_due_days: v.dueDays ?? 0,
        notes: v.notes.trim(),
        archived: v.archived,
      },
    })
    emit('saved', saved)
    emit('close')
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Gagal menyimpan kontak'
  }
}
</script>

<template>
  <Dialog
    :visible="!!contact"
    modal
    dismissable-mask
    :header="editing ? 'Ubah kontak' : 'Kontak baru'"
    class="w-full max-w-2xl"
    @update:visible="!$event && emit('close')"
  >
    <form class="flex flex-col gap-5 pt-1" novalidate @submit.prevent="submit">
      <Message v-if="formError" severity="error" size="small">{{ formError }}</Message>

      <div class="flex flex-col gap-1.5">
        <span id="ct-kind" class="text-label text-secondary">Jenis</span>
        <SelectButton
          v-model="form.kind"
          :options="kindOptions"
          option-label="label"
          option-value="value"
          :allow-empty="false"
          aria-labelledby="ct-kind"
          class="w-full"
          :pt="{ pcToggleButton: { root: { class: 'flex-1' } } }"
        />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex min-w-0 flex-col gap-1.5">
          <label for="ct-name" class="text-label text-secondary">Nama</label>
          <InputText id="ct-name" v-model="form.name" maxlength="150" placeholder="mis. PT Maju Jaya" autocomplete="organization" autofocus fluid :invalid="!!show('name')" />
          <Message v-if="show('name')" severity="error" size="small" variant="simple">{{ show('name') }}</Message>
        </div>
        <div class="flex min-w-0 flex-col gap-1.5">
          <label for="ct-pic" class="text-label text-secondary">PIC (opsional)</label>
          <InputText id="ct-pic" v-model="form.picName" maxlength="120" placeholder="Nama orang yang dihubungi" autocomplete="name" fluid />
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex min-w-0 flex-col gap-1.5">
          <label for="ct-email" class="text-label text-secondary">Email</label>
          <InputText id="ct-email" v-model="form.email" type="email" maxlength="190" autocomplete="email" fluid :invalid="!!show('email')" />
          <Message v-if="show('email')" severity="error" size="small" variant="simple">{{ show('email') }}</Message>
        </div>
        <div class="flex min-w-0 flex-col gap-1.5">
          <label for="ct-phone" class="text-label text-secondary">Telepon</label>
          <InputText id="ct-phone" v-model="form.phone" type="tel" maxlength="50" autocomplete="tel" fluid />
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="ct-address" class="text-label text-secondary">Alamat</label>
        <Textarea id="ct-address" v-model="form.address" rows="2" auto-resize autocomplete="street-address" fluid />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex min-w-0 flex-col gap-1.5">
          <label for="ct-npwp" class="text-label text-secondary">NPWP (opsional)</label>
          <InputText id="ct-npwp" v-model="form.taxId" maxlength="64" class="font-mono" fluid />
        </div>
        <div class="flex min-w-0 flex-col gap-1.5">
          <label for="ct-due" class="text-label text-secondary">Jatuh tempo default</label>
          <InputNumber v-model="form.dueDays" input-id="ct-due" :min="0" :max="365" suffix=" hari" input-class="num" fluid :invalid="!!show('dueDays')" />
          <Message v-if="show('dueDays')" severity="error" size="small" variant="simple">{{ show('dueDays') }}</Message>
          <small class="text-caption text-tertiary">Dipakai saat kontak ini dipilih di invoice baru.</small>
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="ct-business" class="text-label text-secondary">Bisnis</label>
        <BusinessSelect v-model="form.businessId" input-id="ct-business" placeholder="Semua bisnis" show-clear />
        <small class="text-caption text-tertiary">Kosongkan bila kontak ini dipakai di semua bisnis.</small>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="ct-notes" class="text-label text-secondary">Catatan (opsional)</label>
        <Textarea id="ct-notes" v-model="form.notes" rows="2" auto-resize fluid />
      </div>

      <label v-if="editing" class="flex items-center gap-2 text-label text-secondary">
        <ToggleSwitch v-model="form.archived" input-id="ct-archived" />
        Arsipkan kontak (tidak muncul di pilihan, riwayat tetap ada)
      </label>

      <div class="mt-1 flex justify-end gap-2.5 border-t border-border pt-4">
        <Button label="Batal" severity="secondary" outlined :disabled="saveMut.isPending.value" @click="emit('close')" />
        <Button type="submit" :label="editing ? 'Simpan' : 'Tambah kontak'" :loading="saveMut.isPending.value" />
      </div>
    </form>
  </Dialog>
</template>
