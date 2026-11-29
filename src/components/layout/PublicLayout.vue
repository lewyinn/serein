<script setup lang="ts">
import { useWindowScroll } from '@vueuse/core'
import { PhArrowRight } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import BrandMark from '@/components/shared/BrandMark.vue'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const { y } = useWindowScroll()
const scrolled = computed(() => y.value > 8)
const isLanding = computed(() => route.name === 'landing')
const auth = useAuthStore()
const loggedIn = computed(() => auth.isAuthenticated)

const anchors = [
  { href: '#keuangan', label: 'Keuangan' },
  { href: '#jadwal', label: 'Jadwal' },
  { href: '#invoice', label: 'Invoice' },
]
const year = new Date().getFullYear()
</script>

<template>
  <div class="flex min-h-screen flex-col bg-canvas">
    <header class="sticky top-0 z-40 px-3 pt-3 md:px-6 md:pt-4">
      <nav
        :class="[
          'mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 rounded-full border pl-4 pr-2 backdrop-blur-xl transition-all duration-200 ease-clario',
          scrolled ? 'border-border-strong bg-surface/85 shadow-md' : 'border-border bg-surface/60',
        ]"
        aria-label="Utama"
      >
        <RouterLink to="/" class="rounded-full" aria-label="Serein, ke beranda">
          <BrandMark size="sm" />
        </RouterLink>

        <ul v-if="isLanding" class="hidden items-center gap-1 md:flex">
          <li v-for="a in anchors" :key="a.href">
            <a
              :href="a.href"
              class="block rounded-full px-3 py-1.5 text-label text-secondary transition-colors duration-120 hover:bg-surface-muted hover:text-ink"
            >
              {{ a.label }}
            </a>
          </li>
        </ul>

        <RouterLink v-slot="{ navigate }" :to="loggedIn ? '/dashboard' : '/login'" custom>
          <Button :label="loggedIn ? 'Buka Dashboard' : 'Masuk'" size="small" rounded icon-pos="right" @click="navigate">
            <template #icon><PhArrowRight class="size-4" aria-hidden="true" /></template>
          </Button>
        </RouterLink>
      </nav>
    </header>

    <main class="flex-1 pt-6 md:pt-8">
      <slot />
    </main>

    <footer class="border-t border-border px-3 md:px-6">
      <div
        class="mx-auto flex max-w-7xl flex-col gap-2 px-2 py-8 text-label text-tertiary sm:flex-row sm:items-center sm:justify-between md:px-12"
      >
        <div class="flex items-center gap-3">
          <BrandMark size="sm" :wordmark="false" />
          <span>Serein · Dibuat untuk satu orang, dengan rapi.</span>
        </div>
        <span>© {{ year }}</span>
      </div>
    </footer>
  </div>
</template>
