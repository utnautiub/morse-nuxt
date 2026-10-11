<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '~/lib/utils'

const props = withDefaults(defineProps<{ min?: number; max?: number; step?: number; disabled?: boolean; class?: HTMLAttributes['class'] }>(), { min: 0, max: 100, step: 1 })
const model = defineModel<number>({ default: 0 })
const pct = computed(() => ((model.value - props.min) / (props.max - props.min || 1)) * 100)
</script>

<template>
  <input
    v-model.number="model"
    type="range"
    :min="min"
    :max="max"
    :step="step"
    :disabled="disabled"
    :style="{ '--pct': pct + '%' }"
    :class="cn('range', props.class)"
  />
</template>
