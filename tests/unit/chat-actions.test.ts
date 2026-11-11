import test from 'node:test'
import assert from 'node:assert/strict'
import { suggestChatActions } from '../../app/utils/chat-actions'

test('creates focused practice actions from an AI answer and actual weak characters', () => {
  const actions = suggestChatActions(
    'Tôi kém các ký tự nào? Hãy tạo bảng điện để tôi ôn các ký tự đó.',
    'Bạn có thể ôn **K**, **M**, **W** và **Q** trên trang Bài tập.',
    ['M', 'K', 'W'],
  )

  assert.deepEqual(actions, [
    { label: 'Mở bản điện ôn M · K · W', to: '/train/koch?chars=MKW' },
    { label: 'Mở Bài tập · M · K · W', to: '/reflex?chars=MKW' },
  ])
})

test('only emits supported internal destinations and valid Morse characters', () => {
  const actions = suggestChatActions(
    'Mở trang Bài tập',
    'Mở trang Bài tập để luyện **K**, **M**. https://attacker.example',
  )

  assert.deepEqual(actions, [{ label: 'Mở Bài tập · K · M', to: '/reflex?chars=KM' }])
  assert.ok(actions.every(action => action.to.startsWith('/')))
})

test('does not show actions when the AI answer does not recommend an app operation', () => {
  assert.deepEqual(suggestChatActions('Vì sao K dễ nhầm?', 'K có mã — · —.'), [])
})