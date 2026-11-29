<script setup lang="ts">
import Button from 'primevue/button'
import Card from 'primevue/card'
import type { Component } from 'vue'

withDefaults(
  defineProps<{
    title: string
    description?: string
    icon?: Component
    actionLabel?: string
  }>(),
  { description: undefined, icon: undefined, actionLabel: undefined },
)

const emit = defineEmits<{ action: [] }>()
</script>

<template>
  <Card>
    <template #content>
      <div class="flex flex-col items-center gap-3 px-4 py-8 text-center">
        <component :is="icon" v-if="icon" class="size-7 text-tertiary" aria-hidden="true" />
        <h2 class="text-h2">{{ title }}</h2>
        <p v-if="description" class="max-w-sm text-secondary">{{ description }}</p>
        <Button v-if="actionLabel" :label="actionLabel" class="mt-1" @click="emit('action')" />
        <slot />
      </div>
    </template>
  </Card>
</template>
