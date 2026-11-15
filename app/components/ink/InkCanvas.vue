<script setup lang="ts">
// Ô viết tay (Beta): bút/ngón tay/chuột, nét mượt theo vận tốc và áp lực, hoàn tác – làm lại, xuất PNG/SVG.
// Toạ độ lưu theo hệ logic LOGICAL×LOGICAL nên co giãn theo màn hình mà không mất nét.
import { addStroke, DEFAULT_PEN, emptyInk, isBlank, redoStroke, strokeSegments, strokesToSvg, undoStroke, type InkPoint, type InkState } from '~/utils/ink/stroke'

const LOGICAL = 200
/** 4 gạch ngang theo tỉ lệ khoảng cách 1 : 3 : 1 (khoảng giữa rộng gấp ba), tính theo % chiều cao ô. */
const GUIDE_LINES = [12, 27.2, 72.8, 88]
const props = withDefaults(defineProps<{ disabled?: boolean; penOnly?: boolean; label?: string; guide?: boolean }>(), { disabled: false, penOnly: false, label: 'Ô viết tay', guide: true })
const emit = defineEmits<{ (e: 'change', info: { empty: boolean; strokes: number }): void; (e: 'stroke-end'): void; (e: 'focus-cell'): void }>()

const canvas = ref<HTMLCanvasElement | null>(null)
const state = ref<InkState>(emptyInk())
let current: InkPoint[] | null = null
let activeId: number | null = null
let raf = 0
let dpr = 1

function ctx2d(): CanvasRenderingContext2D | null { return canvas.value?.getContext('2d') ?? null }
function setup() {
  const c = canvas.value
  if (!c) return
  dpr = Math.min(3, window.devicePixelRatio || 1)
  c.width = Math.round(LOGICAL * dpr); c.height = Math.round(LOGICAL * dpr)
  draw()
}
function paint(g: CanvasRenderingContext2D, strokes: { pts: InkPoint[] }[], color: string, scale: number) {
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = color
  for (const st of strokes) for (const s of strokeSegments(st, DEFAULT_PEN)) {
    g.lineWidth = ((s.w0 + s.w1) / 2) * scale
    g.beginPath(); g.moveTo(s.x0 * scale, s.y0 * scale); g.quadraticCurveTo(s.cx * scale, s.cy * scale, s.x1 * scale, s.y1 * scale); g.stroke()
  }
}
function draw() {
  const g = ctx2d(), c = canvas.value
  if (!g || !c) return
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height)
  const strokes = current ? [...state.value.strokes, { pts: current }] : state.value.strokes
  paint(g, strokes, window.getComputedStyle(c).color || '#111', dpr)
}
const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw() }) }
const notify = () => emit('change', { empty: isBlank(state.value.strokes), strokes: state.value.strokes.length })

function pt(e: PointerEvent): InkPoint {
  const r = canvas.value!.getBoundingClientRect()
  return { x: ((e.clientX - r.left) / r.width) * LOGICAL, y: ((e.clientY - r.top) / r.height) * LOGICAL, t: e.timeStamp, p: e.pointerType === 'pen' ? e.pressure : undefined }
}
function down(e: PointerEvent) {
  if (props.disabled || activeId != null || (props.penOnly && e.pointerType !== 'pen')) return
  if (e.pointerType === 'mouse' && e.button !== 0) return
  e.preventDefault()
  canvas.value?.setPointerCapture(e.pointerId)
  activeId = e.pointerId; current = [pt(e)]; emit('focus-cell'); schedule()
}
function move(e: PointerEvent) {
  if (e.pointerId !== activeId || !current) return
  const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : []
  for (const ev of events.length ? events : [e]) current.push(pt(ev))
  schedule()
}
function up(e: PointerEvent) {
  if (e.pointerId !== activeId || !current) return
  current.push(pt(e))
  state.value = addStroke(state.value, { pts: current })
  current = null; activeId = null; draw(); notify(); emit('stroke-end')
}
function cancel(e: PointerEvent) {
  if (e.pointerId !== activeId) return
  current = null; activeId = null; draw()
}

function undo() { state.value = undoStroke(state.value); draw(); notify() }
function redo() { state.value = redoStroke(state.value); draw(); notify() }
function clear() { state.value = emptyInk(); current = null; draw(); notify() }
/** PNG base64 thuần (không tiền tố) trên nền trắng, nét đen — dùng để gửi nhờ AI đọc. */
function toPng(size = 96): string {
  const o = document.createElement('canvas'); o.width = size; o.height = size
  const g = o.getContext('2d')!
  g.fillStyle = '#fff'; g.fillRect(0, 0, size, size)
  paint(g, state.value.strokes, '#000', size / LOGICAL * 1.25)
  return o.toDataURL('image/png').replace(/^data:image\/png;base64,/, '')
}
const toSvg = (color = '#111'): string => strokesToSvg(state.value.strokes, LOGICAL, LOGICAL, DEFAULT_PEN, color)
const isEmpty = (): boolean => isBlank(state.value.strokes)
defineExpose({ undo, redo, clear, toPng, toSvg, isEmpty })

onMounted(() => { setup(); window.addEventListener('resize', setup) })
onBeforeUnmount(() => { window.removeEventListener('resize', setup); cancelAnimationFrame(raf) })
</script>

<template>
  <div class="ink-cell relative aspect-square w-full overflow-hidden rounded-lg border bg-card text-foreground" :class="{ 'opacity-60': disabled }">
    <div v-if="guide" class="pointer-events-none absolute inset-0" aria-hidden="true">
      <span v-for="top in GUIDE_LINES" :key="top" class="absolute inset-x-2 border-t border-foreground/25" :style="{ top: `${top}%` }" />
    </div>
    <canvas
      ref="canvas" class="relative size-full touch-none select-none" role="img" :aria-label="label"
      @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="cancel" @lostpointercapture="cancel"
    />
  </div>
</template>
