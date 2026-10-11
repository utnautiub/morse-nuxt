<script setup lang="ts">
/** Dòng gợi ý phím tắt (ẩn trên thiết bị cảm ứng). */
defineProps<{ items: [string, string][] }>()
</script>

<template>
  <p class="text-xs leading-7 text-muted-foreground [@media(hover:none)]:hidden">
    Phím tắt:
    <span v-for="(it, i) in items" :key="it[0]"><Kbd>{{ it[0] }}</Kbd> {{ it[1] }}<template v-if="i < items.length - 1"> · </template></span>
  </p>
</template>
