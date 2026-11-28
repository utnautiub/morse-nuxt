// Tiểu đoàn: tạo / đổi tên / xóa đại đội và trung đội. Đại đội: tự lập / đổi tên / xóa trung đội của mình.
// Đặt chỉ tiêu luyện tập (action 'target'): trung đội cho trung đội mình; đại đội cho các trung đội của mình; tiểu đoàn mọi nơi.
import { createError, defineEventHandler, readBody } from 'h3'
import type { Unit } from '../../../app/types/account'
import { audit, requireUser, supabaseAdmin } from '../../utils/supabase'
import { loadUnit, managerScope } from '../../utils/manage'

export default defineEventHandler(async (event) => {
  const { userId, profile: me } = await requireUser(event, ['admin', 'company', 'platoon'])
  const isCompany = me.role === 'company'
  const deny = () => createError({ statusCode: 403, statusMessage: 'Đại đội chỉ quản lý các trung đội của mình.' })
  const body = await readBody<{ action?: string; id?: string; name?: string; kind?: string; parent_id?: string | null; target?: { min?: unknown; acc?: unknown; note?: unknown } | null }>(event)
  if (body?.action === 'target') {
    const unit = await loadUnit(event, body.id)
    if (!unit || unit.kind !== 'platoon') throw createError({ statusCode: 404, statusMessage: 'Không tìm thấy trung đội.' })
    const scope = await managerScope(event, me)
    if (!scope.platoonIds.has(unit.id)) throw createError({ statusCode: 403, statusMessage: 'Chỉ đặt chỉ tiêu cho đơn vị mình quản lý.' })
    const min = Math.round(Number(body.target?.min) || 0)
    const accRaw = Number(body.target?.acc)
    const target = !body.target || min <= 0 ? null : {
      min: Math.min(240, min),
      acc: accRaw >= 0.5 && accRaw <= 1 ? Math.round(accRaw * 100) / 100 : null,
      note: String(body.target.note ?? '').trim().slice(0, 200),
    }
    const { error } = await supabaseAdmin(event).from('units').update({ target }).eq('id', unit.id)
    if (error) throw createError({ statusCode: 400, statusMessage: /target/.test(error.message) ? 'Cơ sở dữ liệu chưa có cột chỉ tiêu — quản trị cần chạy lại supabase/schema.sql.' : error.message })
    await audit(event, userId, 'unit.target', unit.name, target ?? { min: 0 })
    return { ok: true, target }
  }
  if (me.role === 'platoon') throw createError({ statusCode: 403, statusMessage: 'Cán bộ trung đội không sửa cơ cấu đơn vị.' })
  const sb = supabaseAdmin(event)
  const name = String(body?.name || '').trim().slice(0, 80)

  if (body?.action === 'create') {
    const kind = body.kind === 'company' ? 'company' : body.kind === 'platoon' ? 'platoon' : ''
    if (!kind || !name) throw createError({ statusCode: 400, statusMessage: 'Nhập tên và loại đơn vị.' })
    if (isCompany && kind !== 'platoon') throw deny()
    const parent = await loadUnit(event, isCompany ? me.unit_id : body.parent_id)
    if (kind === 'platoon' && parent?.kind !== 'company') throw createError({ statusCode: 400, statusMessage: 'Trung đội phải thuộc một đại đội.' })
    const { data, error } = await sb.from('units').insert({ name, kind, parent_id: kind === 'platoon' ? parent!.id : (parent?.id ?? null) }).select().single<Unit>()
    if (error) throw createError({ statusCode: 400, statusMessage: /unique|duplicate/i.test(error.message) ? 'Tên đơn vị đã tồn tại.' : error.message })
    await audit(event, userId, 'unit.create', data.name, { kind })
    return data
  }
  const unit = await loadUnit(event, body?.id)
  if (!unit) throw createError({ statusCode: 404, statusMessage: 'Không tìm thấy đơn vị.' })
  if (isCompany && (unit.kind !== 'platoon' || unit.parent_id !== me.unit_id)) throw deny()
  if (body?.action === 'rename') {
    if (!name) throw createError({ statusCode: 400, statusMessage: 'Nhập tên mới.' })
    const { error } = await sb.from('units').update({ name }).eq('id', unit.id)
    if (error) throw createError({ statusCode: 400, statusMessage: error.message })
    await audit(event, userId, 'unit.rename', unit.name, { to: name })
    return { ok: true }
  }
  if (body?.action === 'delete') {
    const [{ count: kids }, { count: members }] = await Promise.all([
      sb.from('units').select('id', { count: 'exact', head: true }).eq('parent_id', unit.id),
      sb.from('profiles').select('id', { count: 'exact', head: true }).eq('unit_id', unit.id),
    ])
    if ((kids || 0) > 0 || (members || 0) > 0) throw createError({ statusCode: 400, statusMessage: 'Chỉ xóa được đơn vị trống (không còn trung đội / tài khoản).' })
    await sb.from('units').delete().eq('id', unit.id)
    await audit(event, userId, 'unit.delete', unit.name)
    return { ok: true }
  }
  throw createError({ statusCode: 400, statusMessage: 'Thao tác không hợp lệ.' })
})
