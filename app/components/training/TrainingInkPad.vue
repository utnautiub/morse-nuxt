<script setup lang="ts">
import { ArrowDown, ArrowRight, Check, Minimize2, RotateCcw, Trash2 } from '@lucide/vue'
import type { InkEntry } from '~/composables/useInkEntry'

/**
 * Bảng viết tay (Beta) của trang luyện thu. Hiện trên màn hình nhỏ như tấm trượt từ đáy; trên màn hình rộng là thẻ nổi
 * ở góc dưới bên phải (cột phải của chế độ tập trung, không che bảng điện ở bên trái). Viết xong thì gửi nét chữ xuống ô của bảng điện.
 */
const props = defineProps<{ entry: InkEntry }>()
interface InkApi { undo(): void; clear(): void; toPng(size?: number): string; toSvg(color?: string): string; isEmpty(): boolean }

/** Thời gian chờ sau khi nhấc bút trước khi tự gửi (đủ để viết nét thứ hai của "=", "E", "F"…). */
const AUTO_SEND_MS = 900
const canvas = ref<InkApi | null>(null)
const board = ref<HTMLElement | null>(null)
const root = ref<HTMLElement | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined
let observer: InstanceType<typeof window.ResizeObserver> | null = null

const total = computed(() => props.entry.bodySlots.length)
const title = computed(() => {
  const s = props.entry.current
  if (!s) return 'Đã đủ ô'
  if (s.kind === 'open') return 'Viết dấu mở đầu bản điện'
  if (s.kind === 'close') return 'Viết dấu kết bản điện'
  return `Viết ký tự thứ ${s.body + 1} / ${total.value}`
})
const sub = computed(() => props.entry.pending > 1 ? `Còn ${props.entry.pending} ký tự đã nghe, viết lần lượt` : props.entry.pending === 1 ? 'Vừa nghe xong — viết đi' : 'Chờ tín hiệu tiếp theo…')

// --- kéo thả và đổi cỡ (chuột, bút, cảm ứng): vị trí và độ rộng được nhớ trên thiết bị ---
interface Box { x: number; y: number; w: number }
const MIN_W = 176
const box = useLocalRef<Box | null>('ink-pad-box', null)
const boxStyle = computed(() => box.value ? { left: `${box.value.x}px`, top: `${box.value.y}px`, width: `${box.value.w}px`, right: 'auto', bottom: 'auto' } : undefined)
function clampBox(b: Box): Box {
  const vw = window.innerWidth, vh = window.innerHeight
  const w = Math.min(Math.max(b.w, MIN_W), Math.min(560, vw - 16))
  const h = root.value?.getBoundingClientRect().height ?? w + 130
  return { w, x: Math.min(Math.max(8, b.x), Math.max(8, vw - w - 8)), y: Math.min(Math.max(8, b.y), Math.max(8, vh - h - 8)) }
}
type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'
const HANDLES: Handle[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']
const HANDLE_NAMES: Record<Handle, string> = { n: 'cạnh trên', s: 'cạnh dưới', e: 'cạnh phải', w: 'cạnh trái', ne: 'góc trên phải', nw: 'góc trên trái', se: 'góc dưới phải', sw: 'góc dưới trái' }
let drag: { kind: 'move' | 'size'; handle?: Handle; id: number; sx: number; sy: number; start: Box & { h: number } } | null = null
function beginDrag(kind: 'move' | 'size', e: PointerEvent, handle?: Handle) {
  if ((e.pointerType === 'mouse' && e.button !== 0) || !root.value) return
  if (kind === 'move' && (e.target as HTMLElement).closest('button')) return
  const r = root.value.getBoundingClientRect()
  drag = { kind, handle, id: e.pointerId, sx: e.clientX, sy: e.clientY, start: { x: r.left, y: r.top, w: r.width, h: r.height } }
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  e.preventDefault()
}
/** Đổi cỡ từ một cạnh hoặc góc: cạnh/góc đối diện đứng yên (cạnh trên/dưới thì căn giữa theo chiều ngang). */
function resized(s: Box & { h: number }, handle: Handle, dx: number, dy: number): Box {
  const sx = handle.includes('e') ? 1 : handle.includes('w') ? -1 : 0
  const sy = handle.includes('s') ? 1 : handle.includes('n') ? -1 : 0
  // Ô vẽ là hình vuông nên đổi chiều cao đúng bằng đổi chiều rộng (phần đầu và nút bấm có chiều cao cố định).
  const d = (sx * dx + sy * dy) / ((sx ? 1 : 0) + (sy ? 1 : 0))
  const w = Math.min(Math.max(s.w + d, MIN_W), Math.min(560, window.innerWidth - 16))
  const h = s.h + (w - s.w)
  const x = sx < 0 ? s.x + s.w - w : sx > 0 ? s.x : s.x + (s.w - w) / 2
  const y = sy < 0 ? s.y + s.h - h : s.y
  return { x, y, w }
}
function moveDrag(e: PointerEvent) {
  if (!drag || e.pointerId !== drag.id) return
  const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy, s = drag.start
  box.value = clampBox(drag.kind === 'move' ? { x: s.x + dx, y: s.y + dy, w: s.w } : resized(s, drag.handle!, dx, dy))
}
function endDrag(e: PointerEvent) { if (drag && e.pointerId === drag.id) drag = null }
/** Nút nhanh: mở bảng ở giữa đáy màn hình, cỡ vừa phải so với chiều cao màn hình. */
async function dockBottomCenter() {
  const vw = window.innerWidth, vh = window.innerHeight
  const w = Math.max(MIN_W, Math.min(420, vw - 16, vh * 0.6 - 130))
  box.value = { x: (vw - w) / 2, y: vh, w }
  await nextTick()
  const h = root.value?.getBoundingClientRect().height ?? w + 130
  box.value = clampBox({ x: (vw - w) / 2, y: vh - h - 12, w })
}
const resetBox = () => { box.value = null }
const keepInView = () => { if (box.value) box.value = clampBox(box.value) }

const cancelTimer = () => { clearTimeout(timer); timer = undefined }
function send() {
  cancelTimer()
  const c = canvas.value, b = board.value
  if (!c || !b || c.isEmpty()) return
  const from = b.getBoundingClientRect()
  const cell = { svg: c.toSvg('currentColor'), png: c.toPng(96) }
  c.clear()
  void props.entry.submit(cell, from)
}
function onChange(info: { empty: boolean }) { props.entry.drawing = !info.empty }
function onStrokeEnd() {
  cancelTimer()
  if (props.entry.autoSend) timer = setTimeout(send, AUTO_SEND_MS)
}
function skip() { cancelTimer(); canvas.value?.clear(); props.entry.skip() }

// Chiều cao bảng cho CSS chừa chỗ ở cuối bảng điện (màn hình nhỏ): --ink-pad-h trên <body>.
function publishHeight() { document.body.style.setProperty('--ink-pad-h', `${box.value ? 0 : Math.ceil(root.value?.getBoundingClientRect().height || 0)}px`) }
watch(() => box.value === null, publishHeight)
watch(root, (el) => {
  observer?.disconnect()
  document.body.classList.toggle('ink-pad-open', !!el)
  if (!el) { document.body.style.removeProperty('--ink-pad-h'); return }
  publishHeight(); keepInView()
  if (typeof window.ResizeObserver !== 'undefined') { observer = new window.ResizeObserver(publishHeight); observer.observe(el) }
}, { flush: 'post' })
// Đổi ô đích thì bỏ hẹn giờ cũ để không gửi nhầm nét đang viết dở.
watch(() => props.entry.cursor, cancelTimer)
onMounted(() => window.addEventListener('resize', keepInView))
onBeforeUnmount(() => {
  window.removeEventListener('resize', keepInView)
  cancelTimer(); observer?.disconnect()
  document.body.classList.remove('ink-pad-open'); document.body.style.removeProperty('--ink-pad-h')
})
</script>

<template>
  <Teleport to="body">
    <Transition name="ink-pad">
      <section v-if="entry.padVisible" ref="root" class="ink-pad" :class="{ 'is-floating': box }" :style="boxStyle" role="dialog" aria-label="Bảng viết tay (Beta)" data-testid="ink-pad">
        <header class="ink-pad-head" title="Kéo để di chuyển bảng viết" @pointerdown="beginDrag('move', $event)" @pointermove="moveDrag" @pointerup="endDrag" @pointercancel="endDrag">
          <div class="min-w-0">
            <b class="ink-pad-title">{{ title }}</b>
            <small class="ink-pad-sub">{{ sub }}</small>
          </div>
          <Badge variant="secondary" class="shrink-0 uppercase tracking-wide">Beta</Badge>
          <Button type="button" size="sm" variant="ghost" class="ink-pad-reset" aria-label="Mở bảng viết ở giữa đáy màn hình" title="Mở ở giữa đáy màn hình" data-testid="ink-dock" @click="dockBottomCenter"><ArrowDown class="size-4" /></Button>
          <Button v-if="box" type="button" size="sm" variant="ghost" class="ink-pad-reset" aria-label="Đưa bảng viết về vị trí mặc định" title="Về vị trí mặc định" @click="resetBox"><Minimize2 class="size-4" /></Button>
        </header>
        <div v-if="entry.current && (entry.hintMorse || entry.hintChar)" class="ink-pad-hint" aria-live="polite">
          <b v-if="entry.hintChar" class="ink-pad-hintchar">{{ entry.current.ch }}</b>
          <MorsePattern v-if="entry.hintMorse" :ch="entry.current.ch" :abbrev="entry.abbrev" preview label="Gợi ý mã Morse của ký tự cần viết" />
        </div>
        <div ref="board" class="ink-pad-board">
          <InkCanvas ref="canvas" label="Bảng viết ký tự" @change="onChange" @focus-cell="cancelTimer" @stroke-end="onStrokeEnd" />
        </div>
        <div class="ink-pad-actions">
          <Button type="button" size="sm" variant="ghost" aria-label="Hoàn tác nét vừa viết" @click="canvas?.undo()"><RotateCcw class="size-4" /><span class="ink-pad-label">Hoàn tác</span></Button>
          <Button type="button" size="sm" variant="ghost" aria-label="Xóa bảng" @click="canvas?.clear()"><Trash2 class="size-4" /><span class="ink-pad-label">Xóa</span></Button>
          <Button type="button" size="sm" variant="ghost" aria-label="Bỏ qua ký tự này" @click="skip"><ArrowRight class="size-4" /><span class="ink-pad-label">Bỏ qua</span></Button>
          <Button type="button" size="sm" class="ink-pad-send" data-testid="ink-send" @click="send"><Check class="size-4" />Xong</Button>
        </div>
        <span
          v-for="h in HANDLES" :key="h" class="ink-pad-h" :class="`ink-pad-h-${h}`" role="separator" :aria-label="`Kéo ${HANDLE_NAMES[h]} để đổi cỡ bảng viết`"
          @pointerdown="beginDrag('size', $event, h)" @pointermove="moveDrag" @pointerup="endDrag" @pointercancel="endDrag"
        />
      </section>
    </Transition>
  </Teleport>
</template>
