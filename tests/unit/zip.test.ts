import test from 'node:test'
import assert from 'node:assert/strict'
import { makeZip } from '../../app/utils/files'

test('ZIP: đúng chữ ký, số tệp, tên UTF-8 và nội dung', async () => {
  const blob = makeZip([{ name: 'ban_dien_1.txt', data: 'ABCDE FGHIJ' }, { name: 'đáp_án.txt', data: new Uint8Array([1, 2, 3]) }])
  const b = new Uint8Array(await blob.arrayBuffer()), dv = new DataView(b.buffer)
  assert.equal(dv.getUint32(0, true), 0x04034b50)
  const eocd = b.length - 22; assert.equal(dv.getUint32(eocd, true), 0x06054b50); assert.equal(dv.getUint16(eocd + 10, true), 2)
  assert.ok(new TextDecoder().decode(b).includes('ABCDE FGHIJ'))
  assert.ok(new TextDecoder().decode(b).includes('đáp_án.txt'))
})
