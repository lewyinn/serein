<script setup lang="ts">
import { PhArrowRight } from '@phosphor-icons/vue'
import Button from 'primevue/button'

import seaImage from '@/assets/images/laut-tenang.webp'

defineProps<{ loggedIn: boolean }>()
</script>

<template>
  <section class="px-3 md:px-6" aria-labelledby="cta-title">
    <div class="relative mx-auto max-w-7xl overflow-hidden rounded-hero">
      <img :src="seaImage" alt="" loading="lazy" class="absolute inset-0 size-full object-cover" />
      <div class="absolute inset-0 bg-paper-ink/55" aria-hidden="true" />

      <div class="relative flex flex-col items-start gap-6 px-6 py-14 text-paper md:flex-row md:items-center md:justify-between md:px-12 md:py-20">
        <div class="flex flex-col gap-2">
          <h2 id="cta-title" class="text-h1 font-bold md:text-display">Siap melihat semuanya dengan jelas?</h2>
          <p class="text-body-lg text-paper/90">Satu tempat untuk uang, tagihan, dan kerjaanmu.</p>
        </div>
        <RouterLink v-slot="{ navigate }" :to="loggedIn ? '/dashboard' : '/login'" custom>
          <Button
            :label="loggedIn ? 'Buka Dashboard' : 'Masuk'"
            size="large"
            icon-pos="right"
            class="shrink-0 border-paper bg-paper text-paper-ink"
            @click="navigate"
          >
            <template #icon><PhArrowRight class="size-4" aria-hidden="true" /></template>
          </Button>
        </RouterLink>
      </div>
    </div>
  </section>
</template>
