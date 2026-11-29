<script setup lang="ts">
import Select from 'primevue/select'

import { useContactOptions } from '@/composables/bizops/useBizOpsQueries'
import type { Contact } from '@/types/bizops'

/** Pilihan kontak klien/vendor pada workspace aktif. Kosongkan untuk tanpa kontak. */
const model = defineModel<string | null>({ default: null })
const props = withDefaults(
  defineProps<{ kind?: 'client' | 'vendor'; inputId?: string; placeholder?: string; invalid?: boolean }>(),
  { kind: undefined, inputId: undefined, placeholder: 'Pilih kontak', invalid: false },
)
/** `pick` membawa data kontak lengkap (null saat dikosongkan) untuk mengisi form lain. */
const emit = defineEmits<{ pick: [contact: Contact | null] }>()

const { options, query, contacts } = useContactOptions(() => props.kind)

function onChange(id: string | null) {
  model.value = id ?? null
  emit('pick', id ? (contacts.value.find((c) => c.id === id) ?? null) : null)
}
</script>

<template>
  <Select
    :model-value="model"
    :input-id="inputId"
    :options="options"
    option-label="label"
    option-value="value"
    :placeholder="placeholder"
    :loading="query.isLoading.value"
    :invalid="invalid"
    filter
    show-clear
    empty-message="Belum ada kontak. Tambahkan di menu Klien & Vendor."
    empty-filter-message="Kontak tidak ditemukan"
    fluid
    @update:model-value="onChange"
  >
    <template #option="{ option }">
      <span class="flex min-w-0 flex-col">
        <span class="truncate">{{ option.label }}</span>
        <span v-if="option.hint" class="truncate text-xs text-tertiary">{{ option.hint }}</span>
      </span>
    </template>
  </Select>
</template>
