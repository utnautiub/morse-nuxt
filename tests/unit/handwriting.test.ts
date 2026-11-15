import test from 'node:test'
import assert from 'node:assert/strict'
import { buildHandwritingRequest, gradeHandwriting, parseHandwritingResponse, requestHandwritingRead } from '../../app/utils/handwriting'

test('yêu cầu gửi đúng số ảnh, thứ tự ô và bảng ký tự', () => {
  const body = buildHandwritingRequest(['AAA', 'BBB', 'CCC'], 'digits')
  const parts = body.contents[0]!.parts
  assert.equal(parts.filter(p => 'inlineData' in p).length, 3)
  assert.ok((parts[0] as { text: string }).text.includes('0123456789'))
  assert.deepEqual(parts.filter(p => 'text' in p).slice(1).map(p => (p as { text: string }).text), ['Ô 1:', 'Ô 2:', 'Ô 3:'])
  assert.equal(body.generationConfig.responseMimeType, 'application/json')
  assert.ok(!JSON.stringify(body).includes('apiKey'))
})
test('phân tích phản hồi: chấp nhận mảng, code fence, đối tượng; ép về bảng cho phép và đủ độ dài', () => {
  assert.deepEqual(parseHandwritingResponse('["a","B","?"]', 3, 'letters'), ['A', 'B', '?'])
  assert.deepEqual(parseHandwritingResponse('```json\n["1","7"]\n```', 2, 'digits'), ['1', '7'])
  assert.deepEqual(parseHandwritingResponse('{"chars":["x","9"]}', 2, 'both'), ['X', '9'])
  assert.deepEqual(parseHandwritingResponse('["5","A"]', 2, 'digits'), ['5', '?'])        // chữ không thuộc bảng số
  assert.deepEqual(parseHandwritingResponse('["AB"]', 3, 'letters'), ['A', '?', '?'])    // chỉ lấy ký tự đầu, thiếu thì "?"
  assert.deepEqual(parseHandwritingResponse('không phải json', 2, 'letters'), ['?', '?'])
  assert.deepEqual(parseHandwritingResponse('"ABC"', 3, 'letters'), ['A', 'B', 'C'])
})
test('gọi API: lỗi 429 trả thông báo thân thiện, thành công trả đúng độ dài', async () => {
  const real = globalThis.fetch
  try {
    globalThis.fetch = (async () => ({ ok: false, status: 429, json: async () => ({}) })) as unknown as typeof fetch
    await assert.rejects(requestHandwritingRead({ apiKey: 'k', model: 'm', images: ['x'], pool: 'letters' }), /giới hạn|quota/i)
    let seen: { url: string; key: string } | null = null
    globalThis.fetch = (async (url: string, init: RequestInit) => { seen = { url, key: (init.headers as Record<string, string>)['x-goog-api-key']! }; return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: '["A","B"]' }] } }] }) } }) as unknown as typeof fetch
    assert.deepEqual(await requestHandwritingRead({ apiKey: ' key ', model: 'gemini-x', images: ['a', 'b'], pool: 'letters' }), ['A', 'B'])
    assert.equal(seen!.key, 'key'); assert.match(seen!.url, /models\/gemini-x:generateContent$/)
    assert.deepEqual(await requestHandwritingRead({ apiKey: 'k', model: 'm', images: [], pool: 'letters' }), [])
  } finally { globalThis.fetch = real }
})
test('chấm từng ô: đúng / sai / bỏ trống; tự đánh dấu ghi đè AI; ghi nhầm lẫn', () => {
  const g = gradeHandwriting(['A', 'B', 'C', 'D', 'E'], ['A', 'R', '?', 'D', 'X'], [null, null, null, null, true], [true, true, true, false, true])
  assert.deepEqual(g.verdicts, ['ok', 'bad', 'bad', 'blank', 'ok'])
  assert.equal(g.align.correct, 2); assert.equal(g.align.wrong, 2); assert.equal(g.align.missed, 1); assert.equal(g.align.n, 5)
  assert.equal(g.align.conf.B!.R, 1); assert.equal(g.align.conf.C, undefined)
  assert.deepEqual(g.align.per.A, [1, 1]); assert.deepEqual(g.align.per.B, [1, 0])
  assert.ok(Math.abs(g.align.acc - 0.4) < 1e-12)
})
