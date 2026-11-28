<script setup lang="ts">
import { Check, Minus } from '@lucide/vue'

/** Ô tích theo màu giao diện. v-model:checked; `indeterminate` cho "chọn một phần". */
const props = defineProps<{ indeterminate?: boolean; disabled?: boolean; label?: string }>()
const checked = defineModel<boolean>('checked', { default: false })
const on = computed(() => checked.value || props.indeterminate)
</script>

<template>
  <button type="button" role="checkbox" :aria-checked="indeterminate ? 'mixed' : checked" :aria-label="label" :disabled="disabled"
    class="grid size-[18px] shrink-0 place-items-center rounded-[5px] border-[1.5px] transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25 disabled:opacity-40"
    :class="on ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-card hover:border-primary/60'"
    @click.stop="checked = !checked">
    <Check v-if="checked" class="size-3" :stroke-width="3.5" />
    <Minus v-else-if="indeterminate" class="size-3" :stroke-width="3.5" />
  </button>
</template>
