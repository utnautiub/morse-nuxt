import { seed } from './data'

export default async function globalSetup() {
  const t = Date.now()
  const s = await seed()
  console.log(`\n[e2e] Đã tạo dữ liệu test: ${Object.keys(s.users).length} tài khoản, 1 đại đội, ${s.platoonIds.length} trung đội (${Date.now() - t} ms)\n`)
}
