<script setup lang="ts">
defineProps<{ tabs: { value: string; label: string }[] }>()
const model = defineModel<string>()
</script>

<template>
  <div class="min-w-0">
    <div role="tablist" class="inline-flex max-w-full gap-0.5 rounded-md bg-muted p-[3px] max-sm:flex max-sm:w-full max-sm:overflow-x-auto">
      <button
        v-for="t in tabs"
        :key="t.value"
        type="button"
        role="tab"
        :aria-selected="model === t.value"
        class="rounded-sm px-4 py-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors aria-selected:bg-card aria-selected:text-foreground aria-selected:shadow-sm max-sm:flex-1 max-sm:px-3 max-sm:py-2"
        @click="model = t.value"
      >{{ t.label }}</button>
    </div>
    <div class="mt-4"><slot /></div>
  </div>
</template>
