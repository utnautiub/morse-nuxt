<script setup lang="ts">
import type { InkEntry } from '~/composables/useInkEntry'

/** Bảng điện cho chế độ viết tay: mỗi ký tự một ô vuông, nhóm 5 ô; dấu mở "=" và kết "+" có ô riêng ở đầu và cuối. */
const props = defineProps<{ entry: InkEntry }>()

const open = computed(() => props.entry.slots.find(s => s.kind === 'open') ?? null)
const close = computed(() => props.entry.slots.find(s => s.kind === 'close') ?? null)
const groups = computed(() => {
  const out: typeof props.entry.slots[] = []
  for (const s of props.entry.slots) if (s.kind === 'body') (out[s.group] ||= []).push(s)
  return out.map((g, index) => ({ index, slots: g })).filter(g => g.slots.length)
})
const reviewing = computed(() => props.entry.phase === 'review')

function cellOf(n: number) { return props.entry.cells[n] }
function state(slot: { n: number; kind: string; body: number }) {
  const c = cellOf(slot.n)
  if (reviewing.value && slot.kind === 'body' && c?.svg) return `is-${props.entry.markOf(slot.body)}`
  if (!c) return slot.n === props.entry.cursor ? 'is-next' : ''
  if (c.skipped) return 'is-skipped'
  return c.landed ? 'is-filled' : 'is-incoming'
}
function onTap(slot: { kind: string; body: number; n: number }) {
  if (reviewing.value && slot.kind === 'body' && cellOf(slot.n)?.svg) props.entry.cycleMark(slot.body)
}
const readOf = (body: number) => props.entry.reads[body]
</script>

<template>
  <div class="ink-sheet" role="group" aria-label="Bảng điện viết tay">
    <div v-if="open" class="ink-sheet-end">
      <span class="ink-sheet-tag">Đầu</span>
      <button type="button" class="ink-slot" :class="state(open)" :data-ink-slot="open.n" disabled aria-label="Ô dấu mở đầu bản điện">
        <!-- eslint-disable-next-line vue/no-v-html -- SVG do chính bảng viết sinh ra (chỉ số liệu nét), không có nội dung người dùng nhập vào -->
        <span v-if="cellOf(open.n)?.landed && cellOf(open.n)?.svg" class="ink-slot-art" v-html="cellOf(open.n)!.svg" />
        <span v-else-if="cellOf(open.n)?.skipped" class="ink-slot-ghost">—</span>
      </button>
    </div>
    <div v-for="g in groups" :key="g.index" class="ink-sheet-group" :aria-label="`Nhóm ${g.index + 1}`">
      <span class="ink-sheet-gnum">{{ g.index + 1 }}</span>
      <button
        v-for="slot in g.slots" :key="slot.n" type="button" class="ink-slot" :class="state(slot)" :data-ink-slot="slot.n"
        :disabled="!reviewing || !cellOf(slot.n)?.svg || entry.graded" :aria-label="`Ô ${g.index + 1}.${slot.pos + 1}`" @click="onTap(slot)"
      >
        <span v-if="cellOf(slot.n)?.landed && cellOf(slot.n)?.svg" class="ink-slot-art" v-html="cellOf(slot.n)!.svg" />
        <span v-else-if="cellOf(slot.n)?.skipped" class="ink-slot-ghost">—</span>
        <small v-if="reviewing && (cellOf(slot.n)?.svg || cellOf(slot.n)?.skipped)" class="ink-slot-key">{{ slot.ch }}<template v-if="readOf(slot.body) && readOf(slot.body) !== slot.ch"> · AI: {{ readOf(slot.body) }}</template></small>
      </button>
    </div>
    <div v-if="close" class="ink-sheet-end">
      <span class="ink-sheet-tag">Kết</span>
      <button type="button" class="ink-slot" :class="state(close)" :data-ink-slot="close.n" disabled aria-label="Ô dấu kết bản điện">
        <span v-if="cellOf(close.n)?.landed && cellOf(close.n)?.svg" class="ink-slot-art" v-html="cellOf(close.n)!.svg" />
        <span v-else-if="cellOf(close.n)?.skipped" class="ink-slot-ghost">—</span>
      </button>
    </div>
  </div>
</template>
