<script setup lang="ts">
withDefaults(defineProps<{ wordmark?: boolean; size?: 'sm' | 'md'; layout?: 'row' | 'stack'; inverted?: boolean }>(), {
  wordmark: true,
  size: 'md',
  layout: 'row',
  inverted: false,
})
</script>

<template>
  <span
    :class="['inline-flex items-center', layout === 'stack' ? 'flex-col gap-1.5 text-center' : 'gap-2.5']"
    :aria-label="wordmark ? undefined : 'Serein'"
  >
    <!-- Logo Serein V2 ("Tirai gerimis"): 4 garis hujan miring di atas ubin FinSuite Blue, satu aksen Vibrant Lime. -->
    <svg
      viewBox="0 0 48 48"
      :class="layout === 'stack' ? 'size-8 shrink-0' : size === 'sm' ? 'size-7 shrink-0' : 'size-8 shrink-0'"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="serein-v2-rain-tile" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#2f7cf6" />
          <stop offset="100%" stop-color="#1d4ed8" />
        </linearGradient>
      </defs>
      <rect
        width="48"
        height="48"
        rx="13"
        :fill="inverted ? 'rgba(255,255,255,0.18)' : 'url(#serein-v2-rain-tile)'"
      />
      <g transform="rotate(16 24 24)" stroke-width="5.2" stroke-linecap="round">
        <path d="M12.5 15v10" class="stroke-brand-mark" />
        <path d="M20.2 21v17" class="stroke-brand-mark" />
        <path d="M27.8 9v18" class="stroke-brand-spark" />
        <path d="M35.5 19v14" class="stroke-brand-mark" />
      </g>
    </svg>
    <span
      v-if="wordmark"
      :class="[
        'font-bold tracking-tight',
        size === 'sm' ? 'text-h2' : 'text-h1',
        inverted ? 'text-on-accent' : 'text-ink',
      ]"
    >
      Serein
    </span>
  </span>
</template>
