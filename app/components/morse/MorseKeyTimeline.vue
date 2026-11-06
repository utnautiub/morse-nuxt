<script setup lang="ts">
import { LANES, layoutReview, reviewGeometry, type KeyingAnalysis, type KeyMark } from '~/utils/morse'

/**
 * Dạng sóng vuông của tín hiệu phát: lên khi nhấn, xuống khi nhả.
 * - live: cửa sổ trượt theo thời gian thực, mép phải là hiện tại.
 * - xem lại: toàn bộ bài, cuộn ngang. Có nhãn lỗi (Dính, Rời, Méo…) ngay trên chỗ lỗi, chữ đã giải mã ngay dưới sóng,
 *   trục thời gian và con trỏ phát. Bấm vào bất kỳ đâu để nghe/đặt lại vị trí.
 */
const props = withDefaults(defineProps<{
  marks: KeyMark[]
  /** Thời điểm (ms) đang giữ phím, hoặc null. */
  openDown?: number | null
  nowMs?: number
  live?: boolean
  windowMs?: number
  analysis?: KeyingAnalysis | null
  /** Xem lại: vị trí con trỏ phát (ms), ví dụ khi nghe lại tệp âm thanh. */
  cursorMs?: number | null
}>(), { openDown: null, nowMs: 0, live: false, windowMs: 10000, analysis: null, cursorMs: null })
const emit = defineEmits<{ seek: [ms: number] }>()

// ---------------------------------------------------------------- trực tiếp
const LH = 128, LHIGH = 28, LLOW = 100
const liveStart = computed(() => props.nowMs - props.windowMs)
const liveX = (ms: number): number => Math.round((ms - liveStart.value) * (1000 / props.windowMs) * 10) / 10
const liveSegments = computed(() => {
  const list = props.marks.map((m, i) => ({ down: m.down, up: m.up, i }))
  if (props.openDown !== null) list.push({ down: props.openDown, up: props.nowMs, i: list.length })
  return list.filter(s => s.up >= liveStart.value)
})
const liveWave = computed(() => {
  let d = `M0 ${LLOW}`
  for (const s of liveSegments.value) {
    const a = liveX(s.down), b = Math.max(a + 1, liveX(s.up))
    d += ` L${a} ${LLOW} L${a} ${LHIGH} L${b} ${LHIGH} L${b} ${LLOW}`
  }
  return `${d} L1000 ${LLOW}`
})
const liveTicks = computed(() => {
  const out: number[] = []
  for (let t = Math.max(0, Math.ceil(liveStart.value / 1000) * 1000); t <= props.nowMs; t += 1000) out.push(liveX(t))
  return out
})

// ---------------------------------------------------------------- xem lại
const scroller = ref<HTMLElement | null>(null)
const scrollLeft = ref(0)
const viewW = ref(1400)
/** scrollLeft làm tròn theo nấc 200 px để không vẽ lại ở mỗi sự kiện cuộn. */
function syncView() {
  const el = scroller.value
  if (!el) return
  scrollLeft.value = Math.floor(el.scrollLeft / 200) * 200
  viewW.value = el.clientWidth || 1400
}
let resizeObserver: ResizeObserver | null = null
onMounted(() => {
  syncView()
  if (window.ResizeObserver && scroller.value) { resizeObserver = new window.ResizeObserver(syncView); resizeObserver.observe(scroller.value) }
})
onBeforeUnmount(() => resizeObserver?.disconnect())

const geo = computed(() => reviewGeometry(props.analysis, props.marks.at(-1)?.up ?? 0, props.marks[0]?.down ?? 0))
/** Chỉ vẽ phần đang nhìn thấy (cộng lề): bài dài có hàng chục nghìn tín hiệu. */
const MARGIN_PX = 600
const visible = computed<[number, number]>(() => [
  (scrollLeft.value - MARGIN_PX) / geo.value.pxPerMs + geo.value.viewStart,
  (scrollLeft.value + viewW.value + MARGIN_PX) / geo.value.pxPerMs + geo.value.viewStart,
])
const layout = computed(() => (props.analysis && !props.live ? layoutReview(props.analysis, geo.value, visible.value, props.cursorMs) : null))

function onClick(e: MouseEvent) {
  const rect = (e.currentTarget as SVGElement).getBoundingClientRect()
  emit('seek', Math.max(0, (e.clientX - rect.left) / geo.value.pxPerMs + geo.value.viewStart))
}
// Con trỏ ra khỏi vùng nhìn thấy thì cuộn theo.
watch(() => props.cursorMs, (ms) => {
  const el = scroller.value
  if (props.live || ms === null || !el) return
  const px = (ms - geo.value.viewStart) * geo.value.pxPerMs
  if (px < el.scrollLeft + 24 || px > el.scrollLeft + el.clientWidth - 48) el.scrollLeft = Math.max(0, px - el.clientWidth * 0.3)
})

const label = computed(() => `Dạng sóng tín hiệu: ${props.marks.length} lần nhấn${props.analysis && !props.live ? `, ${props.analysis.issues.length} lỗi được đánh dấu` : ''}`)
</script>

<template>
  <div>
    <!-- ================= TRỰC TIẾP ================= -->
    <div v-if="live" class="relative overflow-hidden rounded-lg border bg-background">
      <svg :viewBox="`0 0 1000 ${LH}`" preserveAspectRatio="none" class="block h-32 w-full" role="img" :aria-label="label">
        <line v-for="(tx, k) in liveTicks" :key="`t${k}`" :x1="tx" :x2="tx" y1="0" :y2="LH" class="stroke-border" stroke-width="1" vector-effect="non-scaling-stroke" />
        <line x1="0" x2="1000" :y1="LLOW" :y2="LLOW" class="stroke-border" stroke-width="1" vector-effect="non-scaling-stroke" />
        <rect v-for="s in liveSegments" :key="`s${s.i}`" :x="liveX(s.down)" :y="LHIGH" :width="Math.max(1, liveX(s.up) - liveX(s.down))" :height="LLOW - LHIGH" class="fill-primary/20" />
        <path :d="liveWave" fill="none" class="stroke-foreground" stroke-width="2" stroke-linejoin="miter" vector-effect="non-scaling-stroke" />
        <line x1="999" x2="999" y1="0" :y2="LH" class="stroke-amber-500" stroke-width="2" vector-effect="non-scaling-stroke" />
      </svg>
      <p v-if="!marks.length && openDown === null" class="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted-foreground">Nhấn và giữ phím Space để bắt đầu phát</p>
    </div>

    <!-- ================= XEM LẠI ================= -->
    <template v-else-if="layout">
      <div ref="scroller" class="overflow-x-auto rounded-lg border bg-background" @scroll.passive="syncView">
        <svg :width="geo.width" :height="geo.height" :viewBox="`0 0 ${geo.width} ${geo.height}`" class="block cursor-pointer select-none" role="img" :aria-label="label" @click="onClick">
          <!-- trục thời gian -->
          <g v-for="(t, k) in layout.ticks" :key="`t${k}`">
            <line :x1="t.x" :x2="t.x" :y1="LANES.high - 8" :y2="LANES.axis - 12" class="stroke-border" stroke-width="1" />
            <text :x="t.x + 3" :y="LANES.axis" font-size="10" class="fill-muted-foreground font-mono">{{ t.label }}</text>
          </g>
          <line x1="0" :x2="geo.width" :y1="LANES.low" :y2="LANES.low" class="stroke-border" stroke-width="1" />

          <!-- khoảng nghỉ bị lỗi -->
          <rect v-for="(b, k) in layout.bands" :key="`b${k}`" :x="b.x" :y="LANES.high - 8" :width="b.w" :height="LANES.low - LANES.high + 16" :class="b.tone === 'warn' ? 'fill-amber-500/20' : 'fill-destructive/15'" />

          <!-- tín hiệu -->
          <rect
            v-for="m in layout.marks" :key="`m${m.index}`"
            :x="m.x" :y="LANES.high" :width="m.w" :height="LANES.low - LANES.high" rx="1"
            :class="m.flagged ? 'fill-destructive/30 stroke-destructive' : m.kind === 'ta' ? 'fill-primary/25' : 'fill-primary/12'"
            stroke-width="1.5"
          />
          <path :d="layout.wave" fill="none" class="stroke-foreground" stroke-width="2" stroke-linejoin="miter" />

          <!-- nhãn lỗi -->
          <g v-for="(l, k) in layout.labels" :key="`l${k}`">
            <line :x1="l.targetX" :x2="l.targetX" :y1="(l.row === 0 ? LANES.labelRow1 : LANES.labelRow2) + 18" :y2="LANES.high - 2" :class="l.tone === 'warn' ? 'stroke-amber-500' : 'stroke-destructive'" stroke-width="1" stroke-dasharray="2 2" />
            <rect :x="l.x" :y="l.row === 0 ? LANES.labelRow1 : LANES.labelRow2" :width="l.w" height="18" rx="9" :class="l.tone === 'warn' ? 'fill-amber-500' : 'fill-destructive'" />
            <text :x="l.x + l.w / 2" :y="(l.row === 0 ? LANES.labelRow1 : LANES.labelRow2) + 12.5" font-size="10.5" font-weight="600" text-anchor="middle" :class="l.tone === 'warn' ? 'fill-black' : 'fill-white'">{{ l.text }}</text>
          </g>

          <!-- chữ đã giải mã -->
          <text
            v-for="(c, k) in layout.letters" :key="`c${k}`"
            :x="c.x" :y="LANES.letters + 12" font-size="14" text-anchor="middle"
            :class="c.flagged || c.invalid ? 'fill-destructive font-bold' : 'fill-foreground'" class="font-mono"
          >{{ c.text }}</text>

          <!-- con trỏ phát -->
          <g v-if="layout.cursorX !== null">
            <line :x1="layout.cursorX" :x2="layout.cursorX" y1="0" :y2="geo.height" class="stroke-amber-500" stroke-width="2" />
            <path :d="`M${layout.cursorX - 6} 0 L${layout.cursorX + 6} 0 L${layout.cursorX} 9 Z`" class="fill-amber-500" />
          </g>
        </svg>
      </div>
      <ul class="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground" aria-label="Chú giải">
        <li class="flex items-center gap-1.5"><span class="h-3 w-3 rounded-sm bg-primary/15 ring-1 ring-foreground/40" />Tích</li>
        <li class="flex items-center gap-1.5"><span class="h-3 w-5 rounded-sm bg-primary/25 ring-1 ring-foreground/40" />Tà</li>
        <li class="flex items-center gap-1.5"><span class="h-3 w-5 rounded-sm bg-destructive/30 ring-1 ring-destructive" />Lỗi (dính, rời, méo, nhầm)</li>
        <li class="flex items-center gap-1.5"><span class="h-3 w-5 rounded-sm bg-amber-500/25 ring-1 ring-amber-500" />Lửng lơ, chưa rõ dính hay rời</li>
        <li class="flex items-center gap-1.5"><span class="h-3.5 w-0.5 bg-amber-500" />Vị trí đang phát</li>
        <li class="ml-auto font-mono text-[10px]">CHỮ GIẢI MÃ NẰM DƯỚI SÓNG</li>
      </ul>
    </template>
  </div>
</template>
