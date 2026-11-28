// Nhật ký thao tác gần đây. Tiểu đoàn: toàn hệ thống; đại đội: của mình + cán bộ trung đội thuộc quyền; trung đội: của mình.
import { defineEventHandler } from 'h3'
import { requireUser, supabaseAdmin } from '../../utils/supabase'

export default defineEventHandler(async (event) => {
  const { profile: me } = await requireUser(event, ['admin', 'company', 'platoon'])
  const sb = supabaseAdmin(event)
  let q = sb.from('audit_log')
    .select('id, action, target, detail, at, actor:profiles(username, full_name)')
    .order('at', { ascending: false }).limit(300)
  if (me.role === 'platoon') q = q.eq('actor_id', me.id)
  else if (me.role === 'company') {
    // Cán bộ trung đội thuộc đại đội: một truy vấn (lọc theo đơn vị cha ngay trong câu hỏi) thay vì 2 lượt
    const { data: cadres } = await sb.from('profiles').select('id, unit:units!inner(parent_id)').eq('role', 'platoon').eq('unit.parent_id', me.unit_id ?? '')
    q = q.in('actor_id', [me.id, ...((cadres || []) as { id: string }[]).map(c => c.id)])
  }
  const { data } = await q
  return data || []
})
