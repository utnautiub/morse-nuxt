<script setup lang="ts">
import type { AlignResult } from '~/types'

/** Dòng tóm tắt kết quả: đúng / sai / bỏ sót / thừa và các ký tự cần chú ý. */
const props = defineProps<{ r: AlignResult }>()
const attention = computed(() =>
  Object.entries(props.r.per).filter(([, [n, ok]]) => ok < n).sort((a, b) => a[1][1] / a[1][0] - b[1][1] / b[1][0]).slice(0, 5)
    .map(([c, [n, ok]]) => `${c} (${ok}/${n})`).join(', '))
</script>

<template>
  <div class="flex flex-wrap items-center gap-2 text-sm">
    <Badge variant="success">Đúng {{ r.correct }}</Badge>
    <Badge variant="destructive">Sai {{ r.wrong }}</Badge>
    <Badge variant="outline">Bỏ sót {{ r.missed }}</Badge>
    <Badge v-if="r.extra > 0" variant="outline">Thừa {{ r.extra }}</Badge>
    <span v-if="attention" class="text-muted-foreground">Cần chú ý: {{ attention }}</span>
  </div>
</template>
