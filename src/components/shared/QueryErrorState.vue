<script setup lang="ts">
import Button from 'primevue/button'
import Message from 'primevue/message'
import { computed } from 'vue'

const props = withDefaults(defineProps<{ error: unknown; title?: string; retrying?: boolean }>(), {
  title: 'Gagal memuat data',
  retrying: false,
})
const emit = defineEmits<{ retry: [] }>()

const message = computed(() => {
  if (props.error instanceof Error) return props.error.message
  return 'Terjadi kesalahan. Coba lagi beberapa saat.'
})
</script>

<template>
  <Message severity="error">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-col">
        <span class="font-semibold">{{ title }}</span>
        <span class="text-label">{{ message }}</span>
      </div>
      <Button label="Coba lagi" size="small" severity="secondary" outlined :loading="retrying" @click="emit('retry')" />
    </div>
  </Message>
</template>
