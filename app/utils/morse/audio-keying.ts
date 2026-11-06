// Đọc nhịp Morse từ mẫu âm thanh (ví dụ tệp mp3 đã giải mã) thành danh sách KeyMark để chấm bằng analyzeKeying().
// Thuần túy, không dùng DOM/Web Audio: nhận Float32Array đơn kênh và tần số lấy mẫu.
//
// Quy trình: dò tần số âm → trộn về băng gốc và lọc thông thấp ngắn (đường bao biên độ ~2 ms)
//            → đổi sang dB → ngưỡng thích ứng theo từng đoạn 1 giây (chịu được pha-đinh, đổi mức)
//            → ngưỡng trễ (hysteresis) → nội suy thời điểm cắt ngưỡng.
import type { KeyMark } from './keying'

export type AudioQuality = 'tot' | 'trung_binh' | 'kem' | 'khong_co_tin_hieu'

export interface AudioKeyingOptions {
  /** Tần số âm (Hz). Bỏ trống để tự dò trong khoảng 300–1500 Hz. */
  toneHz?: number
  /** Chỉ phân tích tối đa chừng này giây đầu (mặc định 1800 = 30 phút). */
  maxSeconds?: number
  /** Bước đường bao (ms), mặc định 2. */
  hopMs?: number
}

export interface AudioKeyingResult {
  marks: KeyMark[]
  toneHz: number
  /** Độ nổi của đỉnh tần số so với nền (lần); thấp nghĩa là chưa chắc đó là âm Morse. */
  toneStrength: number
  durationSec: number
  analyzedSec: number
  /** Chênh lệch dB giữa mức tín hiệu và mức nền, ước lượng toàn tệp. */
  snrDb: number
  quality: AudioQuality
  warnings: string[]
}

export const AUDIO_KEYING_LIMITS = { minToneHz: 300, maxToneHz: 1500, defaultMaxSeconds: 1800, minSampleRate: 4000, minRangeDb: 10, minMarkMs: 10, minToneStrength: 3.5, minContrastDb: 12, maxBelowPeakDb: 10, closeMs: 8, minValleyDb: 8 } as const

function goertzel(x: Float32Array, start: number, len: number, w: number): number {
  const c = 2 * Math.cos(w)
  let s1 = 0, s2 = 0
  for (let i = start; i < start + len; i++) { const s0 = x[i]! + c * s1 - s2; s2 = s1; s1 = s0 }
  return s1 * s1 + s2 * s2 - c * s1 * s2
}

const percentile = (sorted: ArrayLike<number>, p: number): number => sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(p * (sorted.length - 1))))]!

/** Dò tần số âm trội trong các đoạn 100 ms to nhất. */
export function detectTone(x: Float32Array, sampleRate: number, lo: number = AUDIO_KEYING_LIMITS.minToneHz, hi: number = AUDIO_KEYING_LIMITS.maxToneHz): { hz: number; strength: number } {
  const block = Math.max(256, Math.round(sampleRate * 0.1))
  const nBlocks = Math.floor(x.length / block)
  if (nBlocks < 1) return { hz: 0, strength: 0 }
  const energy: { i: number; e: number }[] = []
  for (let b = 0; b < nBlocks; b++) {
    let e = 0
    for (let i = b * block; i < (b + 1) * block; i++) e += x[i]! * x[i]!
    energy.push({ i: b, e })
  }
  energy.sort((a, b) => b.e - a.e)
  const use = energy.slice(0, Math.min(120, Math.max(8, Math.ceil(nBlocks * 0.3)))).map(o => o.i)
  const hzAt = (f: number) => (2 * Math.PI * f) / sampleRate
  const powerAt = (f: number) => { let p = 0; for (const b of use) p += goertzel(x, b * block, block, hzAt(f)); return p }
  const top = Math.min(hi, sampleRate / 2 - 50)
  const coarse: { f: number; p: number }[] = []
  for (let f = lo; f <= top; f += 10) coarse.push({ f, p: powerAt(f) })
  if (!coarse.length) return { hz: 0, strength: 0 }
  const best = coarse.reduce((a, b) => (b.p > a.p ? b : a))
  let bestF = best.f, bestP = best.p
  for (let f = best.f - 10; f <= best.f + 10; f += 1) { const p = powerAt(f); if (p > bestP) { bestP = p; bestF = f } }
  const med = percentile(coarse.map(c => c.p).sort((a, b) => a - b), 0.5)
  return { hz: bestF, strength: med > 0 ? bestP / med : 0 }
}

/** Đường bao biên độ (dB) tại các bước hopMs, đã căn giữa cửa sổ. */
function envelopeDb(x: Float32Array, sampleRate: number, hz: number, hopMs: number): { db: Float64Array; hop: number } {
  const hop = Math.max(1, Math.round((sampleRate * hopMs) / 1000))
  const n = Math.floor(x.length / hop)
  const iSum = new Float64Array(n + 1), qSum = new Float64Array(n + 1) // tổng cộng dồn theo bước
  const w = (2 * Math.PI * hz) / sampleRate
  const cw = Math.cos(w), sw = Math.sin(w)
  let c = 1, s = 0, pos = 0
  for (let h = 0; h < n; h++) {
    let ib = 0, qb = 0
    for (let k = 0; k < hop; k++, pos++) {
      const v = x[pos]!
      ib += v * c; qb += v * s
      const nc = c * cw - s * sw
      s = c * sw + s * cw; c = nc
    }
    if ((h & 63) === 63) { const r = Math.hypot(c, s); c /= r; s /= r } // chống trôi pha của bộ dao động
    iSum[h + 1] = iSum[h]! + ib; qSum[h + 1] = qSum[h]! + qb
  }
  // Cửa sổ ≥ 3 chu kỳ âm và ≥ 2 bước, căn giữa.
  const span = Math.max(2, Math.ceil((3 * sampleRate / hz) / hop))
  const db = new Float64Array(n)
  for (let h = 0; h < n; h++) {
    const a = Math.max(0, h - Math.floor(span / 2)), b = Math.min(n, a + span)
    const len = (b - a) * hop
    db[h] = 20 * Math.log10(Math.hypot(iSum[b]! - iSum[a]!, qSum[b]! - qSum[a]!) / len + 1e-9)
  }
  return { db, hop }
}

/** Lấp các chỗ trũng hẹp (rộng không quá `w` bước) bằng phép đóng hình thái học: giãn cực đại rồi co cực tiểu. Chỗ trũng rộng và cạnh dốc không bị đổi. */
function closeDips(db: Float64Array, w: number): Float64Array {
  const n = db.length
  if (w < 2 || n === 0) return db
  const dil = new Float64Array(n), out = new Float64Array(n)
  const half = Math.floor(w / 2)
  for (let i = 0; i < n; i++) { let m = -Infinity; for (let j = Math.max(0, i - half); j <= Math.min(n - 1, i + half); j++) if (db[j]! > m) m = db[j]!; dil[i] = m }
  for (let i = 0; i < n; i++) { let m = Infinity; for (let j = Math.max(0, i - half); j <= Math.min(n - 1, i + half); j++) if (dil[j]! < m) m = dil[j]!; out[i] = m }
  return out
}

export function extractKeyMarks(samples: Float32Array, sampleRate: number, options: AudioKeyingOptions = {}): AudioKeyingResult {
  const hopMs = options.hopMs && options.hopMs > 0 ? options.hopMs : 2
  const maxSec = options.maxSeconds && options.maxSeconds > 0 ? options.maxSeconds : AUDIO_KEYING_LIMITS.defaultMaxSeconds
  const durationSec = samples.length / sampleRate
  const warnings: string[] = []
  const empty = (quality: AudioQuality, toneHz = 0, toneStrength = 0, snrDb = 0): AudioKeyingResult => ({ marks: [], toneHz, toneStrength, durationSec, analyzedSec: 0, snrDb, quality, warnings })

  if (!Number.isFinite(sampleRate) || sampleRate < AUDIO_KEYING_LIMITS.minSampleRate) { warnings.push('Tần số lấy mẫu quá thấp để phân tích.'); return empty('khong_co_tin_hieu') }
  if (samples.length < sampleRate * 0.5) { warnings.push('Tệp quá ngắn (dưới 0,5 giây).'); return empty('khong_co_tin_hieu') }
  const x = samples.length > maxSec * sampleRate ? samples.subarray(0, Math.floor(maxSec * sampleRate)) : samples
  if (x !== samples) warnings.push(`Tệp dài ${Math.round(durationSec)} giây; chỉ phân tích ${maxSec} giây đầu.`)

  let hz = options.toneHz && options.toneHz > 0 ? options.toneHz : 0
  let strength = 0
  if (!hz) {
    const t = detectTone(x, sampleRate)
    hz = t.hz; strength = t.strength
    if (!hz) { warnings.push('Không dò được tần số âm.'); return empty('khong_co_tin_hieu') }
    // Nhiễu thuần chỉ cho đỉnh nổi khoảng 2 lần nền; tín hiệu Morse thật thường hơn 10 lần.
    if (strength < AUDIO_KEYING_LIMITS.minToneStrength) {
      warnings.push('Không có đỉnh tần số nổi bật: tệp có thể không chứa tín hiệu Morse hoặc nhiễu quá lớn. Thử nhập tần số âm thủ công.')
      return { ...empty('khong_co_tin_hieu', hz, strength), analyzedSec: x.length / sampleRate }
    }
    if (strength < 6) warnings.push('Đỉnh tần số không thật nổi bật; kết quả có thể kém chính xác. Nếu biết tần số âm, hãy nhập thủ công.')
  }
  if (hz >= sampleRate / 2) { warnings.push('Tần số âm vượt quá giới hạn của tệp.'); return empty('khong_co_tin_hieu', hz) }

  const { db: dbRaw, hop } = envelopeDb(x, sampleRate, hz, hopMs)
  const n = dbRaw.length
  const stepMs = (hop / sampleRate) * 1000
  const db = closeDips(dbRaw, Math.max(2, Math.round(AUDIO_KEYING_LIMITS.closeMs / stepMs))) // đã lấp chỗ trũng do nhiễu trên đỉnh phẳng
  const analyzedSec = x.length / sampleRate
  const sortedAll = Float64Array.from(dbRaw).sort()
  const globalRange = percentile(sortedAll, 0.98) - percentile(sortedAll, 0.1)
  const quality: AudioQuality = globalRange >= 25 ? 'tot' : globalRange >= 15 ? 'trung_binh' : globalRange >= AUDIO_KEYING_LIMITS.minRangeDb ? 'kem' : 'khong_co_tin_hieu'
  if (quality === 'khong_co_tin_hieu') {
    warnings.push('Không thấy tín hiệu rõ ở tần số này: chênh lệch giữa tín hiệu và nền quá nhỏ.')
    return { ...empty('khong_co_tin_hieu', hz, strength, globalRange), analyzedSec }
  }
  if (quality === 'kem') warnings.push('Tín hiệu yếu so với nhiễu nên kết quả có thể kém chính xác.')

  // Mỗi đoạn 1 giây (xét cửa sổ ±1 đoạn) có mức nền, mức đỉnh và ngưỡng thấp để phát hiện có tín hiệu.
  const per = Math.max(1, Math.round(1000 / stepMs))
  const chunks = Math.ceil(n / per)
  const floorC = new Float64Array(chunks), peakC = new Float64Array(chunks), lowC = new Float64Array(chunks)
  for (let k = 0; k < chunks; k++) {
    const win = Float64Array.from(dbRaw.subarray(Math.max(0, (k - 1) * per), Math.min(n, (k + 2) * per))).sort()
    const floor = percentile(win, 0.1), peak = percentile(win, 0.98), range = peak - floor
    floorC[k] = floor; peakC[k] = peak
    lowC[k] = range < AUDIO_KEYING_LIMITS.minRangeDb ? Infinity : floor + Math.max(8, 0.3 * range) // đoạn chỉ có nhiễu = vô hạn
  }
  const at = (arr: Float64Array, h: number): number => {
    const pos = (h + 0.5) / per - 0.5, k0 = Math.max(0, Math.min(chunks - 1, Math.floor(pos))), k1 = Math.min(chunks - 1, k0 + 1)
    const a = arr[k0]!, b = arr[k1]!, f = Math.max(0, Math.min(1, pos - k0))
    if (!Number.isFinite(a) || !Number.isFinite(b)) return f < 0.5 ? a : b // gần đoạn nào lấy giá trị đoạn đó (đoạn chỉ có nhiễu = vô hạn)
    return a + (b - a) * f
  }
  const timeAt = (i0: number, i1: number, level: number): number => { // nội suy tuyến tính thời điểm cắt mức giữa hai bước liền kề
    const a = db[i0]!, b = db[i1]!
    return (i0 + (b === a ? 0 : (level - a) / (b - a)) + 0.5) * stepMs
  }

  // Bước 1: các đoạn có tín hiệu (ngưỡng thấp, có ngưỡng trễ ±1 dB).
  const runs: [number, number][] = []
  {
    let on = false, start = 0
    for (let h = 0; h < n; h++) {
      const low = at(lowC, h)
      if (!on && db[h]! > low + 1) { on = true; start = h }
      else if (on && db[h]! < low - 1) { on = false; runs.push([start, h]) }
    }
    if (on) runs.push([start, n])
  }

  // Bước 2: trong mỗi đoạn, mỗi tín hiệu tự đo ở NỬA BIÊN ĐỘ ĐỈNH CỦA CHÍNH NÓ (−6 dB). Nhờ vậy tích ngắn không kịp lên hết biên độ,
  // cạnh mềm hay pha-đinh (mức tín hiệu đổi liên tục) đều không làm sai độ dài; hai cạnh đối xứng nên không lệch.
  const marks: KeyMark[] = []
  const refine = (s: number, e: number): void => {
    let m = s
    for (let i = s + 1; i < e; i++) if (db[i]! > db[m]!) m = i
    const M = db[m]!, fl = at(floorC, m), low = at(lowC, m), pk = at(peakC, m)
    // Một tín hiệu được phép yếu hơn đỉnh xung quanh bao nhiêu (để chịu pha-đinh) tùy tín hiệu còn cách nhiễu bao xa:
    // tín hiệu mạnh thì cho phép tới maxBelowPeakDb, sát nhiễu thì chỉ vài dB vì khi đó nhiễu cũng có mức như vậy.
    const allowBelow = Math.max(3, Math.min(AUDIO_KEYING_LIMITS.maxBelowPeakDb, 0.6 * (pk - fl - AUDIO_KEYING_LIMITS.minContrastDb)))
    if (!Number.isFinite(low) || M - fl < AUDIO_KEYING_LIMITS.minContrastDb || M < pk - allowBelow) return // nhiễu hoặc quá yếu so với tín hiệu xung quanh
    const level = Math.max(M - 6, low + 1)
    let L = m, R = m
    while (L > s && db[L - 1]! >= level) L--
    while (R < e - 1 && db[R + 1]! >= level) R++
    marks.push({ down: L > 0 ? timeAt(L - 1, L, level) : 0, up: R < n - 1 ? timeAt(R, R + 1, level) : n * stepMs })
    // Phần còn lại hai bên: chỉ coi là tín hiệu khác khi có đỉnh riêng và có thung lũng sâu so với lõi (không phải chân dốc của tín hiệu vừa tìm).
    for (const [a, b, edge] of [[s, L, L - 1], [R + 1, e, R + 1]] as const) {
      if (b - a < 3) continue
      let m2 = a
      for (let i = a + 1; i < b; i++) if (db[i]! > db[m2]!) m2 = i
      if (m2 === edge) continue
      let valley = db[m2]!
      for (let i = Math.min(m2, edge); i <= Math.max(m2, edge); i++) valley = Math.min(valley, db[i]!)
      if (db[m2]! - valley >= AUDIO_KEYING_LIMITS.minValleyDb) refine(a, b)
    }
  }
  for (const [s, e] of runs) refine(s, e)
  marks.sort((x, y) => x.down - y.down)

  // Nhiễu chỉ tạo các xung rất ngắn; dấu nhấn Morse thật dài hơn nhiều.
  const clean = marks.filter(m => m.up - m.down >= AUDIO_KEYING_LIMITS.minMarkMs)
  if (clean.length < 2) {
    warnings.push('Không tách được tín hiệu Morse: chỉ thấy nhiễu hoặc xung quá ngắn. Thử nhập tần số âm thủ công.')
    return { ...empty('khong_co_tin_hieu', hz, strength, globalRange), analyzedSec }
  }
  return { marks: clean, toneHz: hz, toneStrength: strength, durationSec, analyzedSec, snrDb: globalRange, quality, warnings }
}
