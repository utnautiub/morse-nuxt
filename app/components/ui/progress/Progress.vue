<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '~/lib/utils'

const props = withDefaults(defineProps<{ value?: number; class?: HTMLAttributes['class'] }>(), { value: 0 })
const pct = computed(() => Math.min(100, Math.max(0, props.value)))
</script>

<template>
  <div role="progressbar" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="Math.round(pct)" :class="cn('h-2 w-full overflow-hidden rounded-full bg-secondary', props.class)">
    <div class="h-full rounded-full bg-primary transition-[width] duration-100" :style="{ width: pct + '%' }" />
  </div>
</template>
