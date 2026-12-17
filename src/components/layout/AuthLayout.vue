<script setup lang="ts">
const miniBars = [
  { h: 'h-6', tone: 'bg-border' },
  { h: 'h-8', tone: 'bg-border' },
  { h: 'h-7', tone: 'bg-border' },
  { h: 'h-11', tone: 'bg-info' },
  { h: 'h-10', tone: 'bg-accent' },
  { h: 'h-12', tone: 'bg-accent-hover' },
  { h: 'h-14', tone: 'bg-income' },
]
</script>

<template>
  <div
    class="relative flex min-h-screen items-center justify-center bg-canvas px-4 py-10 sm:px-6 lg:px-8"
    style="background-image: radial-gradient(rgb(203 213 225 / 0.55) 1px, transparent 1px), radial-gradient(circle at 50% 0%, rgb(47 124 246 / 0.10), transparent 55%); background-size: 24px 24px, 100% 100%;"
  >
    <div
      class="grid w-full max-w-5xl overflow-hidden rounded-hero border border-border bg-surface shadow-lg lg:min-h-[540px] lg:grid-cols-12"
    >
      <!-- Left Accio-style Deep Navy -> FinSuite Blue Panel with 3 Fanned Cards -->
      <aside
        class="relative hidden flex-col items-center justify-between overflow-hidden px-8 pb-10 pt-12 text-center text-on-accent lg:col-span-6 lg:flex"
        style="background: linear-gradient(180deg, #0a1633 0%, #163b96 48%, #2f7cf6 85%, #4ea1ff 100%);"
        aria-hidden="true"
      >
        <div class="relative z-10 flex flex-col items-center gap-2">
          <p class="text-label text-on-accent-muted">
            Welcome to <span class="font-bold text-on-accent">Serein</span>
          </p>
          <h2 class="mt-2 text-h1 font-bold leading-snug text-on-accent sm:text-stat">
            Semua hal yang<br />
            bisa dilakukan di<br />
            <span class="text-accent-2">Serein</span>
          </h2>
        </div>

        <!-- 3 Fanned Preview Cards (100% Figma V2 Login) -->
        <div class="relative z-10 mt-10 flex h-56 w-full max-w-sm items-center justify-center">
          <!-- Back-Left Card: Proyeksi Kas -->
          <div class="absolute left-0 top-8 w-36 -rotate-6 rounded-card bg-surface p-3.5 text-left shadow-md">
            <p class="text-caption font-semibold text-ink">Proyeksi Kas</p>
            <p class="num mt-0.5 font-mono text-label font-bold text-income">+Rp 13,6 jt</p>
            <svg viewBox="0 0 96 36" fill="none" class="mt-3 w-full">
              <path d="M2 30 L28 24 L54 26 L92 6" stroke="#2f7cf6" stroke-width="2.5" stroke-linecap="round" />
            </svg>
          </div>

          <!-- Back-Right Card: Invoice PDF -->
          <div class="absolute right-0 top-8 w-36 rotate-6 rounded-card bg-surface p-3.5 text-left shadow-md">
            <p class="text-caption font-semibold text-ink">Invoice PDF</p>
            <p class="num mt-0.5 font-mono text-label font-bold text-accent">Rp 10,9 jt</p>
            <span class="mt-3 inline-block rounded-chip bg-income-soft px-2 py-0.5 text-caption font-bold text-income">
              Lunas (PPN)
            </span>
          </div>

          <!-- Front Center Elevated Card: Total Saldo -->
          <div class="relative z-10 w-56 rounded-panel border-2 border-info-soft bg-surface p-4 text-left shadow-lg">
            <div class="flex items-center justify-between gap-2">
              <span class="text-caption font-medium text-tertiary">Total Saldo</span>
              <span class="rounded-chip bg-income-soft px-2 py-0.5 text-caption font-bold text-income">+12,4%</span>
            </div>
            <p class="num mt-1 font-mono text-h2 font-bold text-ink">Rp 68.450.000</p>
            <div class="mt-3 flex h-14 items-end gap-1.5">
              <div v-for="(b, idx) in miniBars" :key="idx" :class="['flex-1 rounded-t-md', b.h, b.tone]" />
            </div>
            <div class="mt-3 rounded-control bg-accent py-1.5 text-center text-caption font-bold text-on-accent">
              Personal &amp; Bisnis
            </div>
          </div>
        </div>
      </aside>

      <!-- Right Pure White Auth Panel -->
      <div class="flex flex-col justify-center bg-surface px-7 py-10 sm:px-12 lg:col-span-6">
        <main class="mx-auto w-full max-w-sm">
          <slot />
        </main>
      </div>
    </div>
  </div>
</template>
