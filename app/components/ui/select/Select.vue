<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { ChevronDown } from 'lucide-vue-next'
import { cn } from '~/lib/utils'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ options: { value: string; label: string }[]; class?: HTMLAttributes['class'] }>()
const model = defineModel<string>()
</script>

<template>
  <div class="relative">
    <select
      v-bind="$attrs"
      v-model="model"
      :class="cn('h-10 w-full appearance-none rounded-md border border-input bg-card px-3 pr-9 text-sm focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/20 max-sm:h-11', props.class)"
    >
      <option v-for="o in options" :key="o.value" :value="o.value">{{ o.label }}</option>
    </select>
    <ChevronDown class="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
  </div>
</template>
