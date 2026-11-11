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

test('câu hỏi chưa nhận diện không bị chặn cứng; chuyển sang AI + RAG', () => {
  assert.equal(isOutsideMorseScope('Giúp tôi chọn điện thoại Samsung'), false)
  assert.equal(isOutsideMorseScope('Tư thế ngồi khi luyện Morse'), false)
  assert.equal(isOutsideMorseScope('Làm sao phân biệt tín hiệu A và N?'), false)
  assert.equal(isOutsideMorseScope('Nói rõ hơn', 'Tôi đang học mã Morse và hay nhầm A với N.'), false)
  assert.equal(isOutsideMorseScope('Nói rõ hơn', ''), false)
  assert.equal(resolveLocalMorseReply('Giúp tôi hiểu trang tiến bộ có ý nghĩa gì'), null)
})


test('lời chào và câu giới thiệu được xử lý tự nhiên tại máy', () => {
  const reply = resolveLocalMorseReply('Xin chào bạn, bạn giới thiệu về bạn đi')
  assert.equal(reply?.outOfScope, undefined)
  assert.equal(reply?.content, 'Chào bạn! Bạn muốn học hoặc luyện phần nào?')
  assert.equal(reply?.showSourceLabel, false)
  assert.equal(isOutsideMorseScope('Xin chào bạn, bạn giới thiệu về bạn đi'), false)
})

test('yêu cầu học Morse bắt đầu bằng hướng dẫn nhập môn không tốn lượt AI', () => {
  const reply = resolveLocalMorseReply('Tôi muốn học Morse')
  assert.match(reply?.content ?? '', /E/)
  assert.match(reply?.content ?? '', /T/)
  assert.equal(reply?.action, undefined)
  assert.equal(isOutsideMorseScope('Tôi muốn học Morse'), false)
})

test('xác nhận ngắn sau lời mời bắt đầu mở bài luyện thay vì bị chặn', () => {
  const context = 'Bạn đã sẵn sàng nghe thử âm thanh của hai chữ cái E và T chưa?'
  const reply = resolveLocalMorseReply('Rồi, bắt đầu đi', context)
  assert.equal(reply?.outOfScope, undefined)
  assert.deepEqual(reply?.action, { type: 'exercise', kind: 'decode', target: 'E', targets: ['E', 'T'] })
  assert.equal(isOutsideMorseScope('Rồi, bắt đầu đi', context), false)
})

test('xác nhận khi bài luyện đang mở không tạo bài trùng', () => {
  const context = 'Bắt đầu nhé! Mình đã mở bài luyện đầu tiên ngay bên dưới. Hãy nhập ký tự tương ứng rồi bấm Kiểm tra.'
  const reply = resolveLocalMorseReply('Rồi', context)
  assert.match(reply?.content ?? '', /Bài luyện đang mở/)
  assert.equal(reply?.action, undefined)
  assert.equal(isOutsideMorseScope('Rồi', context), false)
})

test('luồng nhập môn nối liền từ muốn học đến xác nhận bắt đầu', () => {
  const first = resolveLocalMorseReply('Tôi muốn học Morse')
  const next = resolveLocalMorseReply('Rồi, bắt đầu đi', first?.content ?? '')
  assert.equal(next?.action?.type, 'exercise')
  assert.equal(next?.action?.target, 'E')
  assert.deepEqual(next?.action?.targets, ['E', 'T'])
})


test('yêu cầu tạo bài tập dùng công cụ thật và ưu tiên ký tự yếu', () => {
  const reply = resolveLocalMorseReply('Tạo bài tập phù hợp dựa trên dữ liệu của tôi', '', ['K', 'R', 'S'])
  assert.equal(reply?.action?.type, 'exercise')
  assert.equal(reply?.action?.kind, 'decode')
  assert.equal(reply?.action?.target, 'K')
  assert.deepEqual(reply?.action?.targets, ['K', 'R', 'S'])
  assert.match(reply?.content ?? '', /K, R, S/)
})

test('yêu cầu luyện gõ mã chọn đúng dạng bài', () => {
  const reply = resolveLocalMorseReply('Cho tôi bài tập gõ mã Morse', '')
  assert.equal(reply?.action?.kind, 'encode')
})
