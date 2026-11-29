<script setup lang="ts">
import { useIntersectionObserver, usePreferredReducedMotion } from '@vueuse/core'
import { ref } from 'vue'

const props = withDefaults(
  defineProps<{
    id: string
    title: string
    reverse?: boolean
  }>(),
  { reverse: false },
)

const root = ref<HTMLElement | null>(null)
const visible = ref(false)
const reduced = usePreferredReducedMotion()

const { stop } = useIntersectionObserver(
  root,
  ([entry]) => {
    if (entry?.isIntersecting) {
      visible.value = true
      stop()
    }
  },
  { rootMargin: '0px 0px -10% 0px' },
)

const headingId = `${props.id}-title`
</script>

<template>
  <section :id="id" ref="root" class="scroll-mt-24 px-3 md:px-6" :aria-labelledby="headingId">
    <div class="mx-auto grid max-w-7xl items-center gap-10 px-2 md:grid-cols-12 md:gap-12 md:px-12">
      <div :class="['flex min-w-0 flex-col gap-4 md:col-span-5', reverse ? 'md:order-2' : '']">
        <h2 :id="headingId" class="text-h1 font-bold md:text-display">{{ title }}</h2>
        <div class="flex flex-col gap-3 text-body-lg text-secondary">
          <slot name="body" />
        </div>
      </div>

      <div
        :class="[
          'min-w-0 md:col-span-7',
          reverse ? 'md:order-1' : '',
          reduced === 'reduce' ? '' : 'transition duration-240 ease-clario',
          visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        ]"
      >
        <slot v-if="visible" name="fragment" />
        <div v-else class="h-80 rounded-card bg-surface" aria-hidden="true" />
      </div>
    </div>
  </section>
</template>
