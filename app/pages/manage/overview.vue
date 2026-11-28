<script setup lang="ts">
import { AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, Award, ClipboardCheck, Flame, Minus, RefreshCw, TrendingUp } from '@lucide/vue'
import type { Exam, Profile } from '~/types/account'
import { ROLE_LABEL } from '~/types/account'
import type { Session } from '~/types'
import { GRADE_THRESHOLDS } from '~/config/grading'
import { charTable, dailySeries } from '~/utils/stats'
import { evalDay, hasTarget, startOfDay } from '~/utils/target'

/**
 * Tổng quan đơn vị (trung đội / đại đội / tiểu đoàn): xu hướng luyện tập, ai cần chú ý, kết quả kiểm tra.
 * Khác trang "Theo dõi" (ai đang học ngay lúc này): trang này trả lời "đơn vị đang tiến bộ hay đi xuống".
 */
useHead({ title: 'Tổng quan đơn vị' })
const auth = useAuth()
const m = useManage()
const route = useRoute()
const router = useRouter()
const DAY = 864e5

/*
 * Mỗi cấp nhìn ĐÚNG cấp ngay dưới mình:
 *   tiểu đoàn → các ĐẠI ĐỘI · đại đội → các TRUNG ĐỘI · trung đội → các HỌC VIÊN
 * Phạm vi: '' = đơn vị của mình; 'c:<id>' = một đại đội (tiểu đoàn mở xem); '<id>' = một trung đội (đại đội mở xem).
 */
const role = computed(() => auth.profile.value?.role)
const scope = ref(typeof route.query.unit === 'string' ? route.query.unit : '')
const scopeOptions = computed(() => {
  if (role.value === 'platoon') return []
  if (role.value === 'admin') return [{ value: '', label: 'Toàn tiểu đoàn' }, ...m.companies.value.map(c => ({ value: `c:${c.id}`, label: c.name }))]
  return [{ value: '', label: 'Cả đại đội' }, ...m.platoons.value.map(u => ({ value: u.id, label: u.name }))]
})
type Level = 'battalion' | 'company' | 'platoon'
const level = computed<Level>(() => role.value === 'platoon' || (scope.value && !scope.value.startsWith('c:')) ? 'platoon'
  : role.value === 'admin' && !scope.value ? 'battalion' : 'company')
/** Đại đội đang xem (cấp đại đội). */
const companyId = computed(() => scope.value.startsWith('c:') ? scope.value.slice(2) : role.value === 'company' ? auth.profile.value?.unit_id ?? '' : '')
/** Các đơn vị cấp dưới trực tiếp để so sánh: đại đội (tiểu đoàn) hoặc trung đội (đại đội). */
interface Group { key: string; name: string; platoonIds: string[]; unitId: string }
const groups = computed<Group[]>(() => level.value === 'battalion'
  ? m.companies.value.map(c => ({ key: `c:${c.id}`, name: c.name, unitId: c.id, platoonIds: m.platoons.value.filter(u => u.parent_id === c.id).map(u => u.id) }))
  : level.value === 'company'
    ? m.platoons.value.filter(u => u.parent_id === companyId.value).map(u => ({ key: u.id, name: u.name, unitId: u.id, platoonIds: [u.id] }))
    : [])
const childLabel = computed(() => level.value === 'battalion' ? 'đại đội' : level.value === 'company' ? 'trung đội' : 'học viên')
watch(scope, (v) => { void router.replace({ query: { ...route.query, unit: v || undefined } }) })
const unitIds = computed(() => {
  const s = scope.value
  if (s.startsWith('c:')) return m.platoons.value.filter(u => u.parent_id === s.slice(2)).map(u => u.id)
  if (s) return m.platoons.value.some(u => u.id === s) ? [s] : []
  return m.platoons.value.map(u => u.id)
})
const multi = computed(() => level.value !== 'platoon')

// ---- dữ liệu: học viên + 28 ngày luyện + trạng thái + bài kiểm tra 30 ngày
interface ExamRow extends Exam { assignments: { user_id: string; status: string; score: number | null; grade: string | null; submitted_at: string | null }[] }
const { data, pending, loading, refresh } = useCached(
  () => auth.units.value.length ? `overview:${scope.value}:${unitIds.value.join(',')}` : '',
  async () => {
    const sb = useSupabase()
    // Cán bộ cấp dưới trực tiếp: tiểu đoàn xem cán bộ đại đội; đại đội xem cán bộ trung đội
    const cadreUnits = groups.value.map(g => g.unitId)
    const [studentsAll, cadres] = await Promise.all([
      m.members(unitIds.value),
      cadreUnits.length ? m.members(cadreUnits, [level.value === 'battalion' ? 'company' : 'platoon']) : Promise.resolve([] as Profile[]),
    ])
    const students = studentsAll.filter(s => !s.disabled)
    const ids = students.map(s => s.id)
    const since = new Date(Date.now() - 30 * DAY).toISOString()
    const [hist, pres, examsRes] = await Promise.all([
      m.sessions(ids, 28),
      m.presence(ids),
      sb && unitIds.value.length ? sb.from('exams').select('*, assignments:exam_assignments(user_id, status, score, grade, submitted_at)').in('unit_id', unitIds.value).gte('created_at', since).order('created_at', { ascending: false }) : Promise.resolve({ data: [] }),
    ])
    return { students, cadres: cadres.filter(c => !c.disabled), hist, pres, exams: ((examsRes as { data: unknown }).data || []) as ExamRow[] }
  },
)
const students = computed<Profile[]>(() => data.value?.students ?? [])
const hist = computed<Record<string, Session[]>>(() => data.value?.hist ?? {})
const exams = computed<ExamRow[]>(() => data.value?.exams ?? [])
const now = Date.now()
const today0 = startOfDay(now)

// ---- số liệu theo tuần
function weekStats(fromDaysAgo: number) {
  const a = today0 - (fromDaysAgo - 1) * DAY, b = a + 7 * DAY
  let min = 0, n = 0, ok = 0, practiced = 0
  for (const s of students.value) {
    const list = (hist.value[s.id] || []).filter(x => x.ts >= a && x.ts < b)
    if (list.length) practiced++
    for (const x of list) { min += (x.sec || 0) / 60; n += x.n || 0; ok += x.correct || 0 }
  }
  const total = students.value.length || 1
  return { minPerDay: min / total / 7, acc: n ? ok / n : null, practiced, rate: practiced / total }
}
const thisWeek = computed(() => weekStats(7))
const lastWeek = computed(() => weekStats(14))
const online = computed(() => students.value.filter(s => liveState(data.value?.pres[s.id], now) !== 'offline').length)
const practicedToday = computed(() => students.value.filter(s => (hist.value[s.id] || []).some(x => x.ts >= today0)).length)
const targetOf = (unitId: string | null) => { const t = auth.units.value.find(u => u.id === unitId)?.target; return hasTarget(t) ? t : null }
const withTarget = computed(() => students.value.filter(s => targetOf(s.unit_id)))
const metToday = computed(() => withTarget.value.filter(s => evalDay(hist.value[s.id] || [], today0, targetOf(s.unit_id)!).met).length)

const submitted = computed(() => exams.value.flatMap(e => e.assignments.filter(a => a.status === 'submitted')))
const examAvg = computed(() => submitted.value.length ? submitted.value.reduce((t, a) => t + Number(a.score || 0), 0) / submitted.value.length : null)

interface Tile { label: string; value: string; unit?: string; sub: string; delta?: number | null; deltaLabel?: string; good?: boolean }
const pctN = (x: number | null | undefined) => x == null ? '—' : String(Math.round(x * 100))
const tiles = computed<Tile[]>(() => {
  const tw = thisWeek.value, lw = lastWeek.value
  const out: Tile[] = [
    { label: 'Học viên', value: String(students.value.length), sub: `${online.value} đang mở ứng dụng · ${practicedToday.value} đã luyện hôm nay` },
    { label: 'Có luyện trong tuần', value: pctN(tw.rate), unit: '%', sub: `${tw.practiced}/${students.value.length} người, 7 ngày qua`, delta: Math.round((tw.rate - lw.rate) * 100), deltaLabel: 'điểm % so với tuần trước' },
    { label: 'Phút luyện TB / người / ngày', value: tw.minPerDay.toFixed(1), sub: 'trung bình 7 ngày', delta: Math.round((tw.minPerDay - lw.minPerDay) * 10) / 10, deltaLabel: 'phút so với tuần trước' },
    { label: 'Độ chính xác', value: pctN(tw.acc), unit: tw.acc == null ? '' : '%', sub: 'mọi buổi luyện 7 ngày', delta: tw.acc != null && lw.acc != null ? Math.round((tw.acc - lw.acc) * 100) : null, deltaLabel: 'điểm % so với tuần trước' },
  ]
  if (withTarget.value.length) out.push({ label: 'Đạt chỉ tiêu hôm nay', value: String(metToday.value), unit: `/${withTarget.value.length}`, sub: 'theo chỉ tiêu cán bộ đặt' })
  out.push({ label: 'Điểm kiểm tra TB', value: examAvg.value == null ? '—' : examAvg.value.toFixed(1), unit: examAvg.value == null ? '' : '/10', sub: `${submitted.value.length} bài đã chấm · 30 ngày` })
  return out
})

// ---- biểu đồ 14 ngày (cả đơn vị)
const allSessions = computed(() => Object.values(hist.value).flat())
const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const series14 = computed(() => dailySeries(allSessions.value, 14))
const activeByDay = computed(() => series14.value.map(d => { const a = startOfDay(d.d.getTime()); return students.value.filter(s => (hist.value[s.id] || []).some(x => x.ts >= a && x.ts < a + DAY)).length }))
const minutesChart = computed(() => series14.value.map((d, i) => ({
  label: i === series14.value.length - 1 ? 'Nay' : DOW[d.d.getDay()]!, full: d.d.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' }),
  value: Math.round(students.value.length ? d.min / students.value.length : 0), sub: `${activeByDay.value[i]}/${students.value.length} người luyện`,
})))
const avgTargetMin = computed(() => { const ts = withTarget.value.map(s => targetOf(s.unit_id)!.min); return ts.length ? Math.round(ts.reduce((a, b) => a + b, 0) / ts.length) : undefined })

// ---- cần chú ý
interface Flag { p: Profile; reasons: { text: string; level: 'critical' | 'warning' }[]; score: number }
const lastExamOf = (uid: string) => submitted.value.filter(a => a.user_id === uid).sort((a, b) => (b.submitted_at || '').localeCompare(a.submitted_at || ''))[0]
const attention = computed<Flag[]>(() => students.value.map((p) => {
  const list = hist.value[p.id] || []
  const reasons: Flag['reasons'] = []
  const last = list[0]?.ts
  const idleDays = last ? Math.floor((today0 - startOfDay(last)) / DAY) : null
  if (idleDays == null) reasons.push({ text: 'Chưa luyện buổi nào (28 ngày)', level: 'critical' })
  else if (idleDays >= 3) reasons.push({ text: `${idleDays} ngày chưa luyện`, level: idleDays >= 7 ? 'critical' : 'warning' })
  const wk = list.filter(x => x.ts >= today0 - 6 * DAY)
  const n = wk.reduce((t, x) => t + (x.n || 0), 0), ok = wk.reduce((t, x) => t + (x.correct || 0), 0)
  if (n >= 30 && ok / n < 0.75) reasons.push({ text: `Chính xác thấp ${Math.round((ok / n) * 100)}%`, level: ok / n < 0.6 ? 'critical' : 'warning' })
  const ex = lastExamOf(p.id)
  if (ex?.grade === 'khong-dat') reasons.push({ text: `Kiểm tra gần nhất không đạt (${Number(ex.score).toFixed(1)})`, level: 'critical' })
  const t = targetOf(p.unit_id)
  if (t && idleDays != null && idleDays < 3) {
    const miss = [1, 2, 3].every(k => !evalDay(list, today0 - k * DAY, t).met)
    if (miss) reasons.push({ text: 'Chưa đạt chỉ tiêu 3 ngày liền', level: 'warning' })
  }
  return { p, reasons, score: reasons.reduce((s, r) => s + (r.level === 'critical' ? 3 : 1), 0) }
}).filter(f => f.reasons.length).sort((a, b) => b.score - a.score || a.p.full_name.localeCompare(b.p.full_name, 'vi')))
const showAllAttention = ref(false)

// ---- nổi bật: tiến bộ nhanh nhất (chính xác tuần này so với tuần trước) và chăm nhất (phút 7 ngày)
const accIn = (list: Session[], a: number, b: number) => { const xs = list.filter(x => x.ts >= a && x.ts < b); const n = xs.reduce((t, x) => t + (x.n || 0), 0); return n >= 30 ? xs.reduce((t, x) => t + (x.correct || 0), 0) / n : null }
const improvers = computed(() => students.value.map((p) => {
  const list = hist.value[p.id] || []
  const a = accIn(list, today0 - 6 * DAY, today0 + DAY), b = accIn(list, today0 - 13 * DAY, today0 - 6 * DAY)
  return { p, gain: a != null && b != null ? a - b : null, acc: a }
}).filter(x => x.gain != null && x.gain > 0.005).sort((a, b) => b.gain! - a.gain!).slice(0, 5))
const hardest = computed(() => students.value.map(p => ({ p, min: Math.round((hist.value[p.id] || []).filter(x => x.ts >= today0 - 6 * DAY).reduce((t, x) => t + (x.sec || 0), 0) / 60) }))
  .filter(x => x.min > 0).sort((a, b) => b.min - a.min).slice(0, 5))

// ---- ký tự yếu cả đơn vị (28 ngày)
const weakChars = computed(() => Object.entries(charTable(allSessions.value)).filter(([, e]) => e.raw >= 10).map(([c, e]) => ({ c, acc: e.acc, n: e.raw })).sort((a, b) => a.acc - b.acc).slice(0, 10))

// ---- kiểm tra: phân bố xếp loại + bài gần đây
const GRADE_TONE: Record<string, string> = { gioi: 'bg-emerald-500', kha: 'bg-sky-500', dat: 'bg-amber-400', 'khong-dat': 'bg-red-500' }
const dist = computed(() => GRADE_THRESHOLDS.map(g => ({ ...g, count: submitted.value.filter(a => a.grade === g.id).length })))
const recentExams = computed(() => exams.value.slice(0, 5).map((e) => {
  const done = e.assignments.filter(a => a.status === 'submitted')
  return { e, done: done.length, total: e.assignments.length, avg: done.length ? done.reduce((t, a) => t + Number(a.score || 0), 0) / done.length : null }
}))

// ---- so sánh các đơn vị cấp dưới + đơn vị cần chú ý (tiểu đoàn: đại đội; đại đội: trung đội)
function statsOf(ss: Profile[], fromDaysAgo: number) {
  const a = today0 - (fromDaysAgo - 1) * DAY, b = a + 7 * DAY
  let min = 0, n = 0, ok = 0, practiced = 0
  for (const s of ss) {
    const list = (hist.value[s.id] || []).filter(x => x.ts >= a && x.ts < b)
    if (list.length) practiced++
    for (const x of list) { min += (x.sec || 0) / 60; n += x.n || 0; ok += x.correct || 0 }
  }
  return { minPerDay: ss.length ? min / ss.length / 7 : 0, acc: n ? ok / n : null, rate: ss.length ? practiced / ss.length : 0 }
}
interface GroupRow { g: Group; total: number; cadres: number; minPerDay: number; prevMin: number; acc: number | null; rate: number; failRate: number | null; reasons: { text: string; level: 'critical' | 'warning' }[] }
const groupRows = computed<GroupRow[]>(() => groups.value.map((g) => {
  const ss = students.value.filter(s => g.platoonIds.includes(s.unit_id ?? ''))
  const cw = statsOf(ss, 7), lw = statsOf(ss, 14)
  const subs = submitted.value.filter(a => ss.some(s => s.id === a.user_id))
  const failRate = subs.length ? subs.filter(a => a.grade === 'khong-dat').length / subs.length : null
  const cadres = (data.value?.cadres ?? []).filter(c => c.unit_id === g.unitId).length
  const reasons: GroupRow['reasons'] = []
  if (!cadres) reasons.push({ text: level.value === 'battalion' ? 'Chưa có tài khoản cán bộ đại đội' : 'Chưa có cán bộ trung đội', level: 'critical' })
  if (level.value === 'battalion' && !g.platoonIds.length) reasons.push({ text: 'Chưa lập trung đội', level: 'warning' })
  if (g.platoonIds.length && !ss.length) reasons.push({ text: 'Chưa có học viên', level: 'warning' })
  if (ss.length) {
    if (cw.rate < 0.5) reasons.push({ text: `Chỉ ${Math.round(cw.rate * 100)}% học viên có luyện trong tuần`, level: cw.rate < 0.25 ? 'critical' : 'warning' })
    if (lw.minPerDay > 1 && cw.minPerDay < lw.minPerDay * 0.7) reasons.push({ text: `Thời gian luyện giảm ${Math.round((1 - cw.minPerDay / lw.minPerDay) * 100)}% so với tuần trước`, level: 'warning' })
    if (cw.acc != null && cw.acc < 0.8) reasons.push({ text: `Độ chính xác TB ${Math.round(cw.acc * 100)}%`, level: cw.acc < 0.7 ? 'critical' : 'warning' })
    if (failRate != null && failRate > 0.3) reasons.push({ text: `${Math.round(failRate * 100)}% bài kiểm tra không đạt`, level: 'critical' })
    if (level.value === 'company' && !targetOf(g.unitId)) reasons.push({ text: 'Chưa đặt chỉ tiêu luyện tập', level: 'warning' })
  }
  return { g, total: ss.length, cadres, minPerDay: cw.minPerDay, prevMin: lw.minPerDay, acc: cw.acc, rate: cw.rate, failRate, reasons }
}))
const comparison = computed(() => [...groupRows.value].sort((a, b) => b.minPerDay - a.minPerDay))
const platoonMax = computed(() => Math.max(1, ...groupRows.value.map(r => r.minPerDay)))
const unitAttention = computed(() => groupRows.value.filter(r => r.reasons.length)
  .sort((a, b) => b.reasons.filter(x => x.level === 'critical').length - a.reasons.filter(x => x.level === 'critical').length || b.reasons.length - a.reasons.length))
const pct = (x: number | null) => x == null ? '—' : `${Math.round(x * 100)}%`
</script>

<template>
  <ManageShell title="Tổng quan đơn vị" :desc="`${scopeOptions.find(o => o.value === scope)?.label || (m.platoons.value[0] ? m.platoonLabel(m.platoons.value[0].id) : '')} · ${role ? ROLE_LABEL[role] : ''} ${auth.profile.value?.full_name || ''}`">
    <template #actions>
      <Select v-if="scopeOptions.length > 1" v-model="scope" :options="scopeOptions" class="w-56" aria-label="Phạm vi" />
      <Button variant="outline" size="sm" :disabled="loading" @click="refresh"><RefreshCw :class="loading ? 'animate-spin' : ''" />Làm mới</Button>
    </template>

    <div v-if="multi && auth.units.value.length && !groups.length" class="flex flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center">
      <p class="m-0 text-sm text-muted-foreground">{{ level === 'battalion' ? 'Tiểu đoàn chưa có đại đội nào.' : 'Đại đội chưa lập trung đội nào.' }}</p>
      <NuxtLink to="/manage/accounts" class="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground no-underline">{{ level === 'battalion' ? 'Lập đại đội' : 'Lập trung đội' }}<ArrowRight class="size-4" /></NuxtLink>
    </div>
    <template v-else>
      <!-- Chỉ số chính -->
      <div class="grid grid-cols-2 gap-3 max-sm:[&>*:last-child:nth-child(odd)]:col-span-2 sm:[grid-template-columns:repeat(auto-fit,minmax(170px,1fr))]" data-testid="overview-tiles">
        <div v-for="t in tiles" :key="t.label" class="flex flex-col rounded-xl border bg-card p-4">
          <div class="text-xs text-muted-foreground">{{ t.label }}</div>
          <div v-if="pending" class="mt-2 h-8 w-16 animate-pulse rounded bg-muted" />
          <div v-else class="mt-1 font-mono text-2xl font-semibold leading-tight">{{ t.value }}<span v-if="t.unit" class="text-sm font-normal text-muted-foreground">{{ t.unit }}</span></div>
          <div v-if="!pending && t.delta != null" class="mt-1 inline-flex items-center gap-1 text-xs font-medium" :class="t.delta > 0 ? 'text-emerald-700 dark:text-emerald-400' : t.delta < 0 ? 'text-red-700 dark:text-red-400' : 'text-muted-foreground'" :title="t.deltaLabel">
            <component :is="t.delta > 0 ? ArrowUpRight : t.delta < 0 ? ArrowDownRight : Minus" class="size-3.5" />{{ t.delta > 0 ? '+' : '' }}{{ t.delta }} <span class="font-normal text-muted-foreground">so với tuần trước</span>
          </div>
          <div class="mt-auto pt-1 text-[11px] leading-4 text-muted-foreground">{{ t.sub }}</div>
        </div>
      </div>

      <!-- Xu hướng 14 ngày -->
      <div class="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader class="pb-2"><CardTitle class="text-base">Phút luyện trung bình mỗi người</CardTitle><CardDescription>14 ngày gần nhất · rê chuột lên cột để xem số người luyện</CardDescription></CardHeader>
          <CardContent>
            <div v-if="pending" class="h-[170px] animate-pulse rounded-lg bg-muted" />
            <ManageColumns v-else :data="minutesChart" unit=" phút" :target="avgTargetMin" title="Phút luyện trung bình mỗi người theo ngày" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader class="pb-2"><CardTitle class="text-base">Độ chính xác của đơn vị</CardTitle><CardDescription>14 ngày gần nhất · vạch vàng: mốc 90%</CardDescription></CardHeader>
          <CardContent>
            <div v-if="pending" class="h-[170px] animate-pulse rounded-lg bg-muted" />
            <MorseTrendChart v-else :data="series14" field="acc" title="Độ chính xác của đơn vị theo ngày" unit="%" :scale="100" :max="100" :target="90" />
          </CardContent>
        </Card>
      </div>

      <!-- Hai cột cân nhau: trái = cần chú ý + kiểm tra; phải = nổi bật + ký tự yếu + so sánh trung đội -->
      <div class="grid items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div class="flex flex-col gap-4">
          <!-- Cần chú ý -->
          <Card data-testid="overview-attention">
            <CardHeader class="flex-row items-start justify-between gap-3 pb-2">
              <div>
                <CardTitle class="flex items-center gap-2 text-base"><AlertTriangle class="size-4 text-amber-600" />{{ level === 'platoon' ? 'Học viên cần chú ý' : `${childLabel[0]!.toUpperCase()}${childLabel.slice(1)} cần chú ý` }}</CardTitle>
                <CardDescription>{{ level === 'platoon' ? 'Lâu chưa luyện, chính xác thấp, kiểm tra không đạt, hụt chỉ tiêu.' : `Chưa có cán bộ${level === 'battalion' ? ', chưa lập trung đội' : ', chưa đặt chỉ tiêu'}, ít người luyện, luyện giảm, chính xác thấp, kiểm tra không đạt nhiều.` }}</CardDescription>
              </div>
              <Badge v-if="!pending" :variant="(level === 'platoon' ? attention.length : unitAttention.length) ? 'outline' : 'success'">{{ (level === 'platoon' ? attention.length : unitAttention.length) ? `${level === 'platoon' ? attention.length : unitAttention.length} ${childLabel}` : 'Ổn cả' }}</Badge>
            </CardHeader>
            <CardContent class="flex flex-col gap-1.5">
              <div v-if="pending" class="flex flex-col gap-2"><div v-for="i in 3" :key="i" class="h-12 animate-pulse rounded-lg bg-muted" /></div>
              <!-- Tiểu đoàn / đại đội: đơn vị cấp dưới cần chú ý; bấm để mở xem đơn vị đó -->
              <template v-else-if="level !== 'platoon'">
                <button v-for="r in unitAttention" :key="r.g.key" type="button" class="group flex w-full flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border p-2.5 text-left transition-colors hover:border-primary/40 hover:bg-muted/40" @click="scope = r.g.key">
                  <span class="min-w-[10rem] flex-1"><b class="block text-sm">{{ r.g.name }}</b><span class="text-xs text-muted-foreground">{{ r.total }} học viên<template v-if="level === 'battalion'"> · {{ r.g.platoonIds.length }} trung đội</template></span></span>
                  <span class="flex flex-wrap gap-1">
                    <span v-for="x in r.reasons" :key="x.text" class="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium"
                      :class="x.level === 'critical' ? 'bg-red-500/10 text-red-700 dark:text-red-300' : 'bg-amber-400/15 text-amber-800 dark:text-amber-300'">
                      <AlertTriangle v-if="x.level === 'critical'" class="size-3" />{{ x.text }}</span>
                  </span>
                  <ArrowRight class="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </button>
                <p v-if="!unitAttention.length" class="m-0 rounded-lg bg-emerald-500/5 p-4 text-center text-sm text-emerald-700 dark:text-emerald-300">Các {{ childLabel }} đều ổn.</p>
              </template>
              <template v-else>
                <NuxtLink v-for="f in (showAllAttention ? attention : attention.slice(0, 6))" :key="f.p.id" :to="`/manage/student/${f.p.id}`"
                  class="group flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border p-2.5 text-foreground no-underline transition-colors hover:border-primary/40 hover:bg-muted/40">
                  <span class="min-w-[10rem] flex-1"><b class="block text-sm">{{ f.p.full_name }}</b><span v-if="multi" class="text-xs text-muted-foreground">{{ m.platoonLabel(f.p.unit_id) }}</span></span>
                  <span class="flex flex-wrap gap-1">
                    <span v-for="r in f.reasons" :key="r.text" class="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium"
                      :class="r.level === 'critical' ? 'bg-red-500/10 text-red-700 dark:text-red-300' : 'bg-amber-400/15 text-amber-800 dark:text-amber-300'">
                      <AlertTriangle v-if="r.level === 'critical'" class="size-3" />{{ r.text }}</span>
                  </span>
                  <ArrowRight class="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </NuxtLink>
                <p v-if="!attention.length" class="m-0 rounded-lg bg-emerald-500/5 p-4 text-center text-sm text-emerald-700 dark:text-emerald-300">Không có học viên nào cần chú ý. Đơn vị đang luyện đều.</p>
                <Button v-if="attention.length > 6" variant="ghost" size="sm" class="self-center" @click="showAllAttention = !showAllAttention">{{ showAllAttention ? 'Thu gọn' : `Xem tất cả ${attention.length} người` }}</Button>
              </template>
            </CardContent>
          </Card>
          <!-- Kiểm tra -->
          <Card>
            <CardHeader class="flex-row items-start justify-between gap-3 pb-2">
              <div><CardTitle class="flex items-center gap-2 text-base"><ClipboardCheck class="size-4" />Kết quả kiểm tra</CardTitle><CardDescription>30 ngày · {{ exams.length }} bài, {{ submitted.length }} bài đã chấm</CardDescription></div>
              <NuxtLink to="/manage/exams" class="shrink-0 text-xs font-medium no-underline hover:underline">Tất cả bài →</NuxtLink>
            </CardHeader>
            <CardContent class="flex flex-col gap-4">
              <div v-if="pending" class="h-24 animate-pulse rounded bg-muted" />
              <template v-else-if="submitted.length">
                <!-- thanh phân bố xếp loại: màu trạng thái luôn kèm chữ + số -->
                <div>
                  <div class="flex h-3 overflow-hidden rounded-full bg-muted" role="img" :aria-label="dist.map(g => `${g.label} ${g.count}`).join(', ')">
                    <div v-for="g in dist.filter(x => x.count)" :key="g.id" :class="GRADE_TONE[g.id]" class="h-full border-r-2 border-card last:border-r-0" :style="{ width: `${(g.count / submitted.length) * 100}%` }" />
                  </div>
                  <div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    <span v-for="g in dist" :key="g.id" class="inline-flex items-center gap-1.5"><i class="size-2.5 rounded-sm" :class="GRADE_TONE[g.id]" />{{ g.label }} <b class="font-mono">{{ g.count }}</b><span class="text-muted-foreground">({{ Math.round((g.count / submitted.length) * 100) }}%)</span></span>
                  </div>
                </div>
                <div class="flex flex-col divide-y">
                  <NuxtLink v-for="r in recentExams" :key="r.e.id" :to="`/manage/exams/${r.e.id}`" class="flex items-center gap-3 py-2 text-sm text-foreground no-underline hover:text-primary">
                    <span class="min-w-0 flex-1"><b class="block truncate">{{ r.e.title }}</b><span class="text-xs text-muted-foreground">{{ new Date(r.e.created_at).toLocaleDateString('vi-VN') }}<template v-if="multi"> · {{ m.platoonLabel(r.e.unit_id) }}</template> · nộp {{ r.done }}/{{ r.total }}</span></span>
                    <b class="font-mono">{{ r.avg == null ? '—' : r.avg.toFixed(1) }}</b>
                  </NuxtLink>
                </div>
              </template>
              <p v-else class="m-0 text-sm text-muted-foreground">Chưa có bài kiểm tra nào được chấm trong 30 ngày.</p>
            </CardContent>
          </Card>
        </div>
        <div class="flex flex-col gap-4">
          <!-- Nổi bật (học viên) — tiểu đoàn không xem tới từng học viên -->
          <Card v-if="level !== 'battalion'">
            <CardHeader class="pb-2"><CardTitle class="flex items-center gap-2 text-base"><Award class="size-4 text-primary" />Nổi bật tuần này</CardTitle></CardHeader>
            <CardContent class="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <div>
                <div class="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><TrendingUp class="size-3.5" />Tiến bộ nhanh nhất (chính xác)</div>
                <div v-if="pending" class="h-16 animate-pulse rounded bg-muted" />
                <ol v-else class="m-0 flex list-none flex-col gap-1 p-0 text-sm">
                  <li v-for="(x, i) in improvers" :key="x.p.id" class="flex items-center gap-2"><span class="w-4 font-mono text-xs text-muted-foreground">{{ i + 1 }}</span><NuxtLink :to="`/manage/student/${x.p.id}`" class="min-w-0 flex-1 truncate text-foreground no-underline hover:text-primary">{{ x.p.full_name }}</NuxtLink><span class="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">+{{ Math.round(x.gain! * 100) }}%</span></li>
                  <li v-if="!improvers.length" class="text-xs text-muted-foreground">Chưa đủ dữ liệu 2 tuần để so sánh.</li>
                </ol>
              </div>
              <div>
                <div class="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Flame class="size-3.5" />Chăm luyện nhất (phút, 7 ngày)</div>
                <div v-if="pending" class="h-16 animate-pulse rounded bg-muted" />
                <ol v-else class="m-0 flex list-none flex-col gap-1 p-0 text-sm">
                  <li v-for="(x, i) in hardest" :key="x.p.id" class="flex items-center gap-2"><span class="w-4 font-mono text-xs text-muted-foreground">{{ i + 1 }}</span><NuxtLink :to="`/manage/student/${x.p.id}`" class="min-w-0 flex-1 truncate text-foreground no-underline hover:text-primary">{{ x.p.full_name }}</NuxtLink><span class="font-mono text-xs font-semibold">{{ x.min }}</span></li>
                  <li v-if="!hardest.length" class="text-xs text-muted-foreground">Chưa có ai luyện trong tuần.</li>
                </ol>
              </div>
            </CardContent>
          </Card>
          <!-- Ký tự yếu -->
          <Card>
            <CardHeader class="pb-2"><CardTitle class="text-base">Ký tự cả đơn vị hay sai</CardTitle><CardDescription>28 ngày · ít nhất 10 lần gặp</CardDescription></CardHeader>
            <CardContent>
              <div v-if="pending" class="h-10 animate-pulse rounded bg-muted" />
              <div v-else class="flex flex-wrap gap-1.5">
                <span v-for="w in weakChars" :key="w.c" class="inline-flex items-baseline gap-1 rounded-md border px-2 py-1" :class="w.acc < 0.75 ? 'border-red-500/30 bg-red-500/10' : w.acc < 0.9 ? 'border-amber-400/40 bg-amber-400/10' : ''" :title="`${w.c}: ${Math.round(w.acc * 100)}% (${w.n} lần)`">
                  <b class="font-mono text-base">{{ w.c }}</b><span class="font-mono text-xs text-muted-foreground">{{ Math.round(w.acc * 100) }}%</span>
                </span>
                <span v-if="!weakChars.length" class="text-sm text-muted-foreground">Chưa đủ dữ liệu.</span>
              </div>
            </CardContent>
          </Card>
          <!-- So sánh trung đội -->
          <Card v-if="multi">
            <CardHeader class="pb-2"><CardTitle class="text-base">So sánh các {{ childLabel }}</CardTitle><CardDescription>Phút luyện TB mỗi người mỗi ngày, 7 ngày · bấm tên để xem chi tiết</CardDescription></CardHeader>
            <CardContent class="flex flex-col gap-3">
              <div v-if="pending" class="h-24 animate-pulse rounded bg-muted" />
              <template v-else>
                <div v-for="r in comparison" :key="r.g.key" class="grid grid-cols-[minmax(0,11rem)_minmax(3rem,1fr)_auto] items-center gap-3 text-sm">
                  <button type="button" class="truncate text-left font-medium text-foreground hover:text-primary hover:underline" :title="`Xem ${r.g.name}`" @click="scope = r.g.key">{{ r.g.name }}</button>
                  <div class="h-5"><div class="h-full max-w-full rounded-r-[4px] bg-primary/70" :style="{ width: `${(r.minPerDay / platoonMax) * 100}%` }" /></div>
                  <span class="whitespace-nowrap text-right text-xs"><b class="font-mono text-sm">{{ r.minPerDay.toFixed(1) }}</b> ph · {{ pct(r.acc) }} · {{ Math.round(r.rate * 100) }}% luyện</span>
                </div>
                <p class="m-0 text-xs text-muted-foreground">Sau thanh: phút/người/ngày · độ chính xác · tỉ lệ học viên có luyện trong tuần.</p>
              </template>
            </CardContent>
          </Card>
        </div>
      </div>
    </template>
  </ManageShell>
</template>
