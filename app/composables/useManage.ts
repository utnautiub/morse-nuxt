import type { PresenceRow, Profile, Unit } from '~/types/account'
import type { Session } from '~/types'

/** Trực tuyến nếu báo trạng thái trong vòng 75 giây (máy học viên gửi mỗi 15 giây; tab nền có thể bị trình duyệt làm chậm). */
export const ONLINE_MS = 75_000

/** Trang đầu tiên của cán bộ sau khi đăng nhập: Tổng quan đơn vị. */
export const MANAGER_HOME = '/manage/overview'

/** Các trang được tính là "đang học" (luyện, học, thi, phản xạ…). */
const LEARNING = ['/learn', '/code', '/train', '/reflex', '/send', '/write', '/audio', '/exam', '/plans', '/practice', '/coach', '/chat']
export const isLearningPage = (path: string | undefined | null) => !!path && LEARNING.some(p => path === p || path.startsWith(p + '/'))

export type LiveState = 'active' | 'idle' | 'offline'
export function liveState(p: PresenceRow | undefined, now = Date.now()): LiveState {
  if (!p) return 'offline'
  if (now - new Date(p.updated_at).getTime() > ONLINE_MS) return 'offline'
  return p.idle ? 'idle' : 'active'
}
export function agoLabel(iso: string | undefined | null, now = Date.now()): string {
  if (!iso) return 'chưa từng'
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000))
  if (s < 60) return 'vừa xong'
  if (s < 3600) return `${Math.round(s / 60)} phút trước`
  if (s < 86400) return `${Math.round(s / 3600)} giờ trước`
  return `${Math.round(s / 86400)} ngày trước`
}

/** Dữ liệu trang quản lý: phạm vi đơn vị theo vai trò, danh sách thành viên, trạng thái, lịch sử luyện. */
export function useManage() {
  const auth = useAuth()
  const sb = useSupabase()
  const me = computed(() => auth.profile.value)

  /** Trung đội trong phạm vi xem. */
  const platoons = computed<Unit[]>(() => {
    const p = me.value
    const all = auth.units.value
    if (!p) return []
    if (p.role === 'admin') return all.filter(u => u.kind === 'platoon')
    if (p.role === 'company') return all.filter(u => u.kind === 'platoon' && u.parent_id === p.unit_id)
    if (p.role === 'platoon') return all.filter(u => u.id === p.unit_id)
    return []
  })
  const companies = computed<Unit[]>(() => auth.units.value.filter(u => u.kind === 'company'))
  const canAct = computed(() => me.value?.role === 'admin' || me.value?.role === 'company' || me.value?.role === 'platoon')
  /** Giao bài kiểm tra: việc của đại đội và trung đội (tiểu đoàn chỉ xem kết quả). */
  const canAssign = computed(() => me.value?.role === 'company' || me.value?.role === 'platoon')
  const companyOf = (platoonId: string) => auth.units.value.find(u => u.id === auth.units.value.find(x => x.id === platoonId)?.parent_id)
  const platoonLabel = (id: string | null) => {
    const u = auth.units.value.find(x => x.id === id)
    if (!u) return ''
    const c = companyOf(u.id)
    return me.value?.role === 'admin' && c ? `${u.name} · ${c.name}` : u.name
  }

  async function members(unitIds: string[], roles: Profile['role'][] = ['student']): Promise<Profile[]> {
    if (!sb || !unitIds.length) return []
    const { data } = await sb.from('profiles').select('*').in('unit_id', unitIds).in('role', roles).order('full_name')
    return (data || []) as Profile[]
  }
  async function presence(userIds: string[]): Promise<Record<string, PresenceRow>> {
    if (!sb || !userIds.length) return {}
    const { data } = await sb.from('presence').select('*').in('user_id', userIds)
    return Object.fromEntries(((data || []) as PresenceRow[]).map(r => [r.user_id, r]))
  }
  /** Session luyện/thi của các học viên trong `days` ngày gần nhất, nhóm theo người. */
  async function sessions(userIds: string[], days = 45): Promise<Record<string, Session[]>> {
    const out: Record<string, Session[]> = Object.fromEntries(userIds.map(id => [id, []]))
    if (!sb || !userIds.length) return out
    const since = Date.now() - days * 864e5
    const PAGE = 1000
    for (let from = 0; from < 20000; from += PAGE) {
      const { data, error } = await sb.from('user_records').select('user_id, id, data')
        .in('user_id', userIds).eq('type', 'session').eq('deleted', false).gte('updated_at', since)
        .order('updated_at', { ascending: false }).range(from, from + PAGE - 1)
      if (error || !data?.length) break
      for (const r of data as { user_id: string; id: string; data: Session }[]) if (r.data && r.data.ts >= since) out[r.user_id]?.push({ ...r.data, id: r.id })
      if (data.length < PAGE) break
    }
    for (const list of Object.values(out)) list.sort((a, b) => b.ts - a.ts)
    return out
  }

  return { me, platoons, companies, canAct, canAssign, platoonLabel, members, presence, sessions }
}
