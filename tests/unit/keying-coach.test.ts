import test from 'node:test'
import assert from 'node:assert/strict'
import { MORSE } from '../../app/utils/morse/code'
import { analyzeKeying, type KeyMark } from '../../app/utils/morse/keying'
import { KEYING_COACH_INSTRUCTIONS, buildKeyingRecord, localKeyingAdvice, sanitizeKeyingSummary, summarizeKeying } from '../../app/utils/keying-coach'

function keyText(text: string, o: { unit?: number; ta?: number; char?: number; inner?: number } = {}): KeyMark[] {
  const u = o.unit ?? 80, out: KeyMark[] = []
  let t = 0
  text.split(/\s+/).filter(Boolean).forEach((w, wi) => [...w].forEach((ch, ci) => [...MORSE[ch]!].forEach((sym, si) => {
    if (out.length) t += (si > 0 ? (o.inner ?? 1) : ci > 0 ? (o.char ?? 3) : 7) * u
    const d = (sym === '.' ? 1 : (o.ta ?? 3)) * u
    out.push({ down: t, up: t + d }); t += d
    void wi
  })))
  return out
}
const SECRET = 'VN1ABC'

test('bản tóm tắt gửi AI không chứa văn bản mẫu, chữ giải mã hay thời điểm thô', () => {
  const a = analyzeKeying(keyText(`CQ DE ${SECRET}`), { expectedText: `CQ DE ${SECRET}` })
  const json = JSON.stringify(summarizeKeying(a, 'space', [70, 80]))
  assert.ok(!json.includes(SECRET))
  assert.ok(!json.includes('CQ'))
  assert.ok(!/"marks"|"down"|"up"|"decoded"|"text"/.test(json))
  assert.ok(json.length < 2500)
})

test('tóm tắt phản ánh số liệu và loại lỗi', () => {
  const s = summarizeKeying(analyzeKeying(keyText('EE', { char: 1.2 }), { expectedText: 'EE' }), 'audio')
  assert.equal(s.source, 'audio')
  assert.equal(s.mode, 'expected')
  assert.equal(s.issueCounts.dinh, 1)
  assert.equal(s.issueSamples[0]!.kind, 'dinh')
  assert.equal(s.issueSamples[0]!.gapKind, 'giua_chu')
  assert.equal(s.expected.provided, true)
})

test('sanitize: lọc trường lạ, giới hạn giá trị, bỏ loại lỗi không hợp lệ', () => {
  const dirty = {
    source: 'space', markCount: 9_999_999, reliable: true, score: 250, mode: 'expected', fileName: 'bi-mat.mp3', text: SECRET,
    groupsPerMinute: 1e9, taTichRatio: -4, tichCvPct: 'x', issueCounts: { dinh: 3, hack: 99, roi: -5 },
    issueSamples: [{ kind: 'dinh', gapKind: 'giua_chu', dir: 'ngan', ratio: 1.2, atSec: 3, extra: 'x' }, { kind: 'rm -rf', ratio: 1, atSec: 1 }, null, 'oops'],
    gapMedian: { trong_chu: 1.1, giua_chu: 'abc' }, expected: { provided: true, matched: 'yes', accuracyPct: 400, wrong: 2 },
    recentScores: [10, 'a', 999, NaN, 50, 60, 70, 80, 90],
  }
  const s = sanitizeKeyingSummary(dirty)!
  assert.ok(s)
  const json = JSON.stringify(s)
  assert.ok(!json.includes('bi-mat') && !json.includes(SECRET) && !json.includes('hack') && !json.includes('rm -rf'))
  assert.equal(s.markCount, 5000)
  assert.equal(s.score, 100)
  assert.equal(s.groupsPerMinute, 400)
  assert.equal(s.taTichRatio, 0)
  assert.equal(s.tichCvPct, null)
  assert.equal(s.issueCounts.dinh, 3)
  assert.equal(s.issueCounts.roi, 0)
  assert.equal(s.issueSamples.length, 1)
  assert.equal(s.gapMedian.giua_chu, null)
  assert.equal(s.expected.matched, false)
  assert.equal(s.expected.accuracyPct, 100)
  assert.ok(s.recentScores.length <= 5 && s.recentScores.every(n => n >= 0 && n <= 100))
})

test('sanitize: từ chối đầu vào rỗng, sai kiểu hoặc quá ít dữ liệu', () => {
  for (const bad of [null, undefined, 'x', 5, [], {}, { markCount: 1 }]) assert.equal(sanitizeKeyingSummary(bad), null)
})

test('sanitize giữ nguyên bản tóm tắt hợp lệ do summarizeKeying tạo ra', () => {
  const s = summarizeKeying(analyzeKeying(keyText('CQ DE VN1ABC K', { ta: 2.2 })), 'space', [60, 70])
  assert.deepEqual(sanitizeKeyingSummary(JSON.parse(JSON.stringify(s))), s)
})

test('lời khuyên ngoại tuyến: tà ngắn, dính, rời, sơ bộ', () => {
  const shortTa = localKeyingAdvice(analyzeKeying(keyText('ANANAN', { ta: 2 })))
  assert.ok(shortTa.some(t => t.includes('Tà đang quá ngắn')))
  const dinh = localKeyingAdvice(analyzeKeying(keyText('EEEE', { char: 1.2 }), { expectedText: 'EEEE' }))
  assert.ok(dinh.some(t => t.includes('bị dính')))
  const roi = localKeyingAdvice(analyzeKeying(keyText('IIII', { inner: 2.8 }), { expectedText: 'IIII' }))
  assert.ok(roi.some(t => t.includes('bị rời')))
  assert.ok(localKeyingAdvice(analyzeKeying(keyText('EE'))).some(t => t.includes('sơ bộ')))
  assert.ok(localKeyingAdvice(analyzeKeying([])).length === 1)
})

test('lời khuyên ngoại tuyến: nhịp chuẩn được khen, tối đa 4 ý', () => {
  assert.ok(localKeyingAdvice(analyzeKeying(keyText('CQ CQ DE VN1ABC K'))).some(t => t.includes('Nhịp rất đều')))
  const worst = analyzeKeying(keyText('CQ CQ DE VN1ABC PSE K', { ta: 1.9, char: 1.2 }), { expectedText: 'CQ CQ DE VN1ABC PSE K' })
  assert.ok(localKeyingAdvice(worst).length <= 4)
})

test('bản ghi lịch sử gọn, không có dữ liệu thô', () => {
  assert.equal(buildKeyingRecord(analyzeKeying([]), 'space'), null)
  const rec = buildKeyingRecord(analyzeKeying(keyText(`CQ DE ${SECRET}`), { expectedText: `CQ DE ${SECRET}` }), 'audio', 1700000000000)!
  assert.equal(rec.ts, 1700000000000)
  assert.equal(rec.source, 'audio')
  assert.equal(rec.withText, true)
  assert.equal(rec.readAccPct, 100)
  assert.ok(!JSON.stringify(rec).includes(SECRET))
  assert.ok(JSON.stringify(rec).length < 700)
})

test('chỉ dẫn cho AI nêu rõ các giới hạn quan trọng', () => {
  for (const must of ['không bịa', 'sơ bộ', 'văn bản mẫu', 'dinh', 'roi', 'mo_ho']) assert.ok(KEYING_COACH_INSTRUCTIONS.includes(must), must)
})
