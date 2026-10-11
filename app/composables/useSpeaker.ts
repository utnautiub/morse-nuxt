import { speakChars, speakNames, type SpeakHandle } from '~/utils/audio'

/** Đọc bản điện bằng giọng người (tệp ghi âm hoặc giọng thiết bị theo bảng tên). */
export function useSpeaker() {
  const speaking = ref(false)
  const idx = ref(-1)
  let handle: { stop(): void } | null = null
  let raf = 0

  function stop() {
    cancelAnimationFrame(raf)
    handle?.stop(); handle = null
    speaking.value = false; idx.value = -1
  }

  async function speak(text: string, cpm: number, vol = 0.7, names: Record<string, string> | null = null, onEnd?: () => void) {
    stop()
    const chars = text.toUpperCase().replace(/\s+/g, ' ').trim().split('')
    const finish = () => { handle = null; speaking.value = false; idx.value = -1; onEnd?.() }
    if (names) {
      speaking.value = true; idx.value = -1
      handle = speakNames(chars, names, { rate: Math.min(1.5, Math.max(0.6, cpm / 70)), vol, onIdx: (i) => { idx.value = i }, onEnd: finish })
      return
    }
    const per = Math.max(0.42, 60 / cpm)
    const h: SpeakHandle & { ctx: AudioContext } = await speakChars(chars, per, per * 0.8, vol)
    handle = h; speaking.value = true; idx.value = -1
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
  return { speaking, idx, speak, stop }
}
