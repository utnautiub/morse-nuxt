<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue'

/**
 * Thanh phân trang dưới bảng (dùng chung toàn hệ thống, đi cùng `usePaged`).
 * Ẩn hẳn khi danh sách vừa một trang nhỏ nhất (≤ 10 dòng) để bảng ngắn không bị rối.
 */
const props = withDefaults(defineProps<{ total: number; pageCount: number; sizes?: number[]; unit?: string }>(), { sizes: () => [10, 20, 50, 100], unit: 'dòng' })
const page = defineModel<number>('page', { required: true })
const size = defineModel<number>('size', { required: true })

const visible = computed(() => props.total > Math.min(...props.sizes))
const start = computed(() => (props.total ? (page.value - 1) * size.value + 1 : 0))
const end = computed(() => Math.min(page.value * size.value, props.total))
const sizeOptions = computed(() => props.sizes.map(n => ({ value: String(n), label: `${n} ${props.unit}` })))
/** Số trang hiển thị: 1 … (trang hiện tại ±1) … cuối. */
const pages = computed<(number | '…')[]>(() => {
  const n = props.pageCount, p = page.value
  if (n <= 7) return Array.from({ length: n }, (_, i) => i + 1)
  const out: (number | '…')[] = [1]
  const a = Math.max(2, Math.min(p - 1, n - 4)), b = Math.min(n - 1, Math.max(p + 1, 5))
  if (a > 2) out.push('…')
  for (let i = a; i <= b; i++) out.push(i)
  if (b < n - 1) out.push('…')
  out.push(n)
  return out
})
const go = (p: number) => { page.value = Math.min(props.pageCount, Math.max(1, p)) }
</script>

<template>
  <nav v-if="visible" class="table-pager" aria-label="Phân trang">
    <p class="m-0 text-xs text-muted-foreground">Đang xem <b class="font-mono text-foreground">{{ start }}–{{ end }}</b> / {{ total }} {{ unit }}</p>
    <div class="flex flex-wrap items-center gap-2">
      <Select :model-value="String(size)" :options="sizeOptions" class="w-[118px]" aria-label="Số dòng mỗi trang" @update:model-value="(v) => size = Number(v) || size" />
      <div class="flex items-center gap-1">
        <Button variant="outline" size="icon-sm" aria-label="Trang trước" :disabled="page <= 1" @click="go(page - 1)"><ChevronLeft /></Button>
        <template v-for="(p, i) in pages" :key="`${p}-${i}`">
          <span v-if="p === '…'" class="px-1 text-xs text-muted-foreground" aria-hidden="true">…</span>
          <button v-else type="button" class="history-page-number" :class="{ 'is-current': p === page }" :aria-current="p === page ? 'page' : undefined" :aria-label="`Trang ${p}`" @click="go(p)">{{ p }}</button>
        </template>
        <Button variant="outline" size="icon-sm" aria-label="Trang sau" :disabled="page >= pageCount" @click="go(page + 1)"><ChevronRight /></Button>
      </div>
    </div>
  </nav>
</template>
