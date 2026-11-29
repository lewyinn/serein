<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import SelectButton from 'primevue/selectbutton'
import Textarea from 'primevue/textarea'
import { computed, ref, watch } from 'vue'

import BusinessSelect from '@/components/domain/business/BusinessSelect.vue'
import ContactSelect from '@/components/domain/contact/ContactSelect.vue'
import { useContactOptions } from '@/composables/bizops/useBizOpsQueries'
import { useWorkspace } from '@/composables/business/useWorkspace'
import { useAppToast } from '@/composables/common/useAppToast'
import { useCreateProjectMutation, useUpdateProjectMutation } from '@/composables/project/useProjectMutations'
import type { Project, ProjectForm } from '@/types/project'

const props = defineProps<{ visible: boolean; project: Project | null }>()
const emit = defineEmits<{ 'update:visible': [value: boolean]; saved: [project: Project] }>()

const toast = useAppToast()
const createMut = useCreateProjectMutation()
const updateMut = useUpdateProjectMutation()

const ws = useWorkspace()

const statusOptions = [
  { label: 'Aktif', value: 'active' },
  { label: 'Selesai', value: 'completed' },
  { label: 'Arsip', value: 'archived' },
]

const blankForm = (): ProjectForm => ({
  name: '', clientName: '', businessId: ws.defaultBusinessId.value, status: 'active', contractValue: null, notes: '', contactId: null,
})
const form = ref<ProjectForm>(blankForm())
const { contacts } = useContactOptions('client')

// Memilih klien dari direktori mengisi nama klien, kecuali sudah diketik manual.
watch(
  () => form.value.contactId,
  (id, prevId) => {
    const pick = contacts.value.find((c) => c.id === id)
    if (!pick) return
    const prevName = contacts.value.find((c) => c.id === prevId)?.name
    const current = form.value.clientName.trim()
    if (!current || current === prevName) form.value.clientName = pick.name
  },
)
const submitted = ref(false)
const errors = computed(() => ({
  name: form.value.name?.trim() && form.value.name.trim().length <= 150 ? undefined : 'Nama project wajib diisi (maks 150 karakter)',
  contractValue: form.value.contractValue === null || form.value.contractValue >= 0 ? undefined : 'Nilai kontrak tidak boleh negatif',
}))

const formError = ref<string | null>(null)
const isEdit = computed(() => !!props.project)
const saving = computed(() => createMut.isPending.value || updateMut.isPending.value)
const show = (msg: string | undefined) => (submitted.value ? msg : undefined)

watch(
  () => props.visible,
  (open) => {
    if (!open) return
    formError.value = null
    submitted.value = false
    const p = props.project
    form.value = p
      ? {
          name: p.name,
          clientName: p.client_name ?? '',
          businessId: p.business_id ?? null,
          status: p.status,
          contractValue: p.contract_value,
          notes: p.notes ?? '',
          contactId: p.contact_id ?? null,
        }
      : blankForm()
  },
  { immediate: true },
)

async function submit() {
  submitted.value = true
  if (errors.value.name || errors.value.contractValue) return
  const v = form.value
  formError.value = null
  const contract = v.contractValue !== null ? Math.trunc(v.contractValue) : undefined

  try {
    const saved = props.project
      ? await updateMut.mutateAsync({
          id: props.project.id,
          body: {
            name: v.name.trim(),
            client_name: v.clientName.trim(),
            business_id: v.businessId ?? undefined,
            clear_business_id: !!props.project.business_id && !v.businessId ? true : undefined,
            status: v.status,
            contract_value: contract,
            clear_contract_value: props.project.contract_value !== null && contract === undefined ? true : undefined,
            notes: v.notes.trim(),
            contact_id: v.contactId ?? (props.project.contact_id ? '' : undefined),
          },
        })
      : await createMut.mutateAsync({
          name: v.name.trim(),
          client_name: v.clientName.trim(),
          business_id: v.businessId ?? undefined,
          status: v.status,
          contract_value: contract,
          notes: v.notes.trim(),
          contact_id: v.contactId ?? undefined,
        })
    if (props.project) toast.success('Project diperbarui')
    emit('saved', saved)
    emit('update:visible', false)
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Gagal menyimpan project'
  }
}
</script>

<template>
  <Dialog :visible="visible" modal dismissable-mask :header="isEdit ? 'Ubah project' : 'Project baru'" class="w-full max-w-lg" @update:visible="emit('update:visible', $event)">
    <form class="flex flex-col gap-4" novalidate @submit.prevent="submit">
      <Message v-if="formError" severity="error" size="small">{{ formError }}</Message>

      <div class="flex flex-col gap-1">
        <label for="pf-name" class="text-label text-secondary">Nama project</label>
        <InputText id="pf-name" v-model="form.name" placeholder="mis. Redesain situs Toko Rapi" autofocus fluid :invalid="!!show(errors.name)" />
        <Message v-if="show(errors.name)" severity="error" size="small" variant="simple">{{ show(errors.name) }}</Message>
      </div>

      <div class="flex flex-col gap-1">
        <label for="pf-contact" class="text-label text-secondary">Klien dari direktori (opsional)</label>
        <ContactSelect v-model="form.contactId" input-id="pf-contact" kind="client" placeholder="Tanpa kontak" />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex min-w-0 flex-col gap-1">
          <label for="pf-client" class="text-label text-secondary">Nama klien</label>
          <InputText id="pf-client" v-model="form.clientName" placeholder="mis. PT Toko Rapi" fluid />
        </div>
        <div class="flex min-w-0 flex-col gap-1">
          <label for="pf-business" class="text-label text-secondary">Bisnis (opsional)</label>
          <BusinessSelect v-model="form.businessId" input-id="pf-business" placeholder="Bisnis yang menagih" show-clear />
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex min-w-0 flex-col gap-1">
          <label for="pf-contract" class="text-label text-secondary">Nilai kontrak (opsional)</label>
          <InputNumber v-model="form.contractValue" input-id="pf-contract" locale="id-ID" prefix="Rp " :max-fraction-digits="0" :min="0" input-class="num" fluid :invalid="!!show(errors.contractValue)" />
          <Message v-if="show(errors.contractValue)" severity="error" size="small" variant="simple">{{ show(errors.contractValue) }}</Message>
        </div>
        <div class="flex min-w-0 flex-col gap-1">
          <span id="pf-status" class="text-label text-secondary">Status</span>
          <SelectButton v-model="form.status" :options="statusOptions" option-label="label" option-value="value" :allow-empty="false" aria-labelledby="pf-status" size="small" />
        </div>
      </div>

      <div class="flex flex-col gap-1">
        <label for="pf-notes" class="text-label text-secondary">Catatan</label>
        <Textarea id="pf-notes" v-model="form.notes" rows="3" auto-resize fluid />
      </div>

      <div class="flex justify-end gap-2 border-t border-border pt-4">
        <Button label="Batal" severity="secondary" outlined :disabled="saving" @click="emit('update:visible', false)" />
        <Button type="submit" :label="isEdit ? 'Simpan' : 'Buat project'" :loading="saving" />
      </div>
    </form>
  </Dialog>
</template>
