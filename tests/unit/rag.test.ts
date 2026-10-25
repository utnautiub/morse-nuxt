import test from 'node:test'
import assert from 'node:assert/strict'
import { chunkKnowledgeText, formatKnowledgeContext, retrieveKnowledge } from '../../server/utils/rag'

test('RAG retrieval lõi tìm đúng nguồn cho câu hỏi về tư thế/manip', async () => {
  const results = await retrieveKnowledge('Tôi nên cầm manip và đặt cổ tay như thế nào?', {})
  assert.ok(results.length > 0)
  assert.ok(results.some(item => /manip/i.test(item.title) || /manip/i.test(item.content)))
  assert.match(formatKnowledgeContext(results), /Nguồn 1|Nguồn 2/)
})

test('RAG retrieval tìm được chức năng ứng dụng', async () => {
  const results = await retrieveKnowledge('Morse Personal có những trang luyện tập và tính năng offline nào?', {})
  assert.ok(results.some(item => /chức năng/i.test(item.title) || /offline/i.test(item.content)))
})

test('chunking giữ nội dung và tạo overlap', () => {
  const text = `${'A'.repeat(950)}\n\n${'B'.repeat(950)}\n\n${'C'.repeat(950)}`
  const chunks = chunkKnowledgeText(text, 800, 120)
  assert.ok(chunks.length >= 3)
  assert.ok(chunks.every(chunk => chunk.length > 0 && chunk.length <= 900))
  assert.ok(chunks.join('').includes('A'))
  assert.ok(chunks.join('').includes('C'))
})
