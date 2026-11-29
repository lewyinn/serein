<script setup lang="ts">
import { PhMoon, PhSun } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import { computed } from 'vue'

import { useColorScheme } from '@/composables/common/useColorScheme'

const { resolved, toggle } = useColorScheme()
const label = computed(() => (resolved.value === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'))
</script>

<template>
  <Button v-tooltip.bottom="label" severity="secondary" text rounded :aria-label="label" @click="toggle">
    <template #icon>
      <PhSun v-if="resolved === 'dark'" class="size-5" aria-hidden="true" />
      <PhMoon v-else class="size-5" aria-hidden="true" />
    </template>
  </Button>
</template>
