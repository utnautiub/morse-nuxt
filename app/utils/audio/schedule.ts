// Biến dòng thời gian Morse thành đồ thị Web Audio. Chạy được trên AudioContext thật và OfflineAudioContext (ghi tệp).
import type { Env, PlayOpts, Timeline } from '../../types'
import { buildTimeline } from '../morse/timeline'

export interface ScheduleOpts extends Omit<PlayOpts, 'env' | 'profile' | 'noise' | 'noiseVol' | 'randomize'> {
  env?: Env
  noiseBufs?: Partial<Record<'white' | 'real', AudioBuffer | null>>
}
export interface ScheduleHandle { t0: number; stop(): void }

const rnd = (a: number, b: number) => a + Math.random() * (b - a)

function shaperCurve(k: number): Float32Array<ArrayBuffer> {
  const n = 1024, c = new Float32Array(n)
  for (let i = 0; i < n; i++) { const x = (i * 2) / (n - 1) - 1; c[i] = ((1 + k) * x) / (1 + k * Math.abs(x)) }
  return c
}
function randomText(minSec: number, cpm: number): string {
  const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  const groups = Math.ceil(minSec * cpm / 60 / 5) + 4
  let t = ''
  for (let i = 0; i < groups; i++) { for (let k = 0; k < 5; k++) t += L[Math.floor(Math.random() * L.length)]; t += ' ' }
  return t
}

export function schedule(c: BaseAudioContext, tl: Timeline, o: ScheduleOpts, t0: number): ScheduleHandle {
  const { tone = 600, vol = 0.6, rise = 5, distortion = 0, pitchJitter = 0, noiseBufs = {} } = o
  const E: Env = o.env || { id: 'clean', noise: 0, sig: 1 }
  const total = tl.total, end = t0 + total + 0.25
  const stops: (() => void)[] = []
  const sigLevel = vol * 0.6 * (E.sig ?? 1)
  const r = Math.max(0.001, Math.min(0.02, rise / 1000))
  const base = tone + (pitchJitter ? rnd(-pitchJitter, pitchJitter) : 0)

  const voice = (tlx: Timeline, freq: number, level: number, withFade: boolean) => {
    const osc = c.createOscillator(); osc.type = 'sine'; osc.frequency.setValueAtTime(freq, t0)
    if (withFade && E.drift) for (let t = 0.5; t < total; t += 0.5) osc.frequency.linearRampToValueAtTime(freq + rnd(-E.drift, E.drift), t0 + t)
    const g = c.createGain(); g.gain.value = 0
    let node: AudioNode = g
    osc.connect(g)
    if (withFade && (E.fade || E.swell)) {
      const fg = c.createGain(); fg.gain.setValueAtTime(1, t0)
      if (E.fade) {
        const step = Math.max(0.12, 0.5 / (E.fadeRate || 0.35))
        for (let t = step; t < total + step; t += step * rnd(0.6, 1.4)) fg.gain.linearRampToValueAtTime(1 - E.fade * Math.random(), t0 + t)
      }
      if (E.swell) for (let t = 0; t < total; t += 0.25) fg.gain.linearRampToValueAtTime(1 - E.swell * (0.5 + 0.5 * Math.sin((2 * Math.PI * t) / (E.swellPeriod || 22) + (E.swellPhase || 0))), t0 + t)
      node.connect(fg); node = fg
    }
    if (distortion > 0) {          // méo: bão hòa mềm, bù biên độ để âm lượng không đổi
      const k = distortion / 100 * 40, ws = c.createWaveShaper(); ws.curve = shaperCurve(k)
      const comp = c.createGain(); comp.gain.value = level / (((1 + k) * level) / (1 + k * level))
      node.connect(ws); ws.connect(comp); node = comp
    }
    node.connect(c.destination)
    for (const e of tlx.events) {
      if (e.s >= total) break
      const s = t0 + e.s, f = s + e.d, rr = Math.min(r, e.d / 2.2)
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(level, s + rr)
      g.gain.setValueAtTime(level, Math.max(s + rr, f - rr)); g.gain.linearRampToValueAtTime(0, f)
    }
    osc.start(t0); osc.stop(end)
    stops.push(() => { try { g.gain.cancelScheduledValues(0); g.gain.value = 0; osc.stop() } catch { /* đã dừng */ } })
  }
  voice(tl, base, sigLevel, true)
  if (E.qrm) voice(buildTimeline(randomText(total, E.qrmCpm || 80), { cpm: E.qrmCpm || 80 }), tone + (E.qrmOffset || 160), vol * 0.6 * E.qrm * 0.8, false)

  const noiseSrc = (buf: AudioBuffer, level: number): GainNode => {
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true
    const ng = c.createGain(); ng.gain.value = level
    src.connect(ng).connect(c.destination)
    src.start(Math.max(0, t0 - 0.05), Math.random() * Math.max(0.1, buf.duration - 0.1)); src.stop(end)
    stops.push(() => { try { src.stop() } catch { /* đã dừng */ } })
    return ng
  }
  const nb = (E.type && noiseBufs[E.type]) || noiseBufs.white
  if (E.noise > 0 && nb) noiseSrc(nb, E.noise * 0.5)
  if (E.qrn && noiseBufs.white) {       // lẹt xẹt: các xung nhiễu ngắn ngẫu nhiên
    const ng = noiseSrc(noiseBufs.white, 0)
    const rate = 2 + E.qrn * 7
    for (let t = rnd(0, 0.4); t < total; t += rnd(0.3, 1.4) / rate * 2) {
      const d = rnd(0.012, 0.09), a = Math.min(1, rnd(0.25, 0.9) * E.qrn)
      ng.gain.setValueAtTime(0, t0 + t); ng.gain.linearRampToValueAtTime(a, t0 + t + 0.002); ng.gain.linearRampToValueAtTime(0, t0 + t + d)
    }
  }
  return { t0, stop() { stops.forEach(f => f()) } }
}
