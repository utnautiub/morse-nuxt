import test from 'node:test'
import assert from 'node:assert/strict'
import { pageContextBlock, sanitizeAiPagePayload } from '../../app/utils/ai-page-context'
import { aiPageHint } from '../../app/config/ai-pages'
import { alignSummary, weakFromAlign } from '../../app/utils/ai-prompts'

test('ngữ cảnh trang từ trình duyệt được lọc trước khi đưa vào lời nhắc', () => {
  assert.equal(sanitizeAiPagePayload(null), null)
  assert.equal(sanitizeAiPagePayload([]), null)
  assert.equal(sanitizeAiPagePayload({ path: 'https://evil.example/x' }), null)
  assert.equal(sanitizeAiPagePayload({ path: '/code<script>' }), null)
  const page = sanitizeAiPagePayload({ path: '/train/koch', title: 'Luyện\u0000 thu', purpose: 'x'.repeat(900), data: 'y'.repeat(5000) })
  assert.ok(page)
  assert.equal(page.title, 'Luyện  thu', 'ký tự điều khiển được thay bằng khoảng trắng')
  assert.equal(page.purpose.length, 300)
  assert.equal(page.data?.length, 1500)
  assert.equal(sanitizeAiPagePayload({ path: '/progress', data: 42 })?.data, undefined)
})

test('khối ngữ cảnh trang chỉ có dữ liệu khi được truyền vào', () => {
  assert.equal(pageContextBlock(null), '')
  const plain = pageContextBlock({ path: '/code', title: 'Bảng mã Morse', purpose: 'Tra cứu' })
  assert.match(plain, /Bảng mã Morse \(\/code\)/)
  assert.doesNotMatch(plain, /Dữ liệu đang hiển thị/)
  assert.match(pageContextBlock({ path: '/code', title: 'Bảng mã', purpose: 'Tra cứu', data: '{"a":1}' }), /Dữ liệu đang hiển thị.*\{"a":1\}/)
})

test('mỗi trang đều có mô tả và câu hỏi gợi ý cho trợ lý', () => {
  for (const path of ['/', '/code', '/learn', '/reflex', '/send', '/write', '/audio', '/exam', '/exam/basic', '/exam/standard', '/exam/stats', '/train/koch', '/train/adaptive', '/plans', '/coach', '/progress', '/settings', '/help', '/admin/rag', '/khong-ton-tai']) {
    const hint = aiPageHint(path)
    assert.ok(hint.title && hint.purpose, path)
    assert.ok(hint.suggestions.length >= 2, path)
  }
  assert.equal(aiPageHint('/train/farnsworth').title, aiPageHint('/train/koch').title)
  assert.equal(aiPageHint('/code/').title, 'Bảng mã Morse')
})

test('tóm tắt kết quả chấm đưa ký tự yếu và cặp nhầm vào câu hỏi', () => {
  const r = { per: { S: [4, 2] as [number, number], H: [3, 1] as [number, number], E: [5, 5] as [number, number] }, conf: { H: { S: 2 }, S: { I: 1 } }, correct: 8, wrong: 3, missed: 1, extra: 0, n: 12, acc: 8 / 12 }
  assert.equal(weakFromAlign(r), 'H 1/3, S 2/4')
  const text = alignSummary(r)
  assert.match(text, /độ chính xác 67%/)
  assert.match(text, /hay nhầm: H→S ×2, S→I ×1/)
  assert.doesNotMatch(text, /thừa/)
})
