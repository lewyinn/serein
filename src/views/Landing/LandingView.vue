<script setup lang="ts">
import {
  PhArrowDown,
  PhArrowRight,
  PhArrowsLeftRight,
  PhArrowUp,
  PhArrowUpRight,
  PhCheckCircle,
} from '@phosphor-icons/vue'
import Button from 'primevue/button'
import { computed } from 'vue'

import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const loggedIn = computed(() => auth.isAuthenticated)

const heroBars = [
  { h: 'h-12', active: false },
  { h: 'h-16', active: false },
  { h: 'h-10', active: false },
  { h: 'h-24', active: true },
  { h: 'h-14', active: false },
  { h: 'h-16', active: false },
  { h: 'h-12', active: false },
  { h: 'h-14', active: false },
]

const analyticsBars = [
  { h: 'h-20', active: false },
  { h: 'h-28', active: false },
  { h: 'h-36', active: true },
  { h: 'h-24', active: false },
  { h: 'h-16', active: false },
  { h: 'h-24', active: false },
  { h: 'h-20', active: false },
]

const analyticsChecks = [
  'Pantau saldo semua akun',
  'Pisahkan personal & bisnis',
  'Proyeksi kas 30–90 hari',
  'Kontrol budget bulanan',
]

const invoiceChecks = [
  'Hitung PPN & PPh 23 otomatis',
  'Kirim link publik & PDF',
  'Jadwal rutin RRULE 08:00',
  'Lunas langsung masuk kas',
]
</script>

<template>
  <div class="flex flex-col">
    <!-- 1. HERO SPLIT (100% Figma V2) -->
    <section id="beranda" class="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pb-16 pt-8 md:px-10 lg:grid-cols-12 lg:gap-10 lg:pb-24 lg:pt-12">
      <!-- Left Copy -->
      <div class="flex flex-col gap-6 lg:col-span-6">
        <span class="inline-flex self-start rounded-chip bg-accent-soft px-3.5 py-1.5 text-caption font-semibold text-accent">
          Solusi Keuangan untuk Kamu
        </span>

        <h1 class="text-display font-bold leading-tight tracking-tight text-ink sm:text-display-xl">
          <span class="inline-flex flex-wrap items-center gap-3">
            <span>Kendalikan</span>
            <span class="inline-flex items-center -space-x-2 align-middle" aria-hidden="true">
              <span class="inline-block size-9 rounded-full bg-ink sm:size-11" />
              <span class="inline-flex size-9 items-center justify-center rounded-full bg-accent-2 text-ink sm:size-11">
                <PhArrowUpRight weight="bold" class="size-5" />
              </span>
            </span>
          </span>
          <br />
          Semua
          <span class="relative inline-block text-accent">
            <span>Keuangan</span>
            <svg
              viewBox="0 0 240 16"
              fill="none"
              class="pointer-events-none absolute -bottom-1.5 left-0 w-full text-accent"
              aria-hidden="true"
            >
              <path d="M4 11C62 3 168 3 236 10" stroke="currentColor" stroke-width="4" stroke-linecap="round" />
            </svg>
          </span>
          <br />
          dan Kerjaan.
        </h1>

        <p class="max-w-lg text-body-lg text-secondary">
          Selamat datang di Serein, tempat manajemen keuangan personal &amp; bisnis, proyeksi saldo, dan invoice klien bertemu secara ringkas.
        </p>

        <div class="flex flex-wrap items-center gap-3 pt-1">
          <RouterLink v-slot="{ navigate }" :to="loggedIn ? '/dashboard' : '/login'" custom>
            <Button
              :label="loggedIn ? 'Buka Dashboard' : 'Mulai Sekarang'"
              rounded
              class="h-12 px-7 font-semibold"
              @click="navigate"
            />
          </RouterLink>
          <RouterLink v-if="!loggedIn" v-slot="{ navigate }" to="/login" custom>
            <Button
              label="Lihat Demo"
              severity="secondary"
              outlined
              rounded
              class="h-12 bg-surface px-7 font-semibold text-ink"
              @click="navigate"
            />
          </RouterLink>
        </div>
      </div>

      <!-- Right macOS Window Mockup + Floating Tilted Invoice Lunas Card -->
      <div class="relative lg:col-span-6">
        <div class="relative rounded-hero border border-border bg-surface p-5 shadow-lg sm:p-7">
          <!-- Window dots -->
          <div class="mb-5 flex items-center gap-2" aria-hidden="true">
            <span class="size-2.5 rounded-full bg-expense/80" />
            <span class="size-2.5 rounded-full bg-warning/80" />
            <span class="size-2.5 rounded-full bg-income/80" />
          </div>

          <!-- Top mini card: Gaji Bulanan -->
          <div class="relative z-10 inline-flex flex-col gap-1.5 rounded-card border border-border bg-canvas px-4 py-3 sm:w-52">
            <div class="flex items-center gap-2">
              <span class="inline-flex size-6 items-center justify-center rounded-md bg-income-soft text-caption font-bold text-income">Rp</span>
              <span class="text-caption font-medium text-secondary">Gaji Bulanan</span>
            </div>
            <p class="num font-mono text-label font-bold text-ink">Rp 12,5 jt /bln</p>
          </div>

          <!-- Floating Tilted Blue Invoice Lunas Card -->
          <div
            class="relative z-20 mt-4 rounded-panel bg-linear-to-br from-accent to-accent-hover p-5 text-on-accent shadow-lg sm:absolute sm:-right-4 sm:top-5 sm:mt-0 sm:w-64 sm:rotate-3"
          >
            <div class="flex items-center gap-2 text-caption font-semibold text-on-accent-muted">
              <PhCheckCircle weight="fill" class="size-4 text-on-accent" />
              <span>Invoice Lunas</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
              <p class="num font-mono text-h1 font-bold text-on-accent">Rp 10,9 jt</p>
              <span class="truncate text-caption text-on-accent-muted">PT Contoh Kreatif</span>
            </div>
          </div>

          <!-- Saldo Saya + 3 Quick Action Circles -->
          <div class="mt-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p class="text-caption font-medium text-tertiary">Saldo Saya</p>
              <p class="num mt-0.5 font-mono text-h1 font-bold tracking-tight text-ink sm:text-stat">Rp 68.450.000</p>
              <p class="mt-1 text-caption text-tertiary">Bertambah +Rp 13.630.000 bulan ini.</p>
            </div>
            <div class="flex items-center gap-3">
              <div class="flex flex-col items-center gap-1">
                <span class="flex size-9 items-center justify-center rounded-full border border-border bg-canvas text-ink">
                  <PhArrowUp class="size-4" />
                </span>
                <span class="text-caption text-tertiary">Catat</span>
              </div>
              <div class="flex flex-col items-center gap-1">
                <span class="flex size-9 items-center justify-center rounded-full border border-border bg-canvas text-ink">
                  <PhArrowDown class="size-4" />
                </span>
                <span class="text-caption text-tertiary">Terima</span>
              </div>
              <div class="flex flex-col items-center gap-1">
                <span class="flex size-9 items-center justify-center rounded-full border border-border bg-canvas text-ink">
                  <PhArrowsLeftRight class="size-4" />
                </span>
                <span class="text-caption text-tertiary">Transfer</span>
              </div>
            </div>
          </div>

          <!-- Mini Bar Chart with Highlighted Blue Bar & Dark Tooltip -->
          <div class="mt-6 flex items-end gap-3 pt-4">
            <div class="flex h-24 flex-col justify-between font-mono text-caption text-tertiary">
              <span>75jt</span>
              <span>50jt</span>
              <span>25jt</span>
            </div>
            <div class="grid flex-1 grid-cols-8 items-end gap-2.5">
              <div v-for="(b, idx) in heroBars" :key="idx" class="relative flex flex-col items-center justify-end">
                <span
                  v-if="b.active"
                  class="mb-1.5 whitespace-nowrap rounded-chip bg-ink px-2.5 py-0.5 font-mono text-caption font-bold text-on-ink shadow-xs"
                >
                  Rp 68,4 jt
                </span>
                <div
                  :class="[
                    'w-full rounded-xl',
                    b.h,
                    b.active ? 'bg-linear-to-b from-accent to-accent-hover shadow-sm' : 'bg-surface-muted',
                  ]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. 3-METRIC HIGHLIGHT BAND -->
    <section class="border-y border-border bg-canvas py-10">
      <div class="mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 md:px-10">
        <p class="text-center text-label text-secondary">
          <span class="font-semibold text-accent">Dirancang presisi</span> untuk keuangan personal &amp; bisnis freelance
        </p>
        <div class="grid w-full max-w-4xl gap-6 sm:grid-cols-3">
          <div class="flex items-center justify-center gap-3">
            <span class="num font-mono text-h1 font-bold text-ink">100%</span>
            <div class="flex flex-col">
              <span class="text-label font-semibold text-ink">Akurasi Rupiah</span>
              <span class="text-caption text-tertiary">Kalkulasi tanpa float</span>
            </div>
          </div>
          <div class="flex items-center justify-center gap-3">
            <span class="num font-mono text-h1 font-bold text-ink">90 Hari</span>
            <div class="flex flex-col">
              <span class="text-label font-semibold text-ink">Proyeksi Kas</span>
              <span class="text-caption text-tertiary">Deteksi batas aman</span>
            </div>
          </div>
          <div class="flex items-center justify-center gap-3">
            <span class="num font-mono text-h1 font-bold text-ink">2 Menit</span>
            <div class="flex flex-col">
              <span class="text-label font-semibold text-ink">Invoice PDF</span>
              <span class="text-caption text-tertiary">PPN 11% &amp; PPh 23</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. SECTION HEADING + 2 SOFT-GRAY FEATURE CARDS -->
    <div class="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-20 md:px-10">
      <h2 class="mx-auto max-w-3xl text-center text-display font-bold leading-tight text-ink">
        <span class="text-accent">Wujudkan</span> Masa Depan Keuangan<br />
        Lebih Jelas Bersama Serein
      </h2>

      <!-- Feature Card 1: Tilted Lime Saldo Saya + Dashboard Analitik -->
      <article id="keuangan" class="grid items-center gap-10 rounded-hero bg-canvas p-7 sm:p-12 lg:grid-cols-12">
        <div id="proyeksi" class="relative pt-14 lg:col-span-6">
          <!-- Tilted Lime Saldo Saya Card overlapping top -->
          <div
            class="relative z-20 -mb-10 rounded-panel bg-accent-2 p-5 text-on-accent-2 shadow-md sm:w-11/12 sm:-rotate-2"
          >
            <div class="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p class="text-caption font-semibold text-on-accent-2-muted">Saldo Saya</p>
                <p class="num mt-0.5 font-mono text-h1 font-bold text-ink">Rp 68.450.000</p>
                <p class="text-caption text-on-accent-2-muted">+Rp 13.630.000 bulan ini</p>
              </div>
              <div class="flex items-center gap-2.5">
                <div class="flex flex-col items-center gap-1">
                  <span class="flex size-8 items-center justify-center rounded-full bg-surface text-ink">
                    <PhArrowUp class="size-3.5" />
                  </span>
                  <span class="text-caption font-medium text-on-accent-2">Catat</span>
                </div>
                <div class="flex flex-col items-center gap-1">
                  <span class="flex size-8 items-center justify-center rounded-full bg-surface text-ink">
                    <PhArrowDown class="size-3.5" />
                  </span>
                  <span class="text-caption font-medium text-on-accent-2">Terima</span>
                </div>
                <div class="flex flex-col items-center gap-1">
                  <span class="flex size-8 items-center justify-center rounded-full bg-surface text-ink">
                    <PhArrowsLeftRight class="size-3.5" />
                  </span>
                  <span class="text-caption font-medium text-on-accent-2">Transfer</span>
                </div>
              </div>
            </div>
          </div>

          <!-- White Bar Chart Card underneath -->
          <div class="relative z-10 rounded-panel border border-border bg-surface p-6 pt-14 shadow-xs">
            <div class="flex items-end gap-3">
              <div class="flex h-36 flex-col justify-between font-mono text-caption text-tertiary">
                <span>75jt</span>
                <span>50jt</span>
                <span>25jt</span>
                <span>0</span>
              </div>
              <div class="grid flex-1 grid-cols-7 items-end gap-3">
                <div
                  v-for="(b, idx) in analyticsBars"
                  :key="idx"
                  :class="[
                    'rounded-xl',
                    b.h,
                    b.active ? 'bg-linear-to-b from-accent via-accent to-accent-2' : 'bg-surface-muted',
                  ]"
                />
              </div>
            </div>
          </div>
        </div>

        <div class="flex flex-col gap-5 lg:col-span-6">
          <h3 class="text-display font-bold leading-tight text-ink">
            Dashboard Analitik <span class="text-accent">Keuangan</span> Menyeluruh
          </h3>
          <p class="text-body-lg text-secondary">
            Pantau arus kas personal dan bisnis secara real-time, lengkap dengan proyeksi 30–90 hari dan peringatan batas aman.
          </p>
          <ul class="grid gap-3 pt-1 sm:grid-cols-2">
            <li v-for="item in analyticsChecks" :key="item" class="flex items-center gap-2.5 text-label font-semibold text-ink">
              <PhCheckCircle weight="fill" class="size-5 shrink-0 text-ink" aria-hidden="true" />
              <span>{{ item }}</span>
            </li>
          </ul>
        </div>
      </article>

      <!-- Feature Card 2: Invoice Klien & Jadwal Rutin 08:00 WIB -->
      <article id="invoice" class="grid items-center gap-10 rounded-hero bg-canvas p-7 sm:p-12 lg:grid-cols-12">
        <div class="flex flex-col gap-5 lg:col-span-6">
          <h3 class="text-display font-bold leading-tight text-ink">
            <span class="text-accent">Invoice Klien</span> &amp; Jadwal Rutin Otomatis
          </h3>
          <p class="text-body-lg text-secondary">
            Buat invoice dengan PPN 11% dan PPh 23 dalam dua menit, serta biarkan gaji dan tagihan rutin tercatat otomatis setiap pukul 08:00 WIB.
          </p>
          <ul class="grid gap-3 pt-1 sm:grid-cols-2">
            <li v-for="item in invoiceChecks" :key="item" class="flex items-center gap-2.5 text-label font-semibold text-ink">
              <PhCheckCircle weight="fill" class="size-5 shrink-0 text-ink" aria-hidden="true" />
              <span>{{ item }}</span>
            </li>
          </ul>
        </div>

        <div id="otomasi" class="relative pt-6 lg:col-span-6">
          <!-- Floating Dark 08:00 WIB Pill -->
          <div
            class="relative z-20 mb-3 inline-flex items-center gap-2 rounded-chip bg-ink px-4 py-2 text-caption font-semibold text-on-ink shadow-md sm:absolute sm:-top-1 sm:right-4 sm:mb-0"
          >
            <span class="size-2 rounded-full bg-accent-2" />
            <span>08:00 WIB — Jadwal rutin tercatat otomatis</span>
          </div>

          <!-- White Invoice Preview Card -->
          <div class="relative z-10 rounded-panel border border-border bg-surface p-6 shadow-md">
            <div class="flex items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <p class="text-label font-bold text-ink">Studio Rapi</p>
                <p class="text-caption text-tertiary">Kepada: PT Contoh Kreatif</p>
              </div>
              <span class="rounded-chip bg-income-soft px-3 py-1 text-caption font-bold text-income">Lunas</span>
            </div>

            <div class="mt-4 flex flex-col gap-2.5 text-label">
              <div class="flex items-center justify-between gap-2">
                <span class="text-secondary">Desain UI Dashboard (1 paket)</span>
                <span class="num font-mono font-semibold text-ink">Rp 8.000.000</span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-secondary">Revisi &amp; Handoff (8 jam)</span>
                <span class="num font-mono font-semibold text-ink">Rp 2.000.000</span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-secondary">PPN 11% &amp; PPh 23 2%</span>
                <span class="num font-mono font-semibold text-ink">+Rp 900.000</span>
              </div>
            </div>

            <div class="mt-4 flex items-center justify-between border-t border-border pt-4">
              <span class="text-label font-bold text-ink">Total dibayar</span>
              <span class="num font-mono text-h2 font-bold text-accent">Rp 10.900.000</span>
            </div>
          </div>
        </div>
      </article>

      <!-- 4. OBSIDIAN CTA BANNER WITH LIME BUTTON -->
      <section class="mt-4 flex flex-col items-start justify-between gap-6 rounded-hero bg-ink px-8 py-10 text-on-ink sm:flex-row sm:items-center sm:px-12 sm:py-12">
        <div class="flex flex-col gap-2">
          <h2 class="text-h1 font-bold text-on-ink sm:text-display">Siap melihat keuanganmu dengan jelas?</h2>
          <p class="text-body text-on-accent-muted">
            Masuk dengan akun pemilik Serein atau coba akun demo sekarang.
          </p>
        </div>

        <RouterLink
          :to="loggedIn ? '/dashboard' : '/login'"
          class="inline-flex shrink-0 items-center gap-2 rounded-chip bg-accent-2 px-7 py-3.5 text-label font-bold text-on-accent-2 transition-transform hover:scale-[1.02]"
        >
          <span>{{ loggedIn ? 'Buka Dashboard' : 'Mulai Sekarang' }}</span>
          <PhArrowRight weight="bold" class="size-4" aria-hidden="true" />
        </RouterLink>
      </section>
    </div>
  </div>
</template>
