<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '~/lib/utils'
const props = defineProps<{ class?: HTMLAttributes['class'] }>()
</script>

<template>
  <div :class="cn('flex flex-col gap-1 p-5 pb-3 max-sm:p-4 max-sm:pb-2', props.class)"><slot /></div>
</template>
