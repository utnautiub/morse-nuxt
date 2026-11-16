import test from 'node:test'
import assert from 'node:assert/strict'
import { addStroke, bezierAt, dedupe, emptyInk, inkBounds, isBlank, penWidth, redoStroke, strokeSegments, strokesToSvg, undoStroke, DEFAULT_PEN, type Stroke } from '../../app/utils/ink/stroke'

const line = (n = 20, dt = 8, step = 3): Stroke => ({ pts: Array.from({ length: n }, (_, i) => ({ x: i * step, y: 10 + Math.sin(i / 3) * 4, t: i * dt })) })

test('bề dày: chậm dày hơn nhanh, nằm trong [min, max]; áp lực thật được tính', () => {
  const slow = penWidth(0, undefined), fast = penWidth(10, undefined)
  assert.equal(slow, DEFAULT_PEN.maxWidth); assert.equal(fast, DEFAULT_PEN.minWidth)
  assert.ok(penWidth(1, undefined) < slow && penWidth(1, undefined) > fast)
  const hard = penWidth(1, 1), soft = penWidth(1, 0.1)
  assert.ok(hard > soft)
  for (const w of [slow, fast, hard, soft]) assert.ok(w >= DEFAULT_PEN.minWidth - 1e-9 && w <= DEFAULT_PEN.maxWidth + 1e-9)
})
test('chuột (áp lực 0 hoặc 0,5) chỉ dùng vận tốc', () => {
  assert.equal(penWidth(1, 0), penWidth(1, undefined)); assert.equal(penWidth(1, 0.5), penWidth(1, undefined))
})
test('bỏ điểm trùng nhưng giữ điểm cuối', () => {
  const d = dedupe([{ x: 0, y: 0, t: 0 }, { x: 0.1, y: 0, t: 1 }, { x: 5, y: 0, t: 2 }, { x: 5.1, y: 0, t: 3 }])
  assert.equal(d.length, 3); assert.equal(d.at(-1)!.t, 3)
})
test('đường Bezier liên tục, đi qua điểm đầu và điểm cuối của nét', () => {
  const st = line(), segs = strokeSegments(st)
  assert.ok(segs.length >= st.pts.length - 2)
  assert.equal(segs[0]!.x0, st.pts[0]!.x); assert.equal(segs.at(-1)!.x1, st.pts.at(-1)!.x)
  for (let i = 1; i < segs.length; i++) { assert.ok(Math.abs(segs[i]!.x0 - segs[i - 1]!.x1) < 1e-9); assert.ok(Math.abs(segs[i]!.y0 - segs[i - 1]!.y1) < 1e-9) }
  const mid = bezierAt(segs[3]!, 0.5); assert.ok(Number.isFinite(mid.x) && Number.isFinite(mid.y))
})
test('nét một điểm (chạm) và hai điểm vẫn vẽ được', () => {
  assert.equal(strokeSegments({ pts: [{ x: 5, y: 5, t: 0 }] }).length, 1)
  assert.equal(strokeSegments({ pts: [{ x: 5, y: 5, t: 0 }, { x: 15, y: 9, t: 10 }] }).length, 1)
  assert.equal(strokeSegments({ pts: [] }).length, 0)
})
test('làm mượt bề dày: không nhảy vọt giữa hai đoạn liền kề', () => {
  const st: Stroke = { pts: [...line(8, 8, 1).pts, ...line(8, 8, 40).pts.map(p => ({ ...p, x: p.x + 8, t: p.t + 70 }))] }
  const segs = strokeSegments(st)
  for (let i = 1; i < segs.length; i++) assert.ok(Math.abs(segs[i]!.w0 - segs[i - 1]!.w1) < 1e-9)
  const maxJump = Math.max(...segs.map(s => Math.abs(s.w1 - s.w0)))
  assert.ok(maxJump < DEFAULT_PEN.maxWidth - DEFAULT_PEN.minWidth)
})
test('xuất SVG hợp lệ, có đúng số path và kích thước', () => {
  const svg = strokesToSvg([line(), line(5)], 120, 80)
  assert.match(svg, /^<svg [^>]*viewBox="0 0 120 80"/); assert.ok(svg.endsWith('</svg>'))
  assert.equal((svg.match(/<path /g) || []).length, strokeSegments(line()).length + strokeSegments(line(5)).length)
  assert.equal((strokesToSvg([], 10, 10).match(/<path/g) || []).length, 0)
})
test('khung bao và nhận biết ô trống', () => {
  assert.equal(inkBounds([]), null); assert.ok(isBlank([]))
  assert.ok(isBlank([{ pts: [{ x: 1, y: 1, t: 0 }, { x: 2, y: 2, t: 5 }] }]))
  assert.ok(!isBlank([line()]))
  const b = inkBounds([{ pts: [{ x: 3, y: 4, t: 0 }, { x: 13, y: 24, t: 5 }] }])!
  assert.deepEqual(b, { x: 3, y: 4, w: 10, h: 20 })
})
test('hoàn tác / làm lại; nét mới xóa lịch sử làm lại', () => {
  let s = emptyInk(); const a = line(5), b = line(6)
  s = addStroke(addStroke(s, a), b); assert.equal(s.strokes.length, 2)
  s = undoStroke(s); assert.deepEqual(s.strokes, [a]); assert.equal(s.redo.length, 1)
  s = redoStroke(s); assert.deepEqual(s.strokes, [a, b])
  s = undoStroke(s); s = addStroke(s, line(7)); assert.equal(s.redo.length, 0)
  assert.deepEqual(undoStroke(emptyInk()), emptyInk()); assert.deepEqual(redoStroke(emptyInk()), emptyInk())
})
