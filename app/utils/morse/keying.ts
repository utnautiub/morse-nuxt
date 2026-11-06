// Phân tích nhịp phát Morse (tích/tà, khoảng nghỉ) từ danh sách thời điểm nhấn – nhả phím.
// Hàm thuần túy: không dùng Vue, DOM hay mạng; nguồn dữ liệu có thể là phím Space hoặc đường bao âm thanh của tệp mp3.
//
// Quy ước (ITU): tà = 3 tích; nghỉ trong chữ = 1 tích; nghỉ giữa chữ = 3 tích; nghỉ giữa từ = 7 tích.
import type { AlignResult } from '../../types'
import { MORSE, unitSec } from './code'
import { alignStats } from './align'

/** Một lần nhấn phím: thời điểm nhấn và nhả, tính bằng mili-giây (gốc thời gian tùy ý, thường là lúc bắt đầu ghi). */
export interface KeyMark { down: number; up: number }

export type MarkKind = 'tich' | 'ta'
export type GapKind = 'trong_chu' | 'giua_chu' | 'giua_tu'
/**
 * meo_tich / meo_ta: độ dài lệch chuẩn · nham: phát tích thành tà hoặc ngược lại (cần văn bản mẫu)
 * dinh: khoảng nghỉ quá ngắn · roi: khoảng nghỉ quá dài · mo_ho: khoảng nghỉ lửng lơ, không rõ loại (khi không có văn bản mẫu)
 */
export type IssueKind = 'meo_tich' | 'meo_ta' | 'nham' | 'dinh' | 'roi' | 'mo_ho'

export interface KeyIssue {
  kind: IssueKind
  part: 'mark' | 'gap'
  /** Số thứ tự (từ 0) của lần nhấn, hoặc của khoảng nghỉ nằm sau lần nhấn đó. */
  index: number
  startMs: number
  endMs: number
  /** Độ dài đo được, tính theo đơn vị (1 đơn vị = 1 tích chuẩn của chính người phát). */
  ratio: number
  ideal: number
  dir?: 'ngan' | 'dai'
  gapKind?: GapKind
  /** Với kind = 'nham': loại đã phát ra. */
  got?: MarkKind
  message: string
}

export interface AnalyzedMark { index: number; startMs: number; endMs: number; durMs: number; kind: MarkKind; ratio: number; ideal: number; flagged: boolean }
export interface AnalyzedGap { index: number; startMs: number; endMs: number; durMs: number; ratio: number; kind: GapKind; flagged: boolean }
export interface DecodedChar { ch: string; pattern: string; firstMark: number; lastMark: number; startMs: number; endMs: number; flagged: boolean }

export interface KeyingMetrics {
  markCount: number; tichCount: number; taCount: number
  durationMs: number
  /** 1 đơn vị đo được (ms). */
  unitMs: number | null
  /** Tốc độ ước lượng theo cùng quy ước nhóm/phút của ứng dụng. */
  groupsPerMinute: number | null
  /** Trung vị tà ÷ trung vị tích (chuẩn = 3). */
  taTichRatio: number | null
  /** Hệ số biến thiên (0–1) của các tích / các tà: càng nhỏ càng đều. */
  tichCv: number | null
  taCv: number | null
  /** Trung vị khoảng nghỉ theo đơn vị, từng loại (chuẩn 1 / 3 / 7). */
  gapRatio: Record<GapKind, number | null>
  /** Thay đổi tốc độ giữa nửa đầu và nửa sau (%; dương = nhanh dần, âm = chậm dần). Cần từ 8 lần nhấn. */
  driftPct: number | null
  /** 1 đơn vị đo theo khoảng nghỉ trong chữ (ms); khác unitMs khi người phát nén tích hoặc giãn khoảng nghỉ. */
  gapUnitMs: number | null
  /** Độ dài tích ÷ khoảng nghỉ trong chữ (chuẩn ≈ 1). Dưới 1: tích gọn hơn khoảng nghỉ. */
  weighting: number | null
  /** 'cluster': ranh giới chữ/từ lấy từ việc gom nhóm các khoảng nghỉ · 'standard': theo tỷ lệ chuẩn 1–3–7 so với tích. */
  gapModel: 'cluster' | 'standard'
}

export interface KeyingAnalysis {
  marks: AnalyzedMark[]
  gaps: AnalyzedGap[]
  issues: KeyIssue[]
  /** Những gì người nhận sẽ đọc được từ nhịp phát. */
  chars: DecodedChar[]
  decoded: string
  metrics: KeyingMetrics
  /** 0–100; null khi chưa đủ dữ liệu (dưới 2 lần nhấn). */
  score: number | null
  /** Có đủ mẫu (từ 10 lần nhấn) để kết luận tương đối đáng tin. */
  reliable: boolean
  /** 'expected': đã đối chiếu từng phần tử với văn bản mẫu · 'free': chỉ dựa vào nhịp. */
  mode: 'free' | 'expected'
  expected: { text: string; markCount: number; matched: boolean; align: AlignResult } | null
  /** Số lần nhấn bị loại vì nảy phím hoặc quá ngắn. */
  dropped: number
  tolerance: number
  targetUnitMs: number | null
  /** Nhận xét kỹ thuật về cách tách chữ và độ lệch hệ thống (không phải lỗi từng phần tử). */
  notes: string[]
}

export interface AnalyzeKeyingOptions {
  /** Đơn vị mục tiêu (ms): chỉ dùng để phân loại tích/tà khi dữ liệu chưa tách rõ hai nhóm. */
  targetUnitMs?: number
  /** Văn bản mẫu. Có văn bản mẫu và số lần nhấn khớp thì mới phân biệt chắc chắn dính / rời / nhầm. */
  expectedText?: string
  /** Sai lệch tương đối cho phép so với chuẩn (mặc định 0,35 = ±35%). */
  tolerance?: number
  /**
   * Cách tách chữ/từ. 'auto' (mặc định): gom nhóm các khoảng nghỉ nên đọc đúng cả khi tích ngắn/dài khác khoảng nghỉ;
   * 'standard': luôn dùng tỷ lệ chuẩn 1–3–7 so với độ dài tích.
   */
  gapMode?: 'auto' | 'standard'
}

export const KEYING_DEFAULTS = {
  tolerance: 0.35,
  /** Hai lần nhấn cách nhau dưới ngưỡng này coi là nảy tiếp điểm và gộp lại (ms). */
  bounceMs: 8,
  /** Lần nhấn ngắn hơn ngưỡng này bị bỏ (ms). */
  minMarkMs: 12,
  fallbackUnitMs: 80,
  /** Hai nhóm độ dài chỉ được coi là tích/tà khi tỷ lệ tâm nhóm đạt mức này. */
  clusterRatio: 1.8,
  /** Gom nhóm khoảng nghỉ chỉ khi có từ chừng này khoảng nghỉ; ít hơn thì dùng tỷ lệ chuẩn. */
  minGapsForCluster: 8,
  /** Hai nhóm khoảng nghỉ phải có vùng trống giữa chúng: nhỏ nhất của nhóm dài ÷ lớn nhất của nhóm ngắn. */
  clusterSep: 1.2,
} as const

const MARK_IDEAL: Record<MarkKind, number> = { tich: 1, ta: 3 }
const GAP_IDEAL: Record<GapKind, number> = { trong_chu: 1, giua_chu: 3, giua_tu: 7 }

export const ISSUE_LABEL: Record<IssueKind, string> = {
  meo_tich: 'Méo tích', meo_ta: 'Méo tà', nham: 'Nhầm tích/tà', dinh: 'Dính', roi: 'Rời', mo_ho: 'Lửng lơ',
}
export const GAP_LABEL: Record<GapKind, string> = { trong_chu: 'trong chữ', giua_chu: 'giữa hai chữ', giua_tu: 'giữa hai từ' }

/** Quy đổi giữa đơn vị (ms) và nhóm/phút theo đúng công thức của bộ phát trong ứng dụng. */
export const unitMsOfGpm = (gpm: number): number => unitSec(gpm * 5) * 1000
export const gpmOfUnitMs = (unitMs: number): number => (unitSec(1) * 1000) / unitMs / 5

const REVERSE: Record<string, string> = Object.fromEntries(Object.entries(MORSE).map(([ch, pattern]) => [pattern, ch]))

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b), n = s.length
  return n % 2 ? s[(n - 1) / 2]! : (s[n / 2 - 1]! + s[n / 2]!) / 2
}
const cvOf = (xs: number[]): number | null => {
  if (xs.length < 2) return null
  const m = xs.reduce((a, b) => a + b, 0) / xs.length
  if (m <= 0) return null
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length) / m
}
const f1 = (x: number): string => x.toFixed(1).replace('.', ',')

/** Loại dữ liệu không hợp lệ, sắp theo thời gian, gộp các lần nảy tiếp điểm và bỏ lần nhấn quá ngắn. */
export function cleanKeyMarks(raw: KeyMark[], bounceMs: number = KEYING_DEFAULTS.bounceMs, minMarkMs: number = KEYING_DEFAULTS.minMarkMs): { marks: KeyMark[]; dropped: number } {
  const valid = raw.filter(m => Number.isFinite(m.down) && Number.isFinite(m.up) && m.up >= m.down).map(m => ({ down: m.down, up: m.up })).sort((a, b) => a.down - b.down)
  let dropped = raw.length - valid.length
  const merged: KeyMark[] = []
  for (const m of valid) {
    const last = merged[merged.length - 1]
    if (last && m.down - last.up < bounceMs) { last.up = Math.max(last.up, m.up); dropped++; continue }
    merged.push(m)
  }
  const marks = merged.filter(m => m.up - m.down >= minMarkMs)
  return { marks, dropped: dropped + merged.length - marks.length }
}

/**
 * Chia tối ưu một chiều thành hai nhóm (cực tiểu tổng bình phương lệch). Trả về null nếu không có điểm chia hợp lệ.
 * scale = 'log': gom theo logarit, hợp với các đại lượng tỷ lệ nhân như khoảng nghỉ Morse 1 : 3 : 7 (thang tuyến tính sẽ gom nhầm khi nhóm ngắn rất đông).
 */
function twoMeans(sorted: number[], scale: 'linear' | 'log' = 'linear'): { thr: number; lo: number; hi: number; sep: number } | null {
  const n = sorted.length
  if (n < 2) return null
  const v = scale === 'log' ? sorted.map(x => Math.log(Math.max(x, 1e-9))) : sorted
  const sum = [0], sq = [0]
  for (const x of v) { sum.push(sum.at(-1)! + x); sq.push(sq.at(-1)! + x * x) }
  const sse = (a: number, b: number) => (sq[b]! - sq[a]!) - (sum[b]! - sum[a]!) ** 2 / (b - a)
  let best = -1, bestCost = Infinity
  for (let k = 1; k < n; k++) {
    if (v[k - 1]! === v[k]!) continue
    const cost = sse(0, k) + sse(k, n)
    if (cost < bestCost) { bestCost = cost; best = k }
  }
  if (best < 0) return null
  const back = scale === 'log' ? Math.exp : (x: number) => x
  return {
    thr: back((v[best - 1]! + v[best]!) / 2),
    lo: back(sum[best]! / best),
    hi: back((sum[n]! - sum[best]!) / (n - best)),
    sep: sorted[best]! / Math.max(1e-9, sorted[best - 1]!),
  }
}

interface GapModel { kind: 'cluster' | 'standard'; unitMs: number; charThr: number; wordThr: number }

/**
 * Xác định ranh giới chữ/từ từ chính các khoảng nghỉ (như bộ giải mã Morse chuyên dụng): khoảng nghỉ gom thành ba nhóm ngắn–vừa–dài
 * ứng với nghỉ trong chữ, giữa chữ, giữa từ. Cách này không phụ thuộc độ dài tích nên vẫn đúng khi người phát nén tích hoặc giãn khoảng nghỉ.
 * Ít khoảng nghỉ hoặc không tách được nhóm thì quay về tỷ lệ chuẩn so với độ dài tích.
 */
function modelGaps(gaps: number[], unitMark: number, mode: 'auto' | 'standard'): GapModel {
  const standard: GapModel = { kind: 'standard', unitMs: unitMark, charThr: 2 * unitMark, wordThr: 5 * unitMark }
  if (mode === 'standard' || gaps.length < KEYING_DEFAULTS.minGapsForCluster) return standard
  const sorted = [...gaps].sort((a, b) => a - b)
  const s1 = twoMeans(sorted, 'log')
  if (!s1 || s1.hi / s1.lo < KEYING_DEFAULTS.clusterRatio || s1.sep < KEYING_DEFAULTS.clusterSep) return standard
  const low = sorted.filter(g => g < s1.thr), upper = sorted.filter(g => g >= s1.thr)
  const lowMed = median(low)
  const s2 = upper.length >= 3 ? twoMeans(upper, 'log') : null
  if (s2 && s2.hi / s2.lo >= 1.6 && s2.sep >= KEYING_DEFAULTS.clusterSep) return { kind: 'cluster', unitMs: lowMed, charThr: s1.thr, wordThr: s2.thr }
  // Chỉ có hai nhóm: thường là nghỉ trong chữ và giữa chữ; nếu nhóm ngắn đã dài gấp hơn 2 lần tích và tỷ lệ gần 7:3 thì là giữa chữ và giữa từ.
  if (s1.hi / s1.lo >= 2.6 || lowMed / unitMark < 2.2) return { kind: 'cluster', unitMs: lowMed, charThr: s1.thr, wordThr: Infinity }
  return { kind: 'cluster', unitMs: lowMed / 3, charThr: 0, wordThr: s1.thr }
}

interface Layout { marks: MarkKind[]; gaps: GapKind[] }
/** Dãy tích/tà và loại khoảng nghỉ mà văn bản mẫu yêu cầu. */
function expectedLayout(text: string): Layout | null {
  const words = text.toUpperCase().split(/\s+/).map(w => [...w].filter(c => MORSE[c]).join('')).filter(Boolean)
  const marks: MarkKind[] = [], gaps: GapKind[] = []
  words.forEach((word, wi) => {
    ;[...word].forEach((ch, ci) => {
      if (wi > 0 && ci === 0) gaps.push('giua_tu')
      else if (ci > 0) gaps.push('giua_chu')
      ;[...MORSE[ch]!].forEach((sym, si) => {
        if (si > 0) gaps.push('trong_chu')
        marks.push(sym === '.' ? 'tich' : 'ta')
      })
    })
  })
  return marks.length ? { marks, gaps } : null
}

/** Khoảng độ dài (theo đơn vị) được coi là đúng của từng loại khoảng nghỉ. Nghỉ giữa từ không bị phạt khi kéo dài. */
function gapRange(kind: GapKind, tol: number): [number, number] {
  const ideal = GAP_IDEAL[kind]
  return [ideal * (1 - tol), kind === 'giua_tu' ? Infinity : ideal * (1 + tol)]
}

export function analyzeKeying(raw: KeyMark[], options: AnalyzeKeyingOptions = {}): KeyingAnalysis {
  const tol = Number.isFinite(options.tolerance) && options.tolerance! > 0 ? options.tolerance! : KEYING_DEFAULTS.tolerance
  const target = Number.isFinite(options.targetUnitMs) && options.targetUnitMs! > 0 ? options.targetUnitMs! : null
  const { marks: cleaned, dropped } = cleanKeyMarks(raw)
  const n = cleaned.length

  const layout = options.expectedText ? expectedLayout(options.expectedText) : null
  const expectedNorm = options.expectedText ? options.expectedText.toUpperCase().split(/\s+/).map(w => [...w].filter(c => MORSE[c]).join('')).filter(Boolean).join(' ') : ''
  const intent = !!layout && layout.marks.length === n

  const emptyMetrics: KeyingMetrics = {
    markCount: n, tichCount: 0, taCount: 0, durationMs: n ? cleaned[n - 1]!.up - cleaned[0]!.down : 0,
    unitMs: null, groupsPerMinute: null, taTichRatio: null, tichCv: null, taCv: null,
    gapRatio: { trong_chu: null, giua_chu: null, giua_tu: null }, driftPct: null, gapUnitMs: null, weighting: null, gapModel: 'standard',
  }
  const emptyExpected = layout ? { text: expectedNorm, markCount: layout.marks.length, matched: false, align: alignStats(expectedNorm, '') } : null
  if (!n) {
    return { marks: [], gaps: [], issues: [], chars: [], decoded: '', metrics: emptyMetrics, score: null, reliable: false, mode: 'free', expected: emptyExpected, dropped, tolerance: tol, targetUnitMs: target, notes: [] }
  }

  // 1) Phân loại tích/tà và ước lượng đơn vị.
  const durs = cleaned.map(m => m.up - m.down)
  const km = twoMeans([...durs].sort((a, b) => a - b))
  const clear = !!km && km.hi / km.lo >= KEYING_DEFAULTS.clusterRatio
  const thr = clear ? km!.thr : 2 * (target ?? KEYING_DEFAULTS.fallbackUnitMs)
  const kinds: MarkKind[] = durs.map(d => (d < thr ? 'tich' : 'ta'))
  const tichD = durs.filter((_, i) => kinds[i] === 'tich'), taD = durs.filter((_, i) => kinds[i] === 'ta')
  const unit = tichD.length ? median(tichD) : median(taD) / 3

  // 2) Khoảng nghỉ: ranh giới chữ/từ lấy từ chính các khoảng nghỉ (xem modelGaps); tỷ lệ tính theo đơn vị nghỉ trong chữ.
  const gapDurs = cleaned.slice(0, -1).map((m, i) => cleaned[i + 1]!.down - m.up)
  const model = modelGaps(gapDurs, unit, options.gapMode ?? 'auto')
  const unitG = model.unitMs
  const measuredKind = (g: number): GapKind => (g < model.charThr ? 'trong_chu' : g < model.wordThr ? 'giua_chu' : 'giua_tu')
  const measured: GapKind[] = gapDurs.map(measuredKind)
  const gaps: AnalyzedGap[] = gapDurs.map((g, i) => ({ index: i, startMs: cleaned[i]!.up, endMs: cleaned[i + 1]!.down, durMs: g, ratio: g / unitG, kind: intent ? layout!.gaps[i]! : measured[i]!, flagged: false }))
  // Mốc tham chiếu theo nhịp riêng của người phát (trung vị từng loại) dùng khi chấm không có văn bản mẫu.
  const ownRefs = Object.fromEntries((['trong_chu', 'giua_chu', 'giua_tu'] as GapKind[]).map((k) => {
    const xs = gaps.filter(g => g.kind === k).map(g => g.durMs)
    return [k, xs.length >= 3 ? median(xs) : null]
  })) as Record<GapKind, number | null>
  const ownRef = (k: GapKind): number | null => ownRefs[k]

  // 3) Phát hiện lỗi.
  const issues: KeyIssue[] = []
  const marks: AnalyzedMark[] = cleaned.map((m, i) => {
    const r = durs[i]! / unit, got = kinds[i]!
    const want = intent ? layout!.marks[i]! : got
    const ideal = MARK_IDEAL[want]
    const base = { part: 'mark' as const, index: i, startMs: m.down, endMs: m.up, ratio: r, ideal }
    let flagged = false
    if (want !== got) {
      flagged = true
      issues.push({ ...base, kind: 'nham', got, message: `Lần nhấn thứ ${i + 1}: đáng ra phát ${want === 'tich' ? 'tích' : 'tà'} nhưng lại phát ${got === 'tich' ? 'tích' : 'tà'} (${f1(r)} đơn vị).` })
    } else {
      const rel = (r - ideal) / ideal
      if (Math.abs(rel) > tol) {
        flagged = true
        const dir = rel > 0 ? 'dai' : 'ngan'
        issues.push({ ...base, kind: got === 'tich' ? 'meo_tich' : 'meo_ta', dir, message: `${got === 'tich' ? 'Tích' : 'Tà'} thứ ${i + 1} ${dir === 'dai' ? 'giữ quá dài' : 'nhả quá sớm'}: ${f1(r)} đơn vị, chuẩn là ${ideal}.` })
      }
    }
    return { index: i, startMs: m.down, endMs: m.up, durMs: durs[i]!, kind: got, ratio: r, ideal, flagged }
  })

  const holes = (r: number): boolean => {
    const ranges = (['trong_chu', 'giua_chu', 'giua_tu'] as GapKind[]).map(k => gapRange(k, tol))
    return !ranges.some(([lo, hi]) => r >= lo && r <= hi)
  }
  for (const g of gaps) {
    const base = { part: 'gap' as const, index: g.index, startMs: g.startMs, endMs: g.endMs, ratio: g.ratio, gapKind: g.kind, ideal: GAP_IDEAL[g.kind] }
    const where = `Khoảng nghỉ ${GAP_LABEL[g.kind]} sau lần nhấn ${g.index + 1}`
    if (intent) {
      const [lo, hi] = gapRange(g.kind, tol)
      if (g.ratio < lo) { g.flagged = true; issues.push({ ...base, kind: 'dinh', dir: 'ngan', message: `${where} quá ngắn (${f1(g.ratio)} đơn vị, chuẩn ${base.ideal}): bị dính.` }) }
      else if (g.ratio > hi) { g.flagged = true; issues.push({ ...base, kind: 'roi', dir: 'dai', message: `${where} quá dài (${f1(g.ratio)} đơn vị, chuẩn ${base.ideal}): bị rời.` }) }
    } else if (model.kind === 'cluster') {
      // So với nhịp riêng của người phát. Khoảng nghỉ rơi vào vùng giữa hai nhóm thì không biết là dính hay rời (cần văn bản mẫu);
      // chỉ khoảng nghỉ ngắn hơn hẳn nhóm nghỉ trong chữ mới chắc chắn là dính.
      const ref = ownRef(g.kind) ?? GAP_IDEAL[g.kind] * unitG
      const rel = g.durMs / ref - 1, refU = ref / unitG
      // Lửng lơ: khoảng nghỉ nằm ở khoảng 30–70% quãng giữa hai tâm nhóm liền kề (theo thang logarit) thì dù còn trong dung sai,
      // chỉ cần nhích nhẹ là đọc thành chữ khác. Đo theo vị trí giữa hai tâm nên tự thích ứng với từng ranh giới (trong chữ/giữa chữ/giữa từ).
      const ambiguous = ((): boolean => {
        const centers = [unitG, ownRefs.giua_chu ?? 3 * unitG, ownRefs.giua_tu ?? 7 * unitG].filter((c, i, arr) => i === 0 || c > arr[i - 1]!)
        for (let i = 0; i + 1 < centers.length; i++) {
          const lo = centers[i]!, hi = centers[i + 1]!
          if (g.durMs >= lo && g.durMs <= hi) { const p = Math.log(g.durMs / lo) / Math.log(hi / lo); return p >= 0.3 && p <= 0.7 }
        }
        return false
      })()
      if (g.kind === 'trong_chu' && rel < -tol) {
        g.flagged = true
        issues.push({ ...base, ideal: refU, kind: 'dinh', dir: 'ngan', message: `${where} chỉ ${f1(g.ratio)} đơn vị trong khi các khoảng nghỉ trong chữ khác khoảng ${f1(refU)}: các tín hiệu bị dính vào nhau.` })
      } else if (ambiguous || (rel > tol && g.kind !== 'giua_tu') || (rel < -tol && g.kind !== 'trong_chu')) {
        g.flagged = true
        issues.push({ ...base, ideal: refU, kind: 'mo_ho', message: `${where} dài ${f1(g.ratio)} đơn vị: lửng lơ giữa hai loại khoảng nghỉ nên người nhận dễ đọc sai. Nhập văn bản mẫu để biết là dính hay rời.` })
      }
    } else if (g.ratio < 1 - tol) {
      g.flagged = true
      issues.push({ ...base, kind: 'dinh', dir: 'ngan', message: `Khoảng nghỉ sau lần nhấn ${g.index + 1} chỉ ${f1(g.ratio)} đơn vị: các tín hiệu bị dính vào nhau.` })
    } else if (holes(g.ratio)) {
      g.flagged = true
      issues.push({ ...base, kind: 'mo_ho', message: `Khoảng nghỉ sau lần nhấn ${g.index + 1} dài ${f1(g.ratio)} đơn vị: lửng lơ giữa nghỉ trong chữ và giữa chữ nên người nhận dễ đọc sai. Nhập văn bản mẫu để biết là dính hay rời.` })
    }
  }
  issues.sort((a, b) => a.startMs - b.startMs)

  // 4) Giải mã như người nhận.
  const chars: DecodedChar[] = []
  let words = '', first = 0
  const flush = (last: number, wordBreakAfter: boolean) => {
    const pattern = marks.slice(first, last + 1).map(m => (m.kind === 'tich' ? '.' : '-')).join('')
    const ch = REVERSE[pattern] ?? '?'
    const flagged = marks.slice(first, last + 1).some(m => m.flagged) || gaps.slice(first, last).some(g => g.flagged)
    chars.push({ ch, pattern, firstMark: first, lastMark: last, startMs: marks[first]!.startMs, endMs: marks[last]!.endMs, flagged })
    words += ch + (wordBreakAfter ? ' ' : '')
    first = last + 1
  }
  for (let i = 0; i < n; i++) {
    if (i === n - 1) flush(i, false)
    else {
      const k = measured[i]!
      if (k !== 'trong_chu') flush(i, k === 'giua_tu')
    }
  }
  const decoded = words.trim()

  // 5) Chỉ số.
  const gapOf = (k: GapKind) => { const xs = gaps.filter(g => g.kind === k).map(g => g.ratio); return xs.length ? median(xs) : null }
  const norm = marks.map(m => (m.kind === 'tich' ? m.durMs : m.durMs / 3))
  let driftPct: number | null = null
  if (n >= 8) {
    const h = Math.floor(n / 2), a = median(norm.slice(0, h)), b = median(norm.slice(h))
    if (a > 0 && b > 0) driftPct = (a / b - 1) * 100
  }
  const tichCv = cvOf(tichD), taCv = cvOf(taD)
  const taTichRatio = tichD.length && taD.length ? median(taD) / median(tichD) : null
  const metrics: KeyingMetrics = {
    markCount: n, tichCount: tichD.length, taCount: taD.length, durationMs: cleaned[n - 1]!.up - cleaned[0]!.down,
    unitMs: unit, groupsPerMinute: gpmOfUnitMs(model.kind === 'cluster' ? (unit + unitG) / 2 : unit), taTichRatio, tichCv, taCv,
    gapRatio: { trong_chu: gapOf('trong_chu'), giua_chu: gapOf('giua_chu'), giua_tu: gapOf('giua_tu') }, driftPct,
    gapUnitMs: gaps.length ? unitG : null, weighting: gaps.length ? unit / unitG : null, gapModel: model.kind,
  }

  // Nhận xét kỹ thuật: độ lệch hệ thống và độ tin cậy của cách tách chữ.
  const notes: string[] = []
  if (model.kind === 'cluster' && (unit / unitG < 0.7 || unit / unitG > 1.4)) {
    notes.push(unit < unitG
      ? `Tích của bạn ngắn hơn khoảng nghỉ trong chữ (${Math.round(unit)} ms so với ${Math.round(unitG)} ms). Hệ thống đã tự tách chữ theo nhịp nghỉ nên vẫn đọc được.`
      : `Tích của bạn dài hơn khoảng nghỉ trong chữ (${Math.round(unit)} ms so với ${Math.round(unitG)} ms). Hệ thống đã tự tách chữ theo nhịp nghỉ nên vẫn đọc được.`)
  }
  const gc = gaps.filter(g => g.kind === 'giua_chu').map(g => g.durMs), gi = gaps.filter(g => g.kind === 'trong_chu').map(g => g.durMs)
  if (gc.length >= 3 && gi.length >= 3) {
    const ratio = median(gc) / median(gi)
    if (ratio < 2.3) notes.push(`Nghỉ giữa chữ trung bình chỉ bằng ${f1(ratio)} lần nghỉ trong chữ (chuẩn 3): các chữ dễ bị dính nhau.`)
    else if (ratio > 4.2) notes.push(`Nghỉ giữa chữ trung bình bằng ${f1(ratio)} lần nghỉ trong chữ (chuẩn 3): các chữ bị rời xa nhau.`)
  }
  if (chars.length >= 15 && chars.filter(c => c.pattern.length === 1).length / chars.length >= 0.8) {
    notes.push('Hầu hết chữ chỉ có một tín hiệu, có thể ranh giới chữ chưa được tách đúng. Hãy thử đổi cách tách chữ hoặc kiểm tra tần số âm và độ nhiễu của tệp.')
  }

  // 6) Điểm: 60% tỷ lệ phần tử đúng, 20% tỷ lệ tà/tích gần 3, 20% độ đều; có văn bản mẫu thì nhân thêm độ đọc đúng.
  let score: number | null = null
  if (n >= 2) {
    const total = marks.length + gaps.length
    const okPart = 1 - Math.min(1, issues.length / total)
    const ratioPart = taTichRatio === null ? 1 : 1 - Math.min(1, Math.abs(taTichRatio - 3) / 1.5)
    const cvs = [tichCv, taCv].filter((x): x is number => x !== null)
    const steadyPart = cvs.length ? 1 - Math.min(1, (cvs.reduce((a, b) => a + b, 0) / cvs.length) / 0.35) : 1
    score = 100 * (0.6 * okPart + 0.2 * ratioPart + 0.2 * steadyPart)
    // Có văn bản mẫu: nhịp đẹp mà người nhận đọc sai thì vẫn không đạt, nên điểm bị nhân theo độ đọc đúng (tối thiểu 40%).
    if (layout) score *= 0.4 + 0.6 * alignStats(expectedNorm, decoded).acc
    score = Math.round(score)
  }

  return {
    marks, gaps, issues, chars, decoded, metrics, score, reliable: n >= 10,
    mode: intent ? 'expected' : 'free',
    expected: layout ? { text: expectedNorm, markCount: layout.marks.length, matched: intent, align: alignStats(expectedNorm, decoded) } : null,
    dropped, tolerance: tol, targetUnitMs: target, notes,
  }
}

export function gradeOfKeyingScore(score: number | null): string {
  if (score === null) return 'Chưa đủ dữ liệu'
  return score >= 90 ? 'Xuất sắc' : score >= 75 ? 'Tốt' : score >= 60 ? 'Khá' : 'Cần luyện thêm'
}
