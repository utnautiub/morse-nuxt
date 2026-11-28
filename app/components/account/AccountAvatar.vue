<script setup lang="ts">
/**
 * Ảnh đại diện chung của hệ thống (người dùng chưa có ảnh riêng): hình người + sóng tín hiệu + thẻ "· −".
 * Vẽ bằng SVG theo màu chủ đạo nên tự đổi theo bảng màu giao diện.
 */
defineProps<{ title?: string }>()
const uid = `av${Math.random().toString(36).slice(2, 8)}`
</script>

<template>
  <svg viewBox="0 0 80 80" role="img" :aria-label="title || 'Ảnh đại diện'" class="block shrink-0">
    <defs>
      <linearGradient :id="`${uid}g`" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="hsl(var(--primary))" />
        <stop offset="1" stop-color="hsl(var(--primary))" stop-opacity=".78" />
      </linearGradient>
      <clipPath :id="`${uid}c`"><rect width="80" height="80" rx="22" /></clipPath>
    </defs>
    <g :clip-path="`url(#${uid}c)`">
      <rect width="80" height="80" :fill="`url(#${uid}g)`" />
      <!-- Sóng tín hiệu góc trên phải -->
      <g fill="none" stroke="hsl(var(--primary-foreground))" stroke-linecap="round" stroke-width="3">
        <path d="M60 10 a12 12 0 0 1 10 10" opacity=".55" />
        <path d="M60 2 a20 20 0 0 1 18 18" opacity=".3" />
      </g>
      <circle cx="61" cy="19" r="2.6" fill="hsl(var(--primary-foreground))" opacity=".7" />
      <!-- Hình người -->
      <circle cx="40" cy="33" r="13" fill="hsl(var(--primary-foreground))" />
      <path d="M12 84 C12 62 25 52 40 52 C55 52 68 62 68 84 Z" fill="hsl(var(--primary-foreground))" />
      <!-- Thẻ tín hiệu "· −" trên ngực -->
      <rect x="29" y="63" width="22" height="9" rx="4.5" fill="hsl(var(--primary))" />
      <circle cx="34" cy="67.5" r="1.9" fill="hsl(var(--primary-foreground))" />
      <rect x="38.5" y="65.6" width="9" height="3.8" rx="1.9" fill="hsl(var(--primary-foreground))" />
    </g>
  </svg>
</template>
