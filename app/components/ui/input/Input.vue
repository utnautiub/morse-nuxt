<script setup lang="ts">
import { inject, useAttrs } from 'vue'
import type { HTMLAttributes, Ref } from 'vue'
import { cn } from '~/lib/utils'

const props = defineProps<{ class?: HTMLAttributes['class'] }>()
const model = defineModel<string | number>()

// Nằm trong <Field> ⇒ nhận id để nhãn trỏ tới (id truyền tay vẫn được ưu tiên).
const attrs = useAttrs()
const field = inject<{ id: Ref<string>; hintId: string; claimed: boolean } | null>('ui-field', null)
let fieldId: string | undefined
if (field && !field.claimed) {
  field.claimed = true
  if (typeof attrs.id === 'string' && attrs.id) field.id.value = attrs.id
  fieldId = field.id.value
}
</script>

<template>
  <input
    v-model="model"
    :id="fieldId"
    :class="cn('h-10 w-full rounded-md border border-input bg-card px-3 py-1 text-sm transition focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/20 disabled:opacity-50 max-sm:h-11', props.class)"
  />
</template>
