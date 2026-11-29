<script setup lang="ts">
withDefaults(defineProps<{ wordmark?: boolean; size?: 'sm' | 'md'; layout?: 'row' | 'stack' }>(), {
  wordmark: true,
  size: 'md',
  layout: 'row',
})
</script>

<template>
  <span
    :class="['inline-flex items-center', layout === 'stack' ? 'flex-col gap-1.5 text-center' : 'gap-2']"
    :aria-label="wordmark ? undefined : 'Serein'"
  >
    <!-- Logo "Tirai gerimis": empat garis hujan halus di atas ubin petrol, satu berwarna senja. -->
    <svg
      viewBox="0 0 48 48"
      :class="layout === 'stack' ? 'size-8 shrink-0' : size === 'sm' ? 'size-7 shrink-0' : 'size-8 shrink-0'"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="48" height="48" rx="13" class="fill-brand-tile" />
      <g transform="rotate(16 24 24)" stroke-width="5.2" stroke-linecap="round">
        <path d="M12.5 15v10" class="stroke-brand-mark" />
        <path d="M20.2 21v17" class="stroke-brand-mark" />
        <path d="M27.8 9v18" class="stroke-brand-spark" />
        <path d="M35.5 19v14" class="stroke-brand-mark" />
      </g>
    </svg>
    <span v-if="wordmark" :class="['font-bold tracking-tight', size === 'sm' ? 'text-h2' : 'text-h1']">Serein</span>
  </span>
</template>
