<script setup lang="ts">
import Select from 'primevue/select'

import { useBusinessOptions } from '@/composables/business/useBusinessQueries'

/** Pilihan bisnis aktif (bukan diarsipkan), menggantikan input nama bisnis bebas. */
const model = defineModel<string | null>({ default: null })
withDefaults(
  defineProps<{ inputId?: string; placeholder?: string; invalid?: boolean; showClear?: boolean; size?: 'small' | 'large' }>(),
  { inputId: undefined, placeholder: 'Pilih bisnis', invalid: false, showClear: false, size: undefined },
)

const { options, query } = useBusinessOptions()
</script>

<template>
  <Select
    v-model="model"
    :input-id="inputId"
    :options="options"
    option-label="label"
    option-value="value"
    :placeholder="placeholder"
    :loading="query.isLoading.value"
    :invalid="invalid"
    :show-clear="showClear"
    :size="size"
    empty-message="Belum ada bisnis. Buat di menu Kelola Bisnis."
    fluid
  >
    <template #value="{ value, placeholder: ph }">
      <span v-if="value && options.find((o) => o.value === value)" class="flex min-w-0 items-center gap-2">
        <span
          class="size-2.5 shrink-0 rounded-full bg-accent"
          :style="options.find((o) => o.value === value)?.color ? { backgroundColor: options.find((o) => o.value === value)!.color } : undefined"
          aria-hidden="true"
        />
        <span class="truncate">{{ options.find((o) => o.value === value)?.label }}</span>
      </span>
      <span v-else class="text-tertiary">{{ ph }}</span>
    </template>
    <template #option="{ option }">
      <span class="flex min-w-0 items-center gap-2">
        <span class="size-2.5 shrink-0 rounded-full bg-accent" :style="option.color ? { backgroundColor: option.color } : undefined" aria-hidden="true" />
        <span class="truncate">{{ option.label }}</span>
      </span>
    </template>
  </Select>
</template>
