<script setup lang="ts">
/** Đầu trang: tiêu đề, mô tả, các nút riêng của trang và nút cài đặt nhanh. */
withDefaults(defineProps<{ title: string; desc?: string; eyebrow?: string; settings?: boolean }>(), { eyebrow: 'KHU VỰC LUYỆN TẬP', settings: true })
</script>

<template>
  <header class="page-heading flex flex-wrap items-end justify-between gap-5 border-b pb-5 max-sm:flex-col max-sm:items-stretch max-sm:gap-3">
    <div class="min-w-0">
      <div class="eyebrow mb-2">MORSE <span class="opacity-60">/</span> {{ eyebrow }}</div>
      <h1 class="text-[clamp(1.8rem,3vw,2.5rem)] font-semibold leading-[1.05] tracking-[-0.055em]">{{ title }}</h1>
      <p v-if="desc" class="mt-2 max-w-[68ch] text-sm leading-6 text-muted-foreground">{{ desc }}</p>
    </div>
    <div class="flex flex-wrap items-center gap-2 max-sm:justify-between">
      <slot />
      <SettingsChip v-if="settings" />
    </div>
  </header>
</template>
