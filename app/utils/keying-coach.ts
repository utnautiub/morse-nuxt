// Huấn luyện nhịp phát Morse: bản tóm tắt tối thiểu gửi cho AI, lời khuyên ngoại tuyến và bản ghi lịch sử.
// Thuần túy (không dùng Vue/DOM) để máy chủ và trình duyệt dùng chung.
import type { GapKind, IssueKind, KeyingAnalysis } from './morse/keying'

export type KeyingSource = 'space' | 'audio'

const ISSUE_KINDS: IssueKind[] = ['meo_tich', 'meo_ta', 'nham', 'dinh', 'roi', 'mo_ho']
const GAP_KINDS: GapKind[] = ['trong_chu', 'giua_chu', 'giua_tu']

export interface KeyingSummary {
  source: KeyingSource
  markCount: number
  reliable: boolean
  score: number | null
  mode: 'free' | 'expected'
  groupsPerMinute: number | null
  taTichRatio: number | null
  /** Phần trăm (0–100). */
  tichCvPct: number | null
  taCvPct: number | null
  gapMedian: Record<GapKind, number | null>
  driftPct: number | null
  /** Số lỗi theo loại. */
  issueCounts: Record<IssueKind, number>
  issueSamples: Array<{ kind: IssueKind; gapKind: GapKind | null; dir: 'ngan' | 'dai' | null; ratio: number; atSec: number }>
  /** Chỉ số, không gửi nội dung văn bản. */
  expected: { provided: boolean; matched: boolean; accuracyPct: number | null; wrong: number; missed: number; extra: number }
  /** Tối đa 5 điểm gần nhất (cũ → mới) để AI nhận xét xu hướng. */
  recentScores: number[]
}

const round = (x: number | null | undefined, d = 1): number | null => (x === null || x === undefined || !Number.isFinite(x) ? null : Math.round(x * 10 ** d) / 10 ** d)

/** Tóm tắt tối thiểu. Không gồm thời điểm thô, tên tệp hay văn bản mẫu/giải mã. */
export function summarizeKeying(a: KeyingAnalysis, source: KeyingSource, recentScores: number[] = []): KeyingSummary {
  const counts = Object.fromEntries(ISSUE_KINDS.map(k => [k, 0])) as Record<IssueKind, number>
  for (const i of a.issues) counts[i.kind]++
  const al = a.expected?.align
  return {
    source,
    markCount: a.metrics.markCount,
    reliable: a.reliable,
    score: a.score,
    mode: a.mode,
    groupsPerMinute: round(a.metrics.groupsPerMinute),
    taTichRatio: round(a.metrics.taTichRatio, 2),
    tichCvPct: a.metrics.tichCv === null ? null : Math.round(a.metrics.tichCv * 100),
    taCvPct: a.metrics.taCv === null ? null : Math.round(a.metrics.taCv * 100),
    gapMedian: { trong_chu: round(a.metrics.gapRatio.trong_chu), giua_chu: round(a.metrics.gapRatio.giua_chu), giua_tu: round(a.metrics.gapRatio.giua_tu) },
    driftPct: a.metrics.driftPct === null ? null : Math.round(a.metrics.driftPct),
    issueCounts: counts,
    issueSamples: a.issues.slice(0, 6).map(i => ({ kind: i.kind, gapKind: i.gapKind ?? null, dir: i.dir ?? null, ratio: round(i.ratio) ?? 0, atSec: round(i.startMs / 1000) ?? 0 })),
    expected: { provided: !!a.expected, matched: !!a.expected?.matched, accuracyPct: al && al.n ? Math.round(al.acc * 100) : null, wrong: al?.wrong ?? 0, missed: al?.missed ?? 0, extra: al?.extra ?? 0 },
    recentScores: recentScores.filter(Number.isFinite).slice(-5).map(s => Math.round(Math.max(0, Math.min(100, s)))),
  }
}

const num = (v: unknown, min: number, max: number): number | null => {
  const n = typeof v === 'number' ? v : NaN
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : null
}
const int = (v: unknown, max: number): number => Math.round(num(v, 0, max) ?? 0)

/** Lọc lại dữ liệu nhận từ client: chỉ giữ trường, kiểu và khoảng giá trị hợp lệ. Trả về null nếu không đủ để nhận xét. */
export function sanitizeKeyingSummary(value: unknown): KeyingSummary | null {
  if (!value || typeof value !== 'object') return null
  const o = value as Record<string, unknown>
  const markCount = int(o.markCount, 5000)
  if (markCount < 2) return null
  const counts = Object.fromEntries(ISSUE_KINDS.map(k => [k, int((o.issueCounts as Record<string, unknown> | undefined)?.[k], 5000)])) as Record<IssueKind, number>
  const gm = (o.gapMedian && typeof o.gapMedian === 'object' ? o.gapMedian : {}) as Record<string, unknown>
  const ex = (o.expected && typeof o.expected === 'object' ? o.expected : {}) as Record<string, unknown>
  const samples = Array.isArray(o.issueSamples) ? o.issueSamples.slice(0, 6).flatMap((s): KeyingSummary['issueSamples'] => {
    if (!s || typeof s !== 'object') return []
    const r = s as Record<string, unknown>
    if (!ISSUE_KINDS.includes(r.kind as IssueKind)) return []
    return [{
      kind: r.kind as IssueKind,
      gapKind: GAP_KINDS.includes(r.gapKind as GapKind) ? r.gapKind as GapKind : null,
      dir: r.dir === 'ngan' || r.dir === 'dai' ? r.dir : null,
      ratio: round(num(r.ratio, 0, 100)) ?? 0,
      atSec: round(num(r.atSec, 0, 3600)) ?? 0,
    }]
  }) : []
  return {
    source: o.source === 'audio' ? 'audio' : 'space',
    markCount,
    reliable: o.reliable === true,
    score: num(o.score, 0, 100) === null ? null : Math.round(num(o.score, 0, 100)!),
    mode: o.mode === 'expected' ? 'expected' : 'free',
    groupsPerMinute: round(num(o.groupsPerMinute, 0, 400)),
    taTichRatio: round(num(o.taTichRatio, 0, 20), 2),
    tichCvPct: num(o.tichCvPct, 0, 500) === null ? null : Math.round(num(o.tichCvPct, 0, 500)!),
    taCvPct: num(o.taCvPct, 0, 500) === null ? null : Math.round(num(o.taCvPct, 0, 500)!),
    gapMedian: { trong_chu: round(num(gm.trong_chu, 0, 100)), giua_chu: round(num(gm.giua_chu, 0, 100)), giua_tu: round(num(gm.giua_tu, 0, 100)) },
    driftPct: num(o.driftPct, -500, 500) === null ? null : Math.round(num(o.driftPct, -500, 500)!),
    issueCounts: counts,
    issueSamples: samples,
    expected: { provided: ex.provided === true, matched: ex.matched === true, accuracyPct: num(ex.accuracyPct, 0, 100) === null ? null : Math.round(num(ex.accuracyPct, 0, 100)!), wrong: int(ex.wrong, 5000), missed: int(ex.missed, 5000), extra: int(ex.extra, 5000) },
    recentScores: Array.isArray(o.recentScores) ? o.recentScores.slice(-5).flatMap(s => { const n = num(s, 0, 100); return n === null ? [] : [Math.round(n)] }) : [],
  }
}

export const KEYING_COACH_INSTRUCTIONS = `Bạn là huấn luyện viên phát tín hiệu Morse bằng phím, trả lời tiếng Việt tự nhiên, cụ thể, ngắn gọn (3–5 câu, tối đa khoảng 110 từ), không Markdown, không chào hỏi, kết luận trước. Chỉ dựa trên số liệu tổng hợp được cung cấp; không bịa văn bản người dùng phát và không suy đoán điều chưa có số liệu. Quy ước: tích là tín hiệu ngắn, tà là tín hiệu dài = 3 tích; nghỉ trong chữ = 1 tích, nghỉ giữa chữ = 3, giữa từ = 7 (đơn vị = 1 tích của chính người phát). Các lỗi: meo_tich/meo_ta = độ dài lệch chuẩn; nham = phát tích thành tà hoặc ngược lại; dinh = khoảng nghỉ quá ngắn nên tín hiệu dính nhau; roi = khoảng nghỉ quá dài nên chữ bị rời; mo_ho = khoảng nghỉ lửng lơ giữa hai mức (chưa biết là dính hay rời vì không có văn bản mẫu). taTichRatio chuẩn 3; tichCvPct/taCvPct càng thấp càng đều; driftPct dương là nhanh dần, âm là chậm dần. Chọn 1–2 vấn đề nặng nhất (nhiều lỗi nhất hoặc lệch chuẩn nhất) và đưa cách sửa bằng thao tác cụ thể, ví dụ đếm nhẩm khi giữ tà hoặc nhả hẳn tay giữa chữ. Nếu reliable=false hoặc markCount dưới 10, nói rõ đây mới là nhận xét sơ bộ. Nếu mode=free và có mo_ho, khuyên nhập văn bản mẫu để phân biệt dính/rời. Nếu có recentScores, nhận xét ngắn xu hướng so với lần này. Không yêu cầu thông tin nhận dạng cá nhân.`

const f1 = (x: number): string => x.toFixed(1).replace('.', ',')

/** Lời khuyên dựa trên luật, dùng được khi không có mạng. Tối đa 4 ý, ưu tiên theo mức nghiêm trọng. */
export function localKeyingAdvice(a: KeyingAnalysis): string[] {
  const tips: string[] = []
  const m = a.metrics
  const count = (k: IssueKind) => a.issues.filter(i => i.kind === k).length
  if (m.markCount < 2) return ['Chưa đủ dữ liệu. Hãy phát một đoạn ngắn, ít nhất 10 lần nhấn.']
  if (!a.reliable) tips.push(`Mới có ${m.markCount} lần nhấn nên đây chỉ là nhận xét sơ bộ; hãy phát từ 10 lần nhấn trở lên.`)
  if (m.taTichRatio !== null && m.taTichRatio < 2.4) tips.push(`Tà đang quá ngắn (chỉ khoảng ${f1(m.taTichRatio)} lần tích, chuẩn là 3). Giữ phím lâu hơn và đếm nhẩm “một – hai – ba” cho mỗi tà.`)
  else if (m.taTichRatio !== null && m.taTichRatio > 3.8) tips.push(`Tà đang quá dài (khoảng ${f1(m.taTichRatio)} lần tích, chuẩn là 3). Nhả phím sớm hơn; tà chỉ dài bằng ba tích.`)
  const dinh = count('dinh'), roi = count('roi'), moHo = count('mo_ho'), nham = count('nham')
  if (dinh) tips.push(`Có ${dinh} chỗ bị dính. Sau mỗi chữ hãy nghỉ bằng đúng một tà (ba tích) trước khi nhấn chữ tiếp theo; giữa hai từ nghỉ dài gấp đôi thế.`)
  if (roi) tips.push(`Có ${roi} chỗ bị rời. Giữa các tích và tà trong cùng một chữ chỉ nghỉ bằng một tích, đừng ngừng tay.`)
  if (nham) tips.push(`Có ${nham} chỗ phát nhầm tích thành tà hoặc ngược lại. Hãy giảm tốc độ và đọc nhẩm chữ trước khi phát.`)
  if (moHo) tips.push(`Có ${moHo} khoảng nghỉ lửng lơ giữa nghỉ trong chữ và nghỉ giữa chữ. Nhập văn bản mẫu để biết đó là dính hay rời.`)
  for (const note of a.notes) if (note.includes('dễ bị dính') || note.includes('rời xa')) tips.push(note)
  if (m.tichCv !== null && m.tichCv > 0.25) tips.push(`Độ dài các tích lệch nhau khoảng ${Math.round(m.tichCv * 100)}%. Nhấn gọn và đều tay hơn; tập với tốc độ thấp trước.`)
  if (m.driftPct !== null && Math.abs(m.driftPct) > 15) tips.push(`Nhịp ${m.driftPct > 0 ? 'nhanh dần' : 'chậm dần'} khoảng ${Math.abs(Math.round(m.driftPct))}% từ đầu đến cuối. Chọn tốc độ vừa sức và giữ đều suốt bài.`)
  if (!tips.length) tips.push(a.issues.length ? 'Nhịp khá ổn, chỉ còn vài lỗi nhỏ; xem vị trí đánh dấu đỏ trên dạng sóng.' : 'Nhịp rất đều. Có thể tăng tốc độ mục tiêu thêm 2–3 nhóm/phút.')
  return tips.slice(0, 4)
}

/** Bản ghi lịch sử gọn lưu trên thiết bị. Không lưu thời điểm thô, văn bản hay tên tệp. */
export interface KeyingRecord {
  id?: string
  ts: number
  source: KeyingSource
  score: number
  markCount: number
  groupsPerMinute: number | null
  taTichRatio: number | null
  tichCvPct: number | null
  taCvPct: number | null
  driftPct: number | null
  issues: number
  issueCounts: Record<IssueKind, number>
  withText: boolean
  readAccPct: number | null
}

export function buildKeyingRecord(a: KeyingAnalysis, source: KeyingSource, ts: number = Date.now()): KeyingRecord | null {
  if (a.score === null) return null
  const s = summarizeKeying(a, source)
  return {
    ts, source, score: a.score, markCount: s.markCount, groupsPerMinute: s.groupsPerMinute, taTichRatio: s.taTichRatio,
    tichCvPct: s.tichCvPct, taCvPct: s.taCvPct, driftPct: s.driftPct, issues: a.issues.length, issueCounts: s.issueCounts,
    withText: s.expected.provided, readAccPct: s.expected.accuracyPct,
  }
}
