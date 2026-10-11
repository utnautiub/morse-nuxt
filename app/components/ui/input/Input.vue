<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '~/lib/utils'

const props = defineProps<{ class?: HTMLAttributes['class'] }>()
const model = defineModel<string | number>()
</script>

<template>
  <input
    v-model="model"
    :class="cn('h-10 w-full rounded-md border border-input bg-card px-3 py-1 text-sm transition focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/20 disabled:opacity-50 max-sm:h-11', props.class)"
  />
</template>
