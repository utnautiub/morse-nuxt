<script setup lang="ts">
defineProps<{ label: string; hint?: string }>()
const model = defineModel<boolean>({ default: false })
const id = useId()
</script>

<template>
  <div class="flex items-center justify-between gap-3 py-0.5">
    <div class="min-w-0">
      <label :for="id" class="cursor-pointer text-sm font-medium leading-snug">{{ label }}</label>
      <p v-if="hint" class="text-xs text-muted-foreground">{{ hint }}</p>
    </div>
    <Switch :id="id" v-model="model" />
  </div>
</template>
