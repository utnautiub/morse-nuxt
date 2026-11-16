// Hiệu chuẩn nhịp phát từ một tệp âm thanh xuất ra từ phần mềm gốc (hoặc từ app này để so sánh).
//
//   npx tsx scripts/calibrate-morse.ts <tệp.mp3|wav> --text "= ABCDE FGHIJ +" [--tone 600]
//
// Cần ffmpeg trong PATH để giải mã tệp. In ra: đơn vị (ms) và tốc độ đo được, tỷ lệ tà/tích,
// khoảng nghỉ trung vị theo loại (đơn vị), khoảng nghỉ giữa nhóm, và khoảng nghỉ ngay sau "=" / trước "+".
// Dùng các con số "giữa nhóm" và "quanh = +" để điền groupSpaceUnits (useTraining.ts) và frameGapUnits.
import { spawnSync } from 'node:child_process'
import { extractKeyMarks } from '../app/utils/morse/audio-keying'
import { analyzeKeying, gpmOfUnitMs } from '../app/utils/morse/keying'
import { MORSE } from '../app/utils/morse/code'

const args = process.argv.slice(2)
const file = args.find(a => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--text' && args[args.indexOf(a) - 1] !== '--tone')
const opt = (name: string): string | undefined => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined }
if (!file) { console.error('Dùng: npx tsx scripts/calibrate-morse.ts <tệp> --text "= ... +" [--tone Hz]'); process.exit(2) }

const RATE = 16000
const dec = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 })
if (dec.status !== 0) { console.error('ffmpeg không giải mã được tệp:', dec.stderr?.toString()); process.exit(1) }
const samples = new Float32Array(dec.stdout.buffer.slice(dec.stdout.byteOffset, dec.stdout.byteOffset + dec.stdout.byteLength))

const ex = extractKeyMarks(samples, RATE, { toneHz: opt('tone') ? Number(opt('tone')) : undefined })
console.log(`Tín hiệu: ${ex.quality}, ${ex.toneHz} Hz, ${ex.marks.length} lần nhấn, dài ${ex.durationSec.toFixed(1)} s`)
ex.warnings.forEach(w => console.log('  ! ' + w))
if (ex.marks.length < 10) { console.error('Quá ít lần nhấn để hiệu chuẩn.'); process.exit(1) }

const text = opt('text')
// Tệp thật thường có vài xung nhiễu ở đầu/cuối. Khi biết văn bản mẫu, chọn đoạn liên tục cho ra đúng văn bản đó.
const expectedMarks = text ? text.trim().split(/\s+/).reduce((n, t) => n + [...t].reduce((k, ch) => k + (MORSE[ch]?.length ?? 0), 0), 0) : 0
let marks = ex.marks
if (expectedMarks && marks.length > expectedMarks && marks.length - expectedMarks <= 12) {
  const extra = marks.length - expectedMarks
  const norm = (v: string) => v.replace(/\s+/g, '')
  let best = marks.slice(0, expectedMarks)
  for (let head = 0; head <= extra; head++) {
    const cand = marks.slice(head, head + expectedMarks)
    if (norm(analyzeKeying(cand, { expectedText: text, gapMode: 'standard' }).decoded) === norm(text!)) { best = cand; break }
  }
  console.log(`Đã bỏ ${extra} xung thừa ở đầu/cuối tệp.`)
  marks = best
}
const a = analyzeKeying(marks, { expectedText: text, gapMode: 'standard' })
const m = a.metrics
const f = (x: number | null, d = 2) => (x == null ? '—' : x.toFixed(d))

// Đơn vị lấy từ chu kỳ tích→tích (= 2 đơn vị) nên không phụ thuộc việc đo mép tín hiệu bị lệch vài ms.
const periods: number[] = []
for (let i = 0; i + 1 < a.marks.length; i++) {
  const g = a.gaps.find(x => x.index === i)
  if (g && g.kind === 'trong_chu' && a.marks[i]!.kind === 'tich' && a.marks[i + 1]!.kind === 'tich') periods.push((a.marks[i + 1]!.startMs - a.marks[i]!.startMs) / 2)
}
periods.sort((x, y) => x - y)
const unit = periods.length >= 5 ? periods[Math.floor(periods.length / 2)]! : m.unitMs
if (!unit) { console.error('Không đo được đơn vị.'); process.exit(1) }
console.log(`Đơn vị: ${unit.toFixed(1)} ms (theo chu kỳ tích-tích)  ·  tốc độ ≈ ${(gpmOfUnitMs(unit)).toFixed(1)} nhóm/phút (${(gpmOfUnitMs(unit) * 5).toFixed(1)} chữ/phút)`)
console.log(`Tà ÷ tích đo được: ${f(m.taTichRatio)} (chuẩn 3)  ·  CV tích ${f(m.tichCv, 3)}, tà ${f(m.taCv, 3)}`)
const gapMs = (kind: string) => { const v = a.gaps.filter(g => g.kind === kind).map(g => g.durMs).sort((x, y) => x - y); return v.length ? v[Math.floor(v.length / 2)]! : null }
for (const [k, label] of [['trong_chu', 'trong chữ'], ['giua_chu', 'giữa chữ'], ['giua_tu', 'giữa từ/nhóm']] as const) {
  const v = gapMs(k); console.log(`Nghỉ ${label}: ${v == null ? '—' : `${v.toFixed(0)} ms = ${(v / unit).toFixed(2)} đơn vị`}`)
}

const tokens = (text ?? '').trim().split(/\s+/).filter(Boolean)
if (tokens.length >= 4 && tokens[0] === '=' && tokens.at(-1) === '+' && a.expected?.matched) {
  const counts = tokens.map(t => [...t].reduce((n, ch) => n + (MORSE[ch]?.length ?? 0), 0))
  const total = counts.reduce((x, y) => x + y, 0)
  const after = a.gaps.find(g => g.index === counts[0]! - 1)
  const before = a.gaps.find(g => g.index === total - counts.at(-1)! - 1)
  const inner: number[] = []
  let acc = counts[0]!
  for (let t = 1; t < tokens.length - 2; t++) { acc += counts[t]!; const g = a.gaps.find(x => x.index === acc - 1); if (g) inner.push(g.durMs / unit) }
  inner.sort((x, y) => x - y)
  const med = inner.length ? inner[Math.floor(inner.length / 2)]! : null
  console.log('')
  if (med != null) console.log(`Nghỉ giữa các nhóm: ${med.toFixed(2)} đơn vị  → groupSpaceUnits ≈ ${med.toFixed(1)}`)
  if (after && before) console.log(`Ngay sau "=": ${(after.durMs / unit).toFixed(2)} đơn vị  ·  ngay trước "+": ${(before.durMs / unit).toFixed(2)} đơn vị  → frameGapUnits ≈ ${(((after.durMs + before.durMs) / 2) / unit).toFixed(1)}`)
} else {
  console.log('\nBỏ qua phần đo khung "=" / "+": cần --text bắt đầu bằng "=" và kết thúc bằng "+", và số lần nhấn khớp văn bản' + (text && a.expected && !a.expected.matched ? ` (đo ${a.marks.length}, mong đợi ${a.expected.markCount}).` : '.'))
}
const first = marks[0]!.down, last = marks.at(-1)!.up
console.log(`\nTừ lần nhấn đầu đến cuối: ${((last - first) / 1000).toFixed(1)} s`)
