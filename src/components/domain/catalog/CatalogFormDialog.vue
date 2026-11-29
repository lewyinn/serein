<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Textarea from 'primevue/textarea'
import { computed, ref, watch } from 'vue'

import BusinessSelect from '@/components/domain/business/BusinessSelect.vue'
import { useSaveCatalogMutation } from '@/composables/bizops/useBizOpsMutations'
import { useWorkspace } from '@/composables/business/useWorkspace'
import type { CatalogService } from '@/types/bizops'

/** `item` null = tutup, 'new' = buat baru, objek = ubah. */
const props = defineProps<{ item: CatalogService | 'new' | null }>()
const emit = defineEmits<{ close: []; saved: [item: CatalogService] }>()

const saveMut = useSaveCatalogMutation()
const ws = useWorkspace()

interface FormState {
  businessId: string | null
  code: string
  name: string
  description: string
  unit: string
  unitPrice: number | null
}

const form = ref<FormState>({ businessId: null, code: '', name: '', description: '', unit: '', unitPrice: null })
const submitted = ref(false)
const formError = ref<string | null>(null)
const editing = computed(() => (props.item && props.item !== 'new' ? props.item : null))

watch(
  () => props.item,
  (it) => {
    submitted.value = false
    formError.value = null
    if (!it) return
    form.value =
      it === 'new'
        ? { businessId: ws.kind.value === 'business' ? ws.businessId.value : null, code: '', name: '', description: '', unit: '', unitPrice: null }
        : { businessId: it.business_id, code: it.code, name: it.name, description: it.description, unit: it.unit, unitPrice: it.unit_price }
  },
  { immediate: true },
)

const errors = computed(() => {
  const v = form.value
  return {
    name: v.name.trim() && v.name.trim().length <= 150 ? null : 'Nama layanan wajib diisi (maks 150 karakter)',
    code: v.code.trim().length <= 32 ? null : 'Kode maksimal 32 karakter',
    unit: v.unit.trim().length <= 40 ? null : 'Satuan maksimal 40 karakter',
    unitPrice: v.unitPrice !== null && v.unitPrice >= 0 ? null : 'Isi harga satuan',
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
        code: v.code.trim().toUpperCase(),
        name: v.name.trim(),
        description: v.description.trim(),
        unit: v.unit.trim(),
        unit_price: Math.trunc(v.unitPrice ?? 0),
        archived: editing.value ? !!editing.value.archived_at : false,
      },
    })
    emit('saved', saved)
    emit('close')
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Gagal menyimpan layanan'
  }
}
</script>

<template>
  <Dialog
    :visible="!!item"
    modal
    dismissable-mask
    :header="editing ? 'Ubah layanan' : 'Layanan baru'"
    class="w-full max-w-lg"
    @update:visible="!$event && emit('close')"
  >
    <form class="flex flex-col gap-5 pt-1" novalidate @submit.prevent="submit">
      <Message v-if="formError" severity="error" size="small">{{ formError }}</Message>

      <div class="grid gap-4 sm:grid-cols-3">
        <div class="flex flex-col gap-1.5 sm:col-span-2">
          <label for="cat-name" class="text-label text-secondary">Nama layanan</label>
          <InputText id="cat-name" v-model="form.name" maxlength="150" placeholder="mis. Desain landing page" autofocus fluid :invalid="!!show('name')" />
          <Message v-if="show('name')" severity="error" size="small" variant="simple">{{ show('name') }}</Message>
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="cat-code" class="text-label text-secondary">Kode (opsional)</label>
          <InputText id="cat-code" v-model="form.code" maxlength="32" placeholder="DSN-01" class="font-mono uppercase" fluid :invalid="!!show('code')" />
          <Message v-if="show('code')" severity="error" size="small" variant="simple">{{ show('code') }}</Message>
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="cat-desc" class="text-label text-secondary">Deskripsi (opsional)</label>
        <Textarea id="cat-desc" v-model="form.description" rows="2" auto-resize fluid placeholder="Ikut tertulis di baris invoice atau quotation" />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex min-w-0 flex-col gap-1.5">
          <label for="cat-price" class="text-label text-secondary">Harga satuan</label>
          <InputNumber
            v-model="form.unitPrice"
            input-id="cat-price"
            locale="id-ID"
            prefix="Rp "
            :min="0"
            :max-fraction-digits="0"
            placeholder="Rp 0"
            input-class="num"
            fluid
            :invalid="!!show('unitPrice')"
          />
          <Message v-if="show('unitPrice')" severity="error" size="small" variant="simple">{{ show('unitPrice') }}</Message>
        </div>
        <div class="flex min-w-0 flex-col gap-1.5">
          <label for="cat-unit" class="text-label text-secondary">Satuan</label>
          <InputText id="cat-unit" v-model="form.unit" maxlength="40" placeholder="paket, jam, halaman" fluid :invalid="!!show('unit')" />
          <Message v-if="show('unit')" severity="error" size="small" variant="simple">{{ show('unit') }}</Message>
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="cat-business" class="text-label text-secondary">Bisnis</label>
        <BusinessSelect v-model="form.businessId" input-id="cat-business" placeholder="Semua bisnis" show-clear />
        <small class="text-caption text-tertiary">Kosongkan agar layanan bisa dipakai di semua bisnis.</small>
      </div>

      <div class="mt-1 flex justify-end gap-2.5 border-t border-border pt-4">
        <Button label="Batal" severity="secondary" outlined :disabled="saveMut.isPending.value" @click="emit('close')" />
        <Button type="submit" :label="editing ? 'Simpan' : 'Tambah layanan'" :loading="saveMut.isPending.value" />
      </div>
    </form>
  </Dialog>
</template>
