<script setup lang="ts">
/**
 * Biểu đồ cột một chuỗi số liệu theo ngày (HTML/CSS, tự co giãn).
 * Theo quy chuẩn biểu đồ: cột ≤ 24px, đầu cột bo 4px (đáy vuông), lưới mảnh nhạt, chỉ ghi số ở cột cuối,
 * rê chuột / chạm để xem giá trị từng ngày; có bảng số liệu ẩn cho trình đọc màn hình.
 */
const props = withDefaults(defineProps<{
  data: { label: string; full: string; value: number; sub?: string }[]
  unit?: string; height?: number; target?: number; title: string
}>(), { unit: '', height: 150 })

const max = computed(() => {
  const m = Math.max(1, props.target ?? 0, ...props.data.map(d => d.value))
  const step = m <= 10 ? 2 : m <= 50 ? 10 : m <= 200 ? 50 : 100
  return Math.ceil((m * 1.1) / step) * step
})
const ticks = computed(() => [max.value, max.value / 2, 0])
const hover = ref<number | null>(null)
const fmt = (v: number) => (Number.isInteger(v) ? v : v.toFixed(1)).toLocaleString('vi-VN')
const showLabel = (i: number) => props.data.length <= 10 || i % 2 === (props.data.length - 1) % 2
</script>

<template>
  <figure class="m-0" :aria-label="title">
    <div class="flex gap-2">
      <!-- trục Y -->
      <div class="relative w-8 shrink-0 font-mono text-[10px] text-muted-foreground" :style="{ height: `${height}px` }" aria-hidden="true">
        <span v-for="(t, i) in ticks" :key="i" class="absolute right-0 -translate-y-1/2" :style="{ top: `${(i / (ticks.length - 1)) * 100}%` }">{{ fmt(t) }}</span>
      </div>
      <div class="min-w-0 flex-1">
        <div class="relative" :style="{ height: `${height}px` }" @mouseleave="hover = null">
          <!-- lưới -->
          <div v-for="(t, i) in ticks" :key="i" class="absolute inset-x-0 h-px bg-border/70" :style="{ top: `${(i / (ticks.length - 1)) * 100}%` }" aria-hidden="true" />
          <!-- mốc chỉ tiêu -->
          <div v-if="target" class="absolute inset-x-0 border-t border-dashed border-amber-500/70" :style="{ bottom: `${(target / max) * 100}%` }" aria-hidden="true">
            <span class="absolute -top-4 right-0 rounded bg-card px-1 text-[10px] text-amber-700 dark:text-amber-300">chỉ tiêu {{ fmt(target) }}{{ unit }}</span>
          </div>
          <div class="absolute inset-0 flex items-end gap-[2px]">
            <div v-for="(d, i) in data" :key="d.full" class="group relative flex h-full flex-1 cursor-default items-end justify-center"
              tabindex="0" :aria-label="`${d.full}: ${fmt(d.value)}${unit}${d.sub ? ', ' + d.sub : ''}`"
              @mouseenter="hover = i" @focus="hover = i" @blur="hover = null" @touchstart.passive="hover = i">
              <div class="w-full max-w-6 rounded-t-[4px] transition-colors"
                :class="i === data.length - 1 ? 'bg-primary' : hover === i ? 'bg-primary/80' : 'bg-primary/45'"
                :style="{ height: d.value > 0 ? `max(2px, ${(d.value / max) * 100}%)` : '0' }" />
              <span v-if="i === data.length - 1 && d.value > 0" class="absolute -translate-y-1 font-mono text-[11px] font-semibold" :style="{ bottom: `${(d.value / max) * 100}%` }">{{ fmt(d.value) }}</span>
              <!-- chú thích khi rê chuột -->
              <div v-if="hover === i" class="pointer-events-none absolute bottom-full z-10 mb-1 whitespace-nowrap rounded-md border bg-card px-2 py-1 text-xs shadow-md"
                :class="i < 2 ? 'left-0' : i > data.length - 3 ? 'right-0' : 'left-1/2 -translate-x-1/2'">
                <div class="font-medium">{{ d.full }}</div>
                <div><b class="font-mono">{{ fmt(d.value) }}</b>{{ unit }}<span v-if="d.sub" class="text-muted-foreground"> · {{ d.sub }}</span></div>
              </div>
            </div>
          </div>
        </div>
        <div class="mt-1 flex gap-[2px] font-mono text-[10px] text-muted-foreground" aria-hidden="true">
          <span v-for="(d, i) in data" :key="d.full" class="flex-1 truncate text-center">{{ showLabel(i) ? d.label : '' }}</span>
        </div>
      </div>
    </div>
    <table class="sr-only"><caption>{{ title }}</caption><tbody><tr v-for="d in data" :key="d.full"><th>{{ d.full }}</th><td>{{ fmt(d.value) }}{{ unit }}</td></tr></tbody></table>
  </figure>
</template>
