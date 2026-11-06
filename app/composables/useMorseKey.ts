import type { KeyMark } from '~/utils/morse'
import { getCtx } from '~/utils/audio/context'

/**
 * Ghi nhịp phát Morse bằng phím Space (hoặc chạm/chuột vào nút trên màn hình) và phát âm báo (sidetone) khi nhấn.
 * Thời gian tính bằng mili-giây kể từ lúc bắt đầu ghi; dùng `event.timeStamp` để tránh sai số do hàng đợi sự kiện.
 */
export function useMorseKey() {
  const settings = useSettingsStore()
  const marks = ref<KeyMark[]>([])
  const armed = ref(false)
  const keyDown = ref(false)
  /** Thời điểm (ms) đang giữ phím, null khi không giữ. Dùng để vẽ tín hiệu đang diễn ra. */
  const openDown = ref<number | null>(null)
  const nowMs = ref(0)

  let t0 = 0
  let downAt = 0
  let raf = 0
  let ctx: AudioContext | null = null
  let osc: OscillatorNode | null = null
  let gain: GainNode | null = null

  /** Sự kiện cùng gốc thời gian với performance.now(); nếu trình duyệt trả gốc khác thì dùng đồng hồ hiện tại. */
  const stamp = (e?: Event): number => {
    const now = performance.now()
    return e && e.timeStamp > 0 && Math.abs(e.timeStamp - now) < 2000 ? e.timeStamp : now
  }

  function startTone() {
    if (!ctx) return
    stopTone(true)
    const now = ctx.currentTime
    const rise = Math.max(0.002, settings.s.rise / 1000)
    osc = ctx.createOscillator()
    gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = settings.s.tone
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(Math.max(0.01, (settings.s.vol / 100) * 0.6), now + rise)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
  }
  function stopTone(immediate = false) {
    if (!ctx || !osc || !gain) return
    const now = ctx.currentTime
    const fall = immediate ? 0.003 : Math.max(0.002, settings.s.rise / 1000)
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(gain.gain.value, now)
    gain.gain.linearRampToValueAtTime(0, now + fall)
    osc.stop(now + fall + 0.01)
    osc = null; gain = null
  }

  function press(ts: number) {
    if (!armed.value || keyDown.value) return
    keyDown.value = true
    downAt = ts - t0
    openDown.value = downAt
    startTone()
  }
  function release(ts: number) {
    if (!keyDown.value) return
    keyDown.value = false
    openDown.value = null
    marks.value = [...marks.value, { down: downAt, up: Math.max(downAt, ts - t0) }]
    stopTone()
  }

  const isTyping = (t: EventTarget | null): boolean => {
    const el = t as HTMLElement | null
    return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
  }
  const blocked = (e: KeyboardEvent): boolean => e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || !!document.querySelector('[data-dialog-open]')

  function onKeyDown(e: KeyboardEvent) {
    if (!armed.value || blocked(e)) return
    e.preventDefault() // chặn cuộn trang và kích hoạt nút đang được chọn
    if (e.repeat) return
    if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
    press(stamp(e))
  }
  function onKeyUp(e: KeyboardEvent) {
    if (!armed.value || blocked(e)) return
    e.preventDefault()
    release(stamp(e))
  }
  /** Mất tiêu điểm khi đang giữ phím: nhả giúp, tránh tín hiệu kéo dài vô hạn. */
  const onLoseFocus = () => release(performance.now())

  function onPointerDown(e: PointerEvent) {
    if (!armed.value || (e.pointerType === 'mouse' && e.button !== 0)) return
    e.preventDefault()
    ;(e.currentTarget as Element | null)?.setPointerCapture?.(e.pointerId)
    press(stamp(e))
  }
  function onPointerUp(e: PointerEvent) {
    if (!armed.value) return
    e.preventDefault()
    release(stamp(e))
  }

  function tick() {
    nowMs.value = performance.now() - t0
    raf = requestAnimationFrame(tick)
  }

  /** Bắt đầu ghi mới. Gọi từ thao tác của người dùng (nhấp nút) để trình duyệt cho phép phát âm thanh. */
  async function start() {
    reset()
    try { ctx = await getCtx() } catch { ctx = null }
    t0 = performance.now()
    nowMs.value = 0
    armed.value = true
    window.addEventListener('keydown', onKeyDown, { capture: true })
    window.addEventListener('keyup', onKeyUp, { capture: true })
    window.addEventListener('blur', onLoseFocus)
    document.addEventListener('visibilitychange', onLoseFocus)
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(tick)
  }
  /** Dừng ghi và trả về các lần nhấn đã ghi. */
  function stop(): KeyMark[] {
    if (keyDown.value) release(performance.now())
    nowMs.value = performance.now() - t0
    detach()
    return marks.value
  }
  function reset() {
    detach()
    marks.value = []
    nowMs.value = 0
    keyDown.value = false
    openDown.value = null
    stopTone(true)
  }
  function detach() {
    armed.value = false
    cancelAnimationFrame(raf)
    window.removeEventListener('keydown', onKeyDown, { capture: true })
    window.removeEventListener('keyup', onKeyUp, { capture: true })
    window.removeEventListener('blur', onLoseFocus)
    document.removeEventListener('visibilitychange', onLoseFocus)
  }

  onBeforeUnmount(() => { if (keyDown.value) release(performance.now()); reset() })

  return { marks, armed, keyDown, openDown, nowMs, start, stop, reset, onPointerDown, onPointerUp }
}
