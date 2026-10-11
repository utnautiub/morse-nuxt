<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '~/lib/utils'
const props = defineProps<{ class?: HTMLAttributes['class'] }>()
</script>

<template>
  <div :class="cn('p-5 pt-3 max-sm:p-4 max-sm:pt-3', props.class)"><slot /></div>
</template>
