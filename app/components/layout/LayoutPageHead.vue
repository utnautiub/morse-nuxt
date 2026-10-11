<script setup lang="ts">
/** Đầu trang: tiêu đề, mô tả, các nút riêng của trang và nút cài đặt nhanh. */
defineProps<{ title: string; desc?: string }>()
</script>

<template>
  <header class="flex flex-wrap items-start justify-between gap-4 max-sm:flex-col max-sm:items-stretch max-sm:gap-3">
    <div>
      <h1 class="text-[1.75rem] font-bold leading-tight tracking-tight max-sm:text-2xl">{{ title }}</h1>
      <p v-if="desc" class="mt-1.5 max-w-prose text-muted-foreground max-sm:text-sm">{{ desc }}</p>
    </div>
    <div class="flex flex-wrap items-center gap-2 max-sm:justify-between">
      <slot />
      <SettingsChip />
    </div>
  </header>
</template>
