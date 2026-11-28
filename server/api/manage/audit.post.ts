// Nhật ký thao tác gần đây. Tiểu đoàn: toàn hệ thống; đại đội: của mình + cán bộ trung đội thuộc quyền; trung đội: của mình.
import { defineEventHandler } from 'h3'
import { requireUser, supabaseAdmin } from '../../utils/supabase'
import { managerScope } from '../../utils/manage'

export default defineEventHandler(async (event) => {
  const { profile: me } = await requireUser(event, ['admin', 'company', 'platoon'])
  const sb = supabaseAdmin(event)
  let q = sb.from('audit_log')
    .select('id, action, target, detail, at, actor:profiles(username, full_name)')
    .order('at', { ascending: false }).limit(300)
  if (me.role === 'platoon') q = q.eq('actor_id', me.id)
  else if (me.role === 'company') {
    const scope = await managerScope(event, me)
    const { data: cadres } = await sb.from('profiles').select('id').eq('role', 'platoon').in('unit_id', [...scope.platoonIds, '00000000-0000-0000-0000-000000000000'])
    q = q.in('actor_id', [me.id, ...((cadres || []) as { id: string }[]).map(c => c.id)])
  }
  const { data } = await q
  return data || []
})
