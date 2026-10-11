<script setup lang="ts">
const props = defineProps<{ elapsed: number; total: number }>()
const pct = computed(() => (props.total ? (props.elapsed / props.total) * 100 : 0))
</script>

<template>
  <div class="flex items-center gap-3">
    <span class="w-12 shrink-0 font-mono text-sm tabular-nums">{{ fmtTime(elapsed) }}</span>
    <Progress :value="pct" class="grow" />
    <span class="w-12 shrink-0 font-mono text-sm tabular-nums text-muted-foreground">{{ fmtTime(total) }}</span>
  </div>
</template>
