<script setup lang="ts">
defineProps<{ label: string; hint?: string; right?: string | number }>()
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex items-center justify-between gap-2">
      <Label>{{ label }}</Label>
      <span v-if="right != null" class="text-right font-mono text-xs text-muted-foreground">{{ right }}</span>
    </div>
    <slot />
    <p v-if="hint" class="text-xs text-muted-foreground">{{ hint }}</p>
  </div>
</template>
