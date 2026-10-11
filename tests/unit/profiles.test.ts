import test from 'node:test'
import assert from 'node:assert/strict'
import { PROFILES, resolveEnv } from '../../app/utils/audio/profiles'

test('mọi hồ sơ nhiễu đều cho tham số hợp lệ', () => {
  for (const p of PROFILES) assert.equal(typeof resolveEnv({ profile: p.id, noise: 'white', noiseVol: 0.3, randomize: true }).noise, 'number', p.id)
})
test('ngẫu nhiên hóa: khác nhau khi bật, cố định khi tắt', () => {
  const f = (r: boolean) => resolveEnv({ profile: 'fading', noiseVol: 0.3, randomize: r }).fade
  assert.notEqual(f(true), f(true)); assert.equal(f(false), f(false))
})
test('hồ sơ sạch không có nhiễu; custom theo tùy chọn', () => {
  assert.equal(resolveEnv({ profile: 'clean' }).noise, 0)
  const c = resolveEnv({ profile: 'custom', noise: 'real', noiseVol: 0.4 })
  assert.equal(c.type, 'real'); assert.equal(c.noise, 0.4)
  assert.equal(resolveEnv({ profile: 'custom', noise: 'none' }).noise, 0)
})
test('hồ sơ "ngẫu nhiên hoàn cảnh" chọn một hồ sơ cụ thể mỗi lần', () => {
  const ids = new Set(Array.from({ length: 60 }, () => resolveEnv({ profile: 'mixed' }).id))
  assert.ok(ids.size > 2); assert.ok(!ids.has('mixed') && !ids.has('clean'))
})
