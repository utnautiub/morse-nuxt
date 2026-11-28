<script setup lang="ts">
/** Khung chờ cho bảng khi chưa có dữ liệu (tránh màn hình trắng). */
withDefaults(defineProps<{ rows?: number; cols?: number }>(), { rows: 5, cols: 5 })
</script>

<template>
  <tr v-for="r in rows" :key="r" aria-hidden="true">
    <td v-for="c in cols" :key="c">
      <div class="h-3.5 animate-pulse rounded bg-muted" :style="{ width: `${c === 1 ? 70 : 35 + ((r * 7 + c * 13) % 40)}%` }" />
      <div v-if="c === 1" class="mt-2 h-2.5 w-1/3 animate-pulse rounded bg-muted/70" />
    </td>
  </tr>
</template>
