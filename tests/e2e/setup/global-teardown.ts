import fs from 'node:fs'
import { cleanup, STATE_FILE } from './data'

export default async function globalTeardown() {
  if (process.env.E2E_KEEP) { console.log('[e2e] E2E_KEEP=1 → giữ lại dữ liệu test để xem.'); return }
  await cleanup()
  fs.rmSync(STATE_FILE, { force: true })
  console.log('[e2e] Đã xóa sạch dữ liệu test.')
}
