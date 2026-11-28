// Tạo tài khoản hàng loạt (từ file Excel đã đọc ở trình duyệt). Trả kết quả từng dòng kèm mật khẩu đã cấp.
import { createError, defineEventHandler, readBody } from 'h3'
import type { AppRole, Unit } from '../../../../app/types/account'
import { audit, requireUser, supabaseAdmin } from '../../../utils/supabase'
import { assertCanCreate, createAccount, managerScope } from '../../../utils/manage'

interface Row { full_name?: unknown; rank?: unknown; username?: unknown; password?: unknown; platoon?: unknown; role?: unknown }
const MAX_ROWS = 300

export default defineEventHandler(async (event) => {
  const { userId, profile: me } = await requireUser(event, ['admin', 'company', 'platoon'])
  const body = await readBody<{ rows?: Row[]; unit_id?: string }>(event)
  const rows = Array.isArray(body?.rows) ? body!.rows : []
  if (!rows.length) throw createError({ statusCode: 400, statusMessage: 'Danh sách trống.' })
  if (rows.length > MAX_ROWS) throw createError({ statusCode: 400, statusMessage: `Tối đa ${MAX_ROWS} dòng mỗi lần.` })

  const sb = supabaseAdmin(event)
  const { data: units } = await sb.from('units').select('*')
  const all = (units || []) as Unit[]
  const scope = await managerScope(event, me)
  const defaultUnit = me.role === 'platoon' ? all.find(u => u.id === me.unit_id) ?? null : all.find(u => u.id === body?.unit_id) ?? null

  const low = (x: string) => x.trim().toLowerCase().replace(/\s+/g, ' ')
  /**
   * Cột "Đơn vị" (quản trị): "Trung đội 1 · Đại đội 1" (chọn từ danh sách thả xuống trong file mẫu),
   * hoặc chỉ tên trung đội nếu duy nhất / thuộc đại đội đang chọn.
   */
  function platoonFor(raw: string): Unit | null {
    if (me.role === 'platoon' || !raw.trim()) return defaultUnit?.kind === 'platoon' ? defaultUnit : null
    const parts = raw.includes('·') ? raw.split('·') : raw.split(/\s+-\s+/)
    const pName = parts[0] ?? '', cName = parts[1] ?? ''
    const company = me.role === 'company' ? all.find(u => u.id === me.unit_id) : cName
      ? all.find(u => u.kind === 'company' && low(u.name) === low(cName))
      : defaultUnit?.kind === 'company' ? defaultUnit : defaultUnit?.kind === 'platoon' ? all.find(u => u.id === defaultUnit.parent_id) : undefined
    const hits = all.filter(u => u.kind === 'platoon' && low(u.name) === low(pName || raw) && (!company || u.parent_id === company.id))
    return hits.length === 1 ? hits[0]! : null
  }

  const results: { row: number; username: string; full_name: string; unit?: string; ok: boolean; password?: string; error?: string }[] = []
  for (const [i, r] of rows.entries()) {
    const full_name = String(r.full_name ?? '').trim()
    let username = String(r.username ?? '').trim()
    try {
      if (!full_name) throw new Error('Thiếu họ và tên')
      const role: AppRole = (me.role === 'admin' || me.role === 'company') && String(r.role ?? '').trim().toLowerCase().startsWith('cán bộ') ? 'platoon' : 'student'
      const unit = platoonFor(String(r.platoon ?? ''))
      if (!unit) throw new Error(String(r.platoon ?? '') ? `Không tìm thấy trung đội "${r.platoon}"` : 'Chưa chọn trung đội')
      assertCanCreate(me, role, unit, scope)
      const made = await createAccount(event, { username, full_name, role, unit_id: unit.id })
      username = made.username
      results.push({ row: i + 2, username: made.username, full_name, unit: unit.name, ok: true, password: made.password })
    } catch (e) {
      results.push({ row: i + 2, username, full_name, ok: false, error: (e as { statusMessage?: string; message?: string }).statusMessage || (e as Error).message })
    }
  }
  const created = results.filter(r => r.ok).length
  await audit(event, userId, 'user.import', defaultUnit?.name || '', { created, failed: results.length - created })
  return { created, failed: results.length - created, results }
})
