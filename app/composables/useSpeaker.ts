import { speakChars, speakNames, type SpeakHandle } from '~/utils/audio'

/** Đọc bản điện bằng giọng người (tệp ghi âm hoặc giọng thiết bị theo bảng tên). */
export function useSpeaker() {
  const speaking = ref(false)
  const idx = ref(-1)
  /** Các ký tự đang/đã được đọc (đã chuẩn hóa chữ hoa, khoảng trắng đơn): idx là chỉ số trong mảng này. */
  const chars = ref<string[]>([])
  /** Lý do không đọc được (tải giọng lỗi, thiết bị không hỗ trợ…); rỗng nếu bình thường. */
  const error = ref('')
  let handle: { stop(): void } | null = null
  let raf = 0

  function stop() {
    cancelAnimationFrame(raf)
    handle?.stop(); handle = null
    speaking.value = false; idx.value = -1
  }

  async function speak(text: string, cpm: number, vol = 0.7, names: Record<string, string> | null = null, onEnd?: () => void) {
    stop()
    error.value = ''
    const list = text.toUpperCase().replace(/\s+/g, ' ').trim().split('')
    chars.value = list
    if (!list.length) { error.value = 'Chưa có bản điện để đọc.'; return }
    const finish = () => { handle = null; speaking.value = false; idx.value = -1; onEnd?.() }
    if (names) {
      speaking.value = true; idx.value = -1
      handle = speakNames(list, names, { rate: Math.min(1.5, Math.max(0.6, cpm / 70)), vol, onIdx: (i) => { idx.value = i }, onEnd: finish })
      return
    }
    const per = Math.max(0.42, 60 / cpm)
    let h: SpeakHandle & { ctx: AudioContext }
    speaking.value = true
    try { h = await speakChars(list, per, per * 0.8, vol) }
    catch (e) { speaking.value = false; error.value = e instanceof Error ? e.message : 'Không tải được giọng đọc.'; return }
    if (!speaking.value) { h.stop(); return }
    handle = h; idx.value = -1
    const tick = () => {
      if (handle !== h) return
      const t = h.ctx.currentTime - h.t0
      if (t >= h.total + 0.1) { finish(); return }
      let k = -1
      for (const m of h.marks) { if (m.s <= t) k = m.i; else break }
      idx.value = k
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
  }
  onBeforeUnmount(stop)
  return { speaking, idx, chars, error, speak, stop }
}
