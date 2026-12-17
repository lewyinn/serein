<script setup lang="ts">
import { useWindowScroll } from '@vueuse/core'
import { PhGithubLogo, PhGlobe } from '@phosphor-icons/vue'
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
  { href: '#beranda', label: 'Beranda' },
  { href: '#keuangan', label: 'Keuangan' },
  { href: '#proyeksi', label: 'Proyeksi' },
  { href: '#invoice', label: 'Invoice' },
  { href: '#otomasi', label: 'Otomasi' },
]
const year = new Date().getFullYear()
</script>

<template>
  <div class="flex min-h-screen flex-col bg-surface">
    <header
      :class="[
        'sticky top-0 z-40 border-b transition-all duration-200 ease-clario',
        scrolled ? 'border-border bg-surface/95 shadow-xs backdrop-blur-md' : 'border-transparent bg-surface',
      ]"
    >
      <nav class="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-4 md:px-10" aria-label="Utama">
        <RouterLink to="/" class="rounded-control" aria-label="Serein, ke beranda">
          <BrandMark size="sm" />
        </RouterLink>

        <ul v-if="isLanding" class="hidden items-center gap-7 md:flex">
          <li v-for="(a, idx) in anchors" :key="a.href">
            <a
              :href="a.href"
              :class="[
                'text-label transition-colors duration-150 hover:text-ink',
                idx === 0 ? 'font-semibold text-ink' : 'font-medium text-tertiary',
              ]"
            >
              {{ a.label }}
            </a>
          </li>
        </ul>

        <div class="flex items-center gap-4">
          <RouterLink
            v-if="!loggedIn"
            to="/login"
            class="hidden text-label font-semibold text-ink transition-colors hover:text-accent sm:inline-block"
          >
            Masuk
          </RouterLink>
          <RouterLink v-slot="{ navigate }" :to="loggedIn ? '/dashboard' : '/login'" custom>
            <Button
              :label="loggedIn ? 'Buka Dashboard' : 'Coba Demo'"
              size="small"
              rounded
              class="h-10 px-5 font-semibold"
              @click="navigate"
            />
          </RouterLink>
        </div>
      </nav>
    </header>

    <main class="flex-1">
      <slot />
    </main>

    <footer class="border-t border-border bg-surface">
      <div
        class="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-label text-secondary sm:flex-row sm:items-center sm:justify-between md:px-10"
      >
        <div class="flex flex-wrap items-center gap-3">
          <BrandMark size="sm" />
          <span class="text-tertiary">Produk oleh Bisa Gitu Studio</span>
        </div>

        <div class="flex flex-wrap items-center gap-6 text-label">
          <a
            href="https://github.com/lewyinn"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 font-medium text-ink transition-colors hover:text-accent"
          >
            <PhGithubLogo weight="fill" class="size-4" aria-hidden="true" />
            <span>github.com/lewyinn</span>
          </a>
          <a
            href="https://bisagitu.com"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 font-medium text-accent transition-colors hover:text-accent-hover"
          >
            <PhGlobe class="size-4" aria-hidden="true" />
            <span>bisagitu.com</span>
          </a>
          <span class="text-tertiary">© {{ year }} Bisa Gitu Studio</span>
        </div>
      </div>
    </footer>
  </div>
</template>
