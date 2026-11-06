<script setup lang="ts">
import { Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from '@lucide/vue'

/**
 * Trình phát âm thanh tùy chỉnh cho trang chấm tệp: thay cho điều khiển mặc định của trình duyệt.
 * - Con trỏ vị trí (emit `cursor`, ms) cập nhật liên tục khi đang phát, kể cả sau khi tua.
 * - Thanh tiến trình có đánh dấu các vị trí lỗi (markers) để bấm nghe lại ngay.
 * - Tốc độ phát chậm lại để nghe kỹ đoạn khó. Gọi `seek(ms)` từ bên ngoài để phát từ một vị trí.
 */
const props = withDefaults(defineProps<{
  src: string
  /** Các vị trí lỗi (ms) hiển thị trên thanh tiến trình. */
  markers?: Array<{ ms: number; tone: 'err' | 'warn' }>
}>(), { markers: () => [] })
const emit = defineEmits<{ cursor: [ms: number]; ready: [seconds: number] }>()

const audio = ref<HTMLAudioElement | null>(null)
const track = ref<HTMLElement | null>(null)
const playing = ref(false)
const current = ref(0)
const duration = ref(0)
const rate = ref(1)
const volume = ref(1)
const muted = ref(false)
const dragging = ref(false)
const rates = [0.5, 0.75, 1, 1.25, 1.5]
let raf = 0

const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x))
const clock = (sec: number): string => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`
const ratio = computed(() => (duration.value > 0 ? clamp(current.value / duration.value, 0, 1) : 0))
const markerPos = computed(() => (duration.value > 0
  ? props.markers.filter(m => m.ms / 1000 <= duration.value).map(m => ({ left: `${(m.ms / 1000 / duration.value) * 100}%`, tone: m.tone }))
  : []))

function sync() {
  const el = audio.value
  if (!el) return
  current.value = el.currentTime
  emit('cursor', el.currentTime * 1000)
}
/** Vòng cập nhật mượt: chạy khi đang phát; KHÔNG dừng khi tua (tua lúc đang phát vẫn phải chạy tiếp). */
function loop() {
  sync()
  if (audio.value && !audio.value.paused && !audio.value.ended) raf = requestAnimationFrame(loop)
}
function startLoop() { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop) }

function onLoaded() {
  const el = audio.value
  if (!el) return
  duration.value = Number.isFinite(el.duration) ? el.duration : 0
  el.playbackRate = rate.value
  emit('ready', duration.value)
}
const onPlaying = () => { playing.value = true; startLoop() }
const onPause = () => { playing.value = false; cancelAnimationFrame(raf); sync() }

async function toggle() {
  const el = audio.value
  if (!el) return
  if (el.paused) { try { await el.play() } catch { /* trình duyệt chặn phát tự động: bỏ qua */ } } else el.pause()
}
function skip(deltaSec: number) {
  const el = audio.value
  if (!el) return
  el.currentTime = clamp(el.currentTime + deltaSec, 0, duration.value || el.currentTime + deltaSec)
  sync()
}
/** Phát từ vị trí `ms` (lùi một chút để nghe trọn đoạn). */
function seek(ms: number, lead = 400) {
  const el = audio.value
  if (!el) return
  el.currentTime = clamp(ms / 1000 - lead / 1000, 0, duration.value || Infinity)
  sync()
  void el.play().catch(() => {})
}
function setRate(r: number) {
  rate.value = r
  if (audio.value) audio.value.playbackRate = r
}
function setVolume(v: number) {
  volume.value = v
  muted.value = v === 0
  if (audio.value) { audio.value.volume = v; audio.value.muted = muted.value }
}
function toggleMute() {
  muted.value = !muted.value
  if (audio.value) audio.value.muted = muted.value
}

// Kéo thanh tiến trình
function ratioAt(e: PointerEvent): number {
  const r = track.value!.getBoundingClientRect()
  return clamp((e.clientX - r.left) / r.width, 0, 1)
}
function scrub(e: PointerEvent) {
  const el = audio.value
  if (!el || !duration.value) return
  el.currentTime = ratioAt(e) * duration.value
  sync()
}
function onDown(e: PointerEvent) { dragging.value = true; track.value?.setPointerCapture(e.pointerId); scrub(e) }
function onMove(e: PointerEvent) { if (dragging.value) scrub(e) }
function onUp() { dragging.value = false }
function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') { e.preventDefault(); skip(5) }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); skip(-5) }
  else if (e.key === 'Home') { e.preventDefault(); skip(-1e9) }
  else if (e.key === 'End') { e.preventDefault(); skip(1e9) }
}

watch(() => props.src, () => { playing.value = false; current.value = 0; duration.value = 0; cancelAnimationFrame(raf) })
onBeforeUnmount(() => { cancelAnimationFrame(raf); audio.value?.pause() })
defineExpose({ seek, toggle })
</script>

<template>
  <div class="rounded-xl border bg-card p-4" data-guide="audio-player">
    <audio ref="audio" :src="src" preload="metadata" @loadedmetadata="onLoaded" @durationchange="onLoaded" @playing="onPlaying" @pause="onPause" @ended="onPause" @seeked="sync" />

    <div class="flex items-center gap-3">
      <button type="button" class="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm transition active:scale-95 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2" :aria-label="playing ? 'Tạm dừng' : 'Phát'" @click="toggle">
        <component :is="playing ? Pause : Play" class="size-5" :class="playing ? '' : 'translate-x-px'" fill="currentColor" />
      </button>
      <button type="button" class="grid size-9 shrink-0 place-items-center rounded-full border text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="Lùi 5 giây" title="Lùi 5 giây" @click="skip(-5)"><RotateCcw class="size-4" /></button>
      <button type="button" class="grid size-9 shrink-0 place-items-center rounded-full border text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="Tiến 5 giây" title="Tiến 5 giây" @click="skip(5)"><RotateCw class="size-4" /></button>

      <div class="min-w-0 flex-1">
        <div
          ref="track"
          class="group relative h-7 cursor-pointer touch-none select-none"
          role="slider" tabindex="0" aria-label="Vị trí phát" :aria-valuemin="0" :aria-valuemax="Math.round(duration)" :aria-valuenow="Math.round(current)" :aria-valuetext="`${clock(current)} trên ${clock(duration)}`"
          @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp" @keydown="onKey"
        >
          <div class="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-muted">
            <div class="h-full rounded-full bg-primary" :style="{ width: `${ratio * 100}%` }" />
          </div>
          <span v-for="(m, k) in markerPos" :key="k" class="absolute top-1/2 h-4 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full" :class="m.tone === 'warn' ? 'bg-amber-500' : 'bg-destructive'" :style="{ left: m.left }" aria-hidden="true" />
          <span class="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-background shadow transition-transform group-hover:scale-110" :class="dragging ? 'scale-125' : ''" :style="{ left: `${ratio * 100}%` }" aria-hidden="true" />
        </div>
        <div class="mt-0.5 flex justify-between font-mono text-[11px] tabular-nums text-muted-foreground"><span>{{ clock(current) }}</span><span>{{ clock(duration) }}</span></div>
      </div>
    </div>

    <div class="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t pt-3">
      <div class="flex items-center gap-1.5" role="group" aria-label="Tốc độ phát">
        <span class="mr-1 text-[11px] text-muted-foreground">Tốc độ</span>
        <button v-for="r in rates" :key="r" type="button" class="rounded-md border px-2 py-1 font-mono text-[11px] transition-colors" :class="rate === r ? 'border-foreground/50 bg-muted font-semibold text-foreground' : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground'" :aria-pressed="rate === r" @click="setRate(r)">{{ r }}×</button>
      </div>
      <div class="flex items-center gap-2">
        <button type="button" class="grid size-8 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground" :aria-label="muted ? 'Bật tiếng' : 'Tắt tiếng'" @click="toggleMute"><component :is="muted || volume === 0 ? VolumeX : Volume2" class="size-4" /></button>
        <input type="range" min="0" max="1" step="0.05" :value="muted ? 0 : volume" class="player-volume w-24" aria-label="Âm lượng" @input="setVolume(Number(($event.target as HTMLInputElement).value))">
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Thanh âm lượng: thay giao diện mặc định của trình duyệt bằng màu của chủ đề. */
.player-volume { -webkit-appearance: none; appearance: none; height: 6px; border-radius: 999px; background: hsl(var(--muted)); outline: none; cursor: pointer; }
.player-volume::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 14px; height: 14px; border-radius: 999px; background: hsl(var(--background)); border: 2px solid hsl(var(--primary)); }
.player-volume::-moz-range-thumb { width: 12px; height: 12px; border-radius: 999px; background: hsl(var(--background)); border: 2px solid hsl(var(--primary)); }
.player-volume:focus-visible { box-shadow: 0 0 0 2px hsl(var(--ring)); }
</style>
