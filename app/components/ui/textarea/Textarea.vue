<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '~/lib/utils'

const props = defineProps<{ class?: HTMLAttributes['class'] }>()
const model = defineModel<string>()
</script>

<template>
  <textarea
    v-model="model"
    :class="cn('min-h-20 w-full resize-y rounded-md border border-input bg-card px-3 py-2 text-sm leading-relaxed transition focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/20 disabled:opacity-50', props.class)"
  />
</template>
