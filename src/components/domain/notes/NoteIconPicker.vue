<script setup lang="ts">
import { PhX } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Popover from 'primevue/popover'
import { useTemplateRef } from 'vue'

import { NOTE_ICONS, noteIcon } from '@/lib/note-icons'

const props = defineProps<{ modelValue: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const options = Object.entries(NOTE_ICONS).map(([key, meta]) => ({ key, ...meta }))
const popover = useTemplateRef<InstanceType<typeof Popover>>('popover')

function pick(key: string) {
  emit('update:modelValue', key)
  popover.value?.hide()
}
</script>

<template>
  <Button
    v-tooltip.bottom="'Ganti ikon'"
    text
    severity="secondary"
    class="size-12 shrink-0"
    aria-label="Ganti ikon halaman"
    aria-haspopup="dialog"
    @click="popover?.toggle($event)"
  >
    <template #icon>
      <component :is="noteIcon(props.modelValue)" :class="['size-7', props.modelValue in NOTE_ICONS ? 'text-accent' : 'text-tertiary']" aria-hidden="true" />
    </template>
  </Button>

  <Popover ref="popover">
    <div class="flex w-72 flex-col gap-2" role="dialog" aria-label="Pilih ikon halaman">
      <span class="text-caption font-semibold uppercase tracking-wider text-tertiary">Ikon halaman</span>
      <div class="grid grid-cols-6 gap-1">
        <Button
          v-for="o in options"
          :key="o.key"
          v-tooltip.top="o.label"
          text
          :severity="o.key === props.modelValue ? undefined : 'secondary'"
          :class="['size-10', o.key === props.modelValue && 'bg-accent-soft']"
          :aria-label="o.label"
          :aria-pressed="o.key === props.modelValue"
          @click="pick(o.key)"
        >
          <template #icon><component :is="o.icon" class="size-5" aria-hidden="true" /></template>
        </Button>
      </div>
      <Button v-if="props.modelValue" label="Hapus ikon" text severity="secondary" size="small" class="self-start" @click="pick('')">
        <template #icon><PhX class="size-4" aria-hidden="true" /></template>
      </Button>
    </div>
  </Popover>
</template>
