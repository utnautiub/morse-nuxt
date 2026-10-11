<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{ icon: Component; label: string; value: string | number; unit?: string; sub: string; hot?: boolean }>()
</script>

<template>
  <div class="grid min-w-0 grid-cols-[auto_1fr] items-center gap-x-2.5 gap-y-0.5 rounded-lg border bg-card p-4 max-sm:p-3.5">
    <component :is="icon" class="size-[1.15rem]" :class="hot ? 'text-accent' : 'text-primary'" />
    <span class="text-xs text-muted-foreground">{{ label }}</span>
    <b class="col-span-2 mt-1 font-mono text-[2rem] leading-tight tracking-tight max-sm:text-[1.65rem]">{{ value }}<small class="ml-1.5 font-sans text-xs font-medium tracking-normal text-muted-foreground">{{ unit }}</small></b>
    <span class="col-span-2 text-xs text-muted-foreground">{{ sub }}</span>
  </div>
</template>
