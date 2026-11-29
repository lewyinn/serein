<script setup lang="ts">
import AutoComplete, { type AutoCompleteOptionSelectEvent } from 'primevue/autocomplete'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Textarea from 'primevue/textarea'
import { computed, shallowRef } from 'vue'

import ContactSelect from '@/components/domain/contact/ContactSelect.vue'
import { useCustomerProfilesQuery } from '@/composables/invoice/useInvoiceQueries'
import type { Contact } from '@/types/bizops'
import type { CustomerProfile } from '@/types/invoice'

const customer = defineModel<CustomerProfile>({ required: true })
/** Kontak klien terpilih; hanya dipakai bila `withContact` aktif. */
const contactId = defineModel<string | null>('contactId', { default: null })
const props = withDefaults(defineProps<{ errors?: Record<string, string | undefined>; withContact?: boolean }>(), {
  errors: () => ({}),
  withContact: false,
})
const emit = defineEmits<{ contactPicked: [contact: Contact] }>()

/** Memilih kontak mengisi snapshot pelanggan: PIC masuk ke kolom Perusahaan. */
function onContact(c: Contact | null) {
  if (!c) return
  customer.value = { name: c.name, company: c.pic_name, address: c.address, email: c.email, phone: c.phone, npwp: c.tax_id }
  emit('contactPicked', c)
}

function set<K extends keyof CustomerProfile>(key: K, v: CustomerProfile[K]) {
  customer.value = { ...customer.value, [key]: v }
}

const query = shallowRef('')
const profilesQuery = useCustomerProfilesQuery(query)
const suggestions = computed(() => profilesQuery.data.value ?? [])
function onSelect(event: AutoCompleteOptionSelectEvent) {
  const picked = event.value as CustomerProfile
  customer.value = {
    name: picked.name ?? '',
    company: picked.company ?? '',
    address: picked.address ?? '',
    email: picked.email ?? '',
    phone: picked.phone ?? '',
    npwp: picked.npwp ?? '',
  }
}
function optionSubtitle(option: CustomerProfile): string {
  return [option.company, option.email, option.phone].filter(Boolean).join(' · ')
}
const err = (k: string) => props.errors[`customer.${k}`]
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="withContact" class="flex flex-col gap-1">
      <label for="cus-contact" class="text-label text-secondary">Kontak klien (opsional)</label>
      <ContactSelect v-model="contactId" kind="client" input-id="cus-contact" placeholder="Pilih dari Klien & Vendor" @pick="onContact" />
      <small class="text-caption text-tertiary">Memilih kontak mengisi data pelanggan di bawah. Isiannya tetap bisa diubah.</small>
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <div class="flex min-w-0 flex-col gap-1">
        <label for="cus-name" class="text-label text-secondary">Nama pelanggan</label>
        <AutoComplete
          :model-value="customer.name"
          input-id="cus-name"
          :suggestions="suggestions"
          option-label="name"
          placeholder="Ketik atau pilih klien sebelumnya"
          fluid
          dropdown
          complete-on-focus
          :invalid="!!err('name')"
          @update:model-value="typeof $event === 'string' && set('name', $event)"
          @complete="query = $event.query"
          @option-select="onSelect"
        >
          <template #option="{ option }">
            <div class="flex min-w-0 flex-col">
              <span class="truncate font-medium text-ink">{{ option.name }}</span>
              <span v-if="optionSubtitle(option)" class="truncate text-caption text-tertiary">{{ optionSubtitle(option) }}</span>
            </div>
          </template>
          <template #empty>
            <span class="text-caption text-tertiary">Belum ada data klien yang cocok. Ketik nama baru untuk membuat data klien.</span>
          </template>
        </AutoComplete>
        <small class="text-caption text-tertiary">Memilih saran klien otomatis mengisi perusahaan, alamat, kontak, dan NPWP.</small>
        <Message v-if="err('name')" severity="error" size="small" variant="simple">{{ err('name') }}</Message>
      </div>
      <div class="flex min-w-0 flex-col gap-1">
        <label for="cus-company" class="text-label text-secondary">Perusahaan</label>
        <InputText id="cus-company" :model-value="customer.company" autocomplete="organization" fluid @update:model-value="set('company', $event ?? '')" />
      </div>
    </div>
    <div class="flex flex-col gap-1">
      <label for="cus-address" class="text-label text-secondary">Alamat</label>
      <Textarea id="cus-address" :model-value="customer.address" autocomplete="street-address" rows="2" auto-resize fluid @update:model-value="set('address', $event)" />
    </div>
    <div class="grid gap-4 sm:grid-cols-3">
      <div class="flex min-w-0 flex-col gap-1">
        <label for="cus-email" class="text-label text-secondary">Email</label>
        <InputText id="cus-email" :model-value="customer.email" type="email" autocomplete="email" fluid :invalid="!!err('email')" @update:model-value="set('email', $event ?? '')" />
        <Message v-if="err('email')" severity="error" size="small" variant="simple">{{ err('email') }}</Message>
      </div>
      <div class="flex min-w-0 flex-col gap-1">
        <label for="cus-phone" class="text-label text-secondary">Telepon</label>
        <InputText id="cus-phone" :model-value="customer.phone" type="tel" autocomplete="tel" fluid @update:model-value="set('phone', $event ?? '')" />
      </div>
      <div class="flex min-w-0 flex-col gap-1">
        <label for="cus-npwp" class="text-label text-secondary">NPWP</label>
        <InputText id="cus-npwp" :model-value="customer.npwp" fluid @update:model-value="set('npwp', $event ?? '')" />
      </div>
    </div>
  </div>
</template>
