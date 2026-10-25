<script setup lang="ts">
/** Bản điện theo nhóm; ký tự đã phát/đọc được tô màu, ký tự hiện tại nổi bật. */
const props = withDefaults(defineProps<{
  src: string; curSrcIdx?: number; hidden?: boolean; skip?: number; counts?: boolean; empty?: string
}>(), { curSrcIdx: -1, skip: 0, counts: true })

const mobile = useMobile()
const per = computed(() => (mobile.value ? 2 : 5))
const rows = computed(() => {
  const groups: { g: string; i: number }[] = []
  let off = 0
  for (const g of props.src.split(' ').filter(Boolean)) {
    const i = props.src.indexOf(g, off)
    groups.push({ g, i }); off = i + g.length
  }
  const out: { g: string; i: number }[][] = []
  for (let i = 0; i < groups.length; i += per.value) out.push(groups.slice(i, i + per.value))
  return out
})
/** Số thứ tự nhóm ở cuối hàng; bỏ dấu khung đầu/cuối khi đang phát đầu bản điện. */
const countAt = (ri: number, len: number): number | '' => {
  if (!props.counts) return ''
  const tokens = props.src.split(' ').filter(Boolean)
  const rowEnd = Math.min(tokens.length, ri * per.value + len)
  const countEnd = props.skip > 0 ? Math.min(rowEnd, tokens.length - 1) : rowEnd
  const last = Math.max(0, countEnd - props.skip)
  return last > 0 && last % 10 === 0 ? last : ''
}
</script>

<template>
  <div v-if="!src" class="rounded-lg border bg-muted/50 px-4 py-6 text-center text-sm text-muted-foreground">
    {{ empty || 'Chưa có bản điện. Nhấn “Bản điện mới”.' }}
  </div>
  <div v-else-if="hidden" class="rounded-lg border bg-muted/50 px-4 py-6 text-center text-sm text-muted-foreground">
    Bản điện đang ẩn để bạn thu tai. Bấm “Hiện” để xem.
  </div>
  <div v-else role="region" aria-label="Bản điện" class="max-h-90 overflow-auto rounded-lg border bg-muted/50 px-4 py-3.5 font-mono text-base max-sm:px-3 max-sm:py-3">
    <div v-for="(row, ri) in rows" :key="ri" class="flex justify-between gap-4 py-0.5">
      <div class="flex flex-wrap gap-x-5 gap-y-0.5 max-sm:gap-x-4">
        <span v-for="(o, gi) in row" :key="gi" class="msg-grp font-medium tracking-[0.14em] max-sm:tracking-[0.1em]">
          <span v-for="(c, k) in [...o.g]" :key="k" :class="{ played: o.i + k < curSrcIdx, cur: o.i + k === curSrcIdx }">{{ c }}</span>
        </span>
      </div>
      <span class="min-w-[2ch] text-right text-xs text-muted-foreground">{{ countAt(ri, row.length) }}</span>
    </div>
  </div>
</template>
