import test from 'node:test'
import assert from 'node:assert/strict'
import { ragManifestKey, ragObjectPrefix, safeRagDocumentId, safeRagFileName } from '../../server/utils/rag-admin'

test('mã tài liệu RAG được chuẩn hóa an toàn và ổn định', () => {
  assert.equal(safeRagDocumentId('Tư thế cầm manip — Chương 02'), 'tu-the-cam-manip-chuong-02')
  assert.equal(safeRagDocumentId('../admin/../x'), 'admin-x')
  assert.equal(safeRagDocumentId('!!!'), '')
})

test('tên file tải lên không giữ đường dẫn từ người dùng', () => {
  assert.equal(safeRagFileName('../../giáo trình.pdf'), 'gi-o-tr-nh.pdf')
  assert.ok(!safeRagFileName('..\\..\\private\\a.txt').includes('..'))
})

test('object key và manifest nằm trong prefix quản lý cố định', () => {
  assert.equal(ragObjectPrefix('morse-lesson'), 'morse-rag/originals/morse-lesson/')
  assert.equal(ragManifestKey('morse-lesson'), 'morse-rag/manifests/morse-lesson.json')
})
