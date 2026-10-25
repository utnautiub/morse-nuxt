import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveLocalMorseReply, isOutsideMorseScope } from '../../app/utils/morse/chat-scope'

test('câu hỏi thường gặp được xử lý tại máy và có minh họa', () => {
  const posture = resolveLocalMorseReply('Tư thế ngồi khi luyện Morse')
  assert.equal(posture?.guide, 'posture')
  assert.match(posture?.content ?? '', /Khuỷu tay/)

  const manip = resolveLocalMorseReply('Cách cầm manip Morse đúng cách')
  assert.equal(manip?.guide, 'manip')
  assert.match(manip?.content ?? '', /Manip hai cần/)

  const timing = resolveLocalMorseReply('Giải thích nhịp chấm gạch Morse')
  assert.equal(timing?.guide, 'timing')
  assert.match(timing?.content ?? '', /3 đơn vị/)
})

test('tra mã một ký tự không cần gọi AI', () => {
  const reply = resolveLocalMorseReply('Morse của chữ A là gì?')
  assert.match(reply?.content ?? '', /A/)
  assert.match(reply?.content ?? '', /\.\-/)
  assert.equal(reply?.guide, undefined)
})

test('câu hỏi ngoài Morse được chặn cục bộ', () => {
  assert.equal(isOutsideMorseScope('Giúp tôi chọn điện thoại Samsung'), true)
  assert.equal(isOutsideMorseScope('Tư thế ngồi khi luyện Morse'), false)
  assert.equal(isOutsideMorseScope('Làm sao phân biệt tín hiệu A và N?'), false)
  assert.equal(isOutsideMorseScope('Nói rõ hơn', 'Tôi đang học mã Morse và hay nhầm A với N.'), false)
  assert.equal(isOutsideMorseScope('Nói rõ hơn', ''), true)
})
