<script setup lang="ts">
import { PhArrowDown, PhArrowRight } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import { defineAsyncComponent } from 'vue'

import heroImage from '@/assets/images/laut-senja-perahu.webp'

const ProductFrame = defineAsyncComponent(() => import('./ProductFrame.vue'))

defineProps<{ loggedIn: boolean }>()
</script>

<template>
  <section class="px-3 pt-2 md:px-6" aria-labelledby="hero-title">
    <div class="relative mx-auto max-w-7xl overflow-hidden rounded-hero">
      <img :src="heroImage" alt="" class="absolute inset-0 size-full object-cover" fetchpriority="high" />
      <div class="absolute inset-0 bg-linear-to-r from-paper-ink/85 via-paper-ink/50 to-paper-ink/10" aria-hidden="true" />

      <div class="relative flex max-w-3xl flex-col items-start gap-6 px-5 pb-44 pt-16 text-paper md:px-12 md:pb-64 md:pt-24">
        <h1 id="hero-title" class="text-display font-bold md:text-display-xl">
          Uang dan kerjaan,<br />
          jadi jelas.
        </h1>

        <p class="max-w-xl text-body-lg text-paper/90">
          Catat pemasukan dan pengeluaran personal maupun bisnis, tagih klien lewat invoice, dan lihat
          proyeksi saldo dari satu tempat.
        </p>

        <div class="flex flex-wrap items-center gap-3">
          <RouterLink v-slot="{ navigate }" :to="loggedIn ? '/dashboard' : '/login'" custom>
            <Button
              :label="loggedIn ? 'Buka Dashboard' : 'Masuk'"
              size="large"
              icon-pos="right"
              class="border-paper bg-paper text-paper-ink"
              @click="navigate"
            >
              <template #icon><PhArrowRight class="size-4" aria-hidden="true" /></template>
            </Button>
          </RouterLink>
          <Button as="a" href="#keuangan" label="Lihat cara kerjanya" text size="large" icon-pos="right" class="text-paper">
            <template #icon><PhArrowDown class="size-4" aria-hidden="true" /></template>
          </Button>
        </div>
      </div>
    </div>

    <div class="relative mx-auto -mt-32 min-h-150 max-w-6xl px-2 md:-mt-48 md:min-h-120 md:px-8">
      <ProductFrame />
    </div>
  </section>
</template>
