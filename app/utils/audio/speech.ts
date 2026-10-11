// Đọc bản điện bằng giọng người: tệp ghi âm A–Z, 0–9, hoặc giọng của thiết bị theo bảng tên (An, Bình…).
import { getCtx } from './context'
import { loadVoice } from './assets'

export interface SpeakHandle { ctx?: AudioContext; t0: number; marks: { i: number; s: number }[]; total: number; stop(): void }

export async function speakChars(chars: string[], perCharSec: number, groupExtra: number, vol: number): Promise<SpeakHandle & { ctx: AudioContext }> {
  const c = await getCtx(), v = await loadVoice()
  const g = c.createGain(); g.gain.value = Math.min(1, vol * 1.4 + 0.1); g.connect(c.destination)
  let t = c.currentTime + 0.12
  const t0 = t, marks: { i: number; s: number }[] = [], srcs: AudioBufferSourceNode[] = []
  chars.forEach((ch, i) => {
    if (ch === ' ') { t += groupExtra; return }
    const b = v[ch.toUpperCase()]
    if (b) { const s = c.createBufferSource(); s.buffer = b; s.connect(g); s.start(t); srcs.push(s) }
    marks.push({ i, s: t - t0 }); t += perCharSec
  })
  return { ctx: c, t0, marks, total: t - t0, stop() { srcs.forEach(s => { try { s.stop() } catch { /* đã dừng */ } }) } }
}

export const namesAvailable = (): boolean => typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined'

export function speakNames(chars: string[], names: Record<string, string>, o: { rate?: number; vol?: number; onIdx?: (i: number) => void; onEnd?: () => void }): { stop(): void } {
  const { rate = 0.9, vol = 0.8, onIdx, onEnd } = o
  const synth = speechSynthesis
  synth.cancel()
  let cancelled = false
  const vi = synth.getVoices().find(v => /^vi/i.test(v.lang))
  const items = chars.map((ch, i) => ({ ch, i })).filter(x => x.ch !== ' ')
  items.forEach((x, k) => {
    const word = (names[x.ch] || '').trim() || x.ch
    const u = new SpeechSynthesisUtterance(word)
    u.lang = 'vi-VN'; if (vi) u.voice = vi
    u.rate = rate; u.volume = Math.min(1, vol)
    u.onstart = () => { if (!cancelled) onIdx?.(x.i) }
    if (k === items.length - 1) u.onend = () => { if (!cancelled) onEnd?.() }
    u.onerror = () => { if (k === items.length - 1 && !cancelled) onEnd?.() }
    synth.speak(u)
  })
  return { stop() { cancelled = true; synth.cancel() } }
}
