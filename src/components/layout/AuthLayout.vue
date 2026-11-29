<script setup lang="ts">
import authImage from '@/assets/images/perahu-jukung-senja.webp'
import BrandMark from '@/components/shared/BrandMark.vue'
</script>

<template>
  <div class="flex min-h-screen gap-3 bg-canvas p-3 md:gap-4 md:p-4">
    <div class="flex w-full flex-col rounded-hero border border-border bg-surface px-5 py-8 sm:px-10 lg:w-auth-form lg:shrink-0">
      <RouterLink to="/" class="self-start rounded-control" aria-label="Serein, ke beranda">
        <BrandMark size="sm" />
      </RouterLink>
      <main class="flex flex-1 flex-col justify-center py-10">
        <slot />
      </main>
    </div>

    <aside class="relative hidden flex-1 overflow-hidden rounded-hero lg:block" aria-hidden="true">
      <img :src="authImage" alt="" class="absolute inset-0 size-full object-cover" />
      <div class="absolute inset-0 bg-linear-to-t from-paper-ink/80 via-paper-ink/15 to-transparent" />
      <p class="absolute inset-x-0 bottom-0 p-10 text-display font-bold text-paper xl:p-14">
        Uang dan kerjaan,<br />
        jadi jelas.
      </p>
    </aside>
  </div>
</template>
