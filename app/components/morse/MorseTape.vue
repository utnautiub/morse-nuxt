<script setup lang="ts">
import type { Timeline } from '~/types'

/** Băng giấy Morse: cửa sổ vài ký tự quanh ký tự đang phát. */
const props = defineProps<{ tl: Timeline; idx: number; abbrev?: boolean; compact?: boolean }>()
const mobile = useMobile()
const win = computed(() => (mobile.value ? 5 : 9))
const start = computed(() => {
  const n = props.tl.chars.length
  return Math.max(0, Math.min(props.idx < 0 ? 0 : props.idx - 2, Math.max(0, n - win.value)))
})
const cells = computed(() => props.tl.chars.slice(start.value, start.value + win.value))
</script>

<template>
  <div class="tape flex min-h-22 items-center gap-1 overflow-hidden rounded-lg border px-2 py-4 max-sm:justify-center" aria-hidden="true">
    <span v-if="!cells.length" class="px-3 text-sm text-muted-foreground">Chưa có tín hiệu</span>
    <MorseGlyph v-for="(c, k) in cells" :key="start + k" :ch="c.ch" :abbrev="abbrev" :active="start + k === idx" :compact="compact" />
  </div>
</template>
