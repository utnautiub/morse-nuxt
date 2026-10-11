<script setup lang="ts">
defineProps<{ options: { value: string; label: string }[] }>()
const model = defineModel<string>()
</script>

<template>
  <div role="radiogroup" class="inline-flex max-w-full flex-wrap gap-0.5 self-start rounded-md bg-muted p-[3px] max-sm:flex max-sm:self-stretch max-sm:overflow-x-auto">
    <button
      v-for="o in options"
      :key="o.value"
      type="button"
      role="radio"
      :aria-checked="model === o.value"
      class="rounded-sm px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors aria-checked:bg-card aria-checked:text-foreground aria-checked:shadow-sm max-sm:flex-1 max-sm:whitespace-nowrap max-sm:px-2.5 max-sm:py-2"
      @click="model = o.value"
    >{{ o.label }}</button>
  </div>
</template>
