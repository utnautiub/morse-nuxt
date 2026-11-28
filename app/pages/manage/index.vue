<script setup lang="ts">
import { ClipboardCheck, Download, Goal, RefreshCw } from '@lucide/vue'
import type { PresenceRow, Profile, UnitTarget } from '~/types/account'
import type { CharTable, Session } from '~/types'
import { DIGITS, LETTERS } from '~/utils/morse'
import { charTable } from '~/utils/stats'
import { modeLabel } from '~/utils/stats/labels'
import { saveFile } from '~/utils/files'
import { writeTable } from '~/utils/xlsx'
import { evalWeek, hasTarget, targetLabel, type DayResult } from '~/utils/target'

useHead({ title: 'Theo dõi học viên' })
const auth = useAuth()
const route = useRoute()
const router = useRouter()
const m = useManage()

// Phạm vi xem: ALL (tổng hợp), "c:<id>" (một đại đội — chỉ tiểu đoàn), hoặc id một trung đội.
const ALL = '__all'
const isAdmin = computed(() => auth.profile.value?.role === 'admin')
const selected = ref<string>('')
const platoonOptions = computed(() => {
  if (isAdmin.value) {
    // Tiểu đoàn: xem theo đại đội; trung đội chỉ hiện khi đang mở xem chi tiết.
    const opts = [{ value: ALL, label: 'Tổng hợp các đại đội' }, ...m.companies.value.map(c => ({ value: `c:${c.id}`, label: c.name }))]
    const p = m.platoons.value.find(u => u.id === selected.value)
    return p ? [...opts, { value: p.id, label: m.platoonLabel(p.id) }] : opts
  }
  const opts = m.platoons.value.map(u => ({ value: u.id, label: m.platoonLabel(u.id) }))
  return m.platoons.value.length > 1 ? [{ value: ALL, label: 'Tổng hợp các trung đội' }, ...opts] : opts
})
const validUnit = (v: string) => v === ALL ? platoonOptions.value.some(o => o.value === ALL)
  : v.startsWith('c:') ? isAdmin.value && m.companies.value.some(c => `c:${c.id}` === v)
  : m.platoons.value.some(u => u.id === v)
watch(platoonOptions, (opts) => {
  // Chờ có danh sách đơn vị rồi mới chọn — tránh tạm chọn "Tổng hợp" rồi đổi sang đơn vị trên địa chỉ (tải 2 lần)
  if (!auth.units.value.length) return
  const q = typeof route.query.unit === 'string' ? route.query.unit : ''
  if (!validUnit(selected.value)) selected.value = validUnit(q) ? q : opts[0]?.value ?? ''
}, { immediate: true })
/** Đang xem tổng hợp (không phải danh sách học viên một trung đội). */
const overview = computed(() => selected.value === ALL || selected.value.startsWith('c:'))
const childPlatoons = (companyId: string) => m.platoons.value.filter(u => u.parent_id === companyId)
watch(selected, (v) => { if (v && route.query.unit !== v) void router.replace({ query: { ...route.query, unit: v } }) })

// Chế độ xem nhớ trên địa chỉ (?view=heat) để gửi link / quay lại đúng chỗ.
const view = ref<'live' | 'heat'>(route.query.view === 'heat' ? 'heat' : 'live')
watch(view, (v) => { if ((route.query.view ?? 'live') !== v) void router.replace({ query: { ...route.query, view: v === 'heat' ? 'heat' : undefined } }) })
const unitIds = computed(() => selected.value === ALL ? m.platoons.value.map(u => u.id)
  : selected.value.startsWith('c:') ? childPlatoons(selected.value.slice(2)).map(u => u.id)
  : selected.value ? [selected.value] : [])
const now = ref(Date.now())
// Danh sách + trạng thái + lịch sử 45 ngày, có bộ nhớ đệm: quay lại trang/trung đội cũ hiện ngay, tải mới ở nền.
const { data: snap, loading, pending, refresh: loadMembers } = useCached(
  // Tổng hợp nhiều đơn vị chỉ cần số liệu gần (bảng so sánh dùng 7 ngày) ⇒ tải 14 ngày cho nhanh; một trung đội tải đủ 45 ngày.
  () => unitIds.value.length ? `roster:${overview.value ? 'sum' : 'one'}:${unitIds.value.join(',')}` : '',
  async () => {
    const list = await m.members(unitIds.value)
    const ids = list.map(s => s.id)
    const [p, h] = await Promise.all([m.presence(ids), m.sessions(ids, overview.value ? 14 : 45)])
    return { students: list, pres: p, hist: h }
  },
)
const students = computed<Profile[]>(() => snap.value?.students ?? [])
const hist = computed<Record<string, Session[]>>(() => snap.value?.hist ?? {})
// Trạng thái trực tuyến cập nhật riêng mỗi 5 giây (nhẹ), không tải lại cả lịch sử.
const pres = ref<Record<string, PresenceRow>>({})
watch(snap, (v) => { if (v) { pres.value = v.pres; now.value = Date.now() } }, { immediate: true })
async function loadPresence() { if (!students.value.length) return; pres.value = await m.presence(students.value.map(s => s.id)); now.value = Date.now() }

let tPresence: ReturnType<typeof setInterval> | undefined
let tHistory: ReturnType<typeof setInterval> | undefined
let tClock: ReturnType<typeof setInterval> | undefined
// Realtime: máy học viên ghi trạng thái → cán bộ nhận NGAY (RLS vẫn lọc: chỉ nhận học viên mình được xem).
let presenceChannel: ReturnType<NonNullable<ReturnType<typeof useSupabase>>['channel']> | null = null
const realtimeOk = ref(false)
onMounted(() => {
  const sb = useSupabase()
  if (sb) {
    presenceChannel = sb.channel(`presence-watch-${Math.random().toString(36).slice(2, 8)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'presence' }, (payload) => {
        const row = payload.new as PresenceRow
        if (!row?.user_id || !students.value.some(s => s.id === row.user_id)) return
        pres.value = { ...pres.value, [row.user_id]: row }
        now.value = Date.now()
      })
      .subscribe((status) => { realtimeOk.value = status === 'SUBSCRIBED' })
  }
  // Dự phòng khi realtime bị chặn: hỏi lại định kỳ (thưa hơn khi realtime đang chạy).
  tPresence = setInterval(() => { if (document.visibilityState === 'visible' && (!realtimeOk.value || Date.now() - now.value > 15000)) void loadPresence() }, 5000)
  // Đồng hồ để "x phút trước" và trạng thái offline tự cập nhật.
  tClock = setInterval(() => { now.value = Date.now() }, 5000)
  tHistory = setInterval(() => { if (document.visibilityState === 'visible') void loadMembers() }, 60000)
})
onBeforeUnmount(() => {
  clearInterval(tPresence); clearInterval(tHistory); clearInterval(tClock)
  if (presenceChannel) void useSupabase()?.removeChannel(presenceChannel)
})

// ---- số liệu từng học viên
const DAY = 864e5
const startToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() }
interface Row { p: Profile; live: LiveState; presence?: PresenceRow; todayMin: number; weekMin: number; weekAcc: number | null; last?: Session; table: CharTable; weak: string[]; target: UnitTarget | null; week: DayResult[]; daysPracticed: number; weekCpm: number | null }
const targetOf = (unitId: string | null) => { const t = auth.units.value.find(u => u.id === unitId)?.target; return hasTarget(t) ? t : null }
const rows = computed<Row[]>(() => students.value.map((p) => {
  const list = hist.value[p.id] || []
  const today = list.filter(s => s.ts >= startToday())
  const week = list.filter(s => s.ts >= Date.now() - 7 * DAY)
  const n = week.reduce((t, s) => t + (s.n || 0), 0)
  const ok = week.reduce((t, s) => t + (s.correct || 0), 0)
  const table = charTable(list)
  const weak = Object.entries(table).filter(([, e]) => e.raw >= 3 && e.acc < 0.9).sort((a, b) => a[1].acc - b[1].acc).slice(0, 6).map(([c]) => c)
  const target = targetOf(p.unit_id)
  const cpms = week.map(s => s.cpm).filter((x): x is number => !!x)
  return {
    target, week: target ? evalWeek(list, target, now.value) : [],
    daysPracticed: new Set(week.map(s => new Date(s.ts).toDateString())).size,
    weekCpm: cpms.length ? Math.round(cpms.reduce((a, b) => a + b, 0) / cpms.length) : null,
    p, presence: pres.value[p.id], live: liveState(pres.value[p.id], now.value),
    todayMin: Math.round(today.reduce((t, s) => t + (s.sec || 0), 0) / 60),
    weekMin: Math.round(week.reduce((t, s) => t + (s.sec || 0), 0) / 60),
    weekAcc: n ? ok / n : null, last: list[0], table, weak,
  }
}).sort((a, b) => ({ active: 0, idle: 1, offline: 2 })[a.live] - ({ active: 0, idle: 1, offline: 2 })[b.live] || a.p.full_name.localeCompare(b.p.full_name, 'vi')))

// Phân trang: bảng học viên + bản đồ ký tự yếu dùng chung; bảng so sánh riêng. Về trang 1 khi đổi đơn vị.
const { rows: pageRows, page, size: pageSize, total: pageTotal, pageCount } = usePaged(rows, { key: 'roster' })
const onlineIds = computed(() => rows.value.filter(r => r.live !== 'offline').map(r => r.p.id))
/** Đang học = đang trực tuyến, có thao tác, và ở trong bài hoặc trên một trang học. */
const isStudying = (r: Row) => r.live === 'active' && (!!r.presence?.activity?.focus || isLearningPage(r.presence?.page))
const counts = computed(() => ({
  total: rows.value.length,
  active: rows.value.filter(isStudying).length,
  idle: rows.value.filter(r => r.live !== 'offline' && !isStudying(r)).length,
  practicedToday: rows.value.filter(r => r.todayMin > 0).length,
  metToday: rows.value.filter(r => r.target && r.week[6]?.met).length,
}))
/** Chỉ tiêu của trung đội đang xem (một trung đội). */
const selectedUnit = computed(() => overview.value ? null : auth.units.value.find(u => u.id === selected.value) ?? null)
const selectedTarget = computed(() => targetOf(selectedUnit.value?.id ?? null))
const targetOpen = ref(false)

interface Tile { label: string; value: number; cls: string; dot: string; of?: number }
const tiles = computed<Tile[]>(() => [
  { label: 'Học viên', value: counts.value.total, cls: '', dot: '' },
  { label: 'Đang học', value: counts.value.active, cls: 'text-emerald-600', dot: 'bg-emerald-500 animate-pulse' },
  { label: 'Mở app, không học', value: counts.value.idle, cls: 'text-amber-600', dot: 'bg-amber-400' },
  selectedTarget.value
    ? { label: 'Đạt chỉ tiêu hôm nay', value: counts.value.metToday, cls: counts.value.metToday === counts.value.total && counts.value.total ? 'text-emerald-600' : '', dot: '', of: counts.value.total }
    : { label: 'Đã luyện hôm nay', value: counts.value.practicedToday, cls: '', dot: '', of: counts.value.total },
])

// ---- tổng hợp: tiểu đoàn xem theo ĐẠI ĐỘI; đại đội (hoặc tiểu đoàn mở một đại đội) xem theo TRUNG ĐỘI
interface SumRow { key: string; label: string; sub: string; total: number; online: number; practicedToday: number; avgWeekMin: number; avgAcc: number | null; weak: string[]; withTarget: number; metToday: number }
const byCompany = computed(() => isAdmin.value && selected.value === ALL)
const summary = computed<SumRow[]>(() => byCompany.value
  ? m.companies.value.map((c) => {
    const ids = new Set(childPlatoons(c.id).map(u => u.id))
    return { key: `c:${c.id}`, label: c.name, sub: `${ids.size} trung đội`, ...agg(rows.value.filter(r => ids.has(r.p.unit_id ?? ''))) }
  })
  : m.platoons.value.filter(u => unitIds.value.includes(u.id)).map(u => ({ key: u.id, label: m.platoonLabel(u.id), sub: '', ...agg(rows.value.filter(r => r.p.unit_id === u.id)) })))
const { rows: sumRows, page: sumPage, size: sumSize, total: sumTotal, pageCount: sumPages } = usePaged(summary, { key: 'summary' })
watch(selected, () => { page.value = 1; sumPage.value = 1 })
function agg(rs: Row[]) {
  const accs = rs.map(r => r.weekAcc).filter((x): x is number => x != null)
  const merged: Record<string, [number, number]> = {}
  for (const r of rs) for (const [c, e] of Object.entries(r.table)) { const t = (merged[c] ||= [0, 0]); t[0] += e.raw; t[1] += e.raw * e.acc }
  const weak = Object.entries(merged).filter(([, [n]]) => n >= 5).map(([c, [n, ok]]) => [c, ok / n] as const).filter(([, a]) => a < 0.9).sort((a, b) => a[1] - b[1]).slice(0, 5).map(([c]) => c)
  return {
    withTarget: rs.filter(r => r.target).length, metToday: rs.filter(r => r.target && r.week[6]?.met).length,
    total: rs.length, online: rs.filter(r => r.live !== 'offline').length,
    practicedToday: rs.filter(r => r.todayMin > 0).length,
    avgWeekMin: rs.length ? Math.round(rs.reduce((t, r) => t + r.weekMin, 0) / rs.length) : 0,
    avgAcc: accs.length ? accs.reduce((a, b) => a + b, 0) / accs.length : null, weak,
  }
}

// ---- bản đồ nhiệt ký tự
const CHARS = [...LETTERS, ...DIGITS]
function heatClass(e: { raw: number; acc: number } | undefined) {
  if (!e || e.raw < 3) return 'bg-muted/50 text-muted-foreground/50'
  if (e.acc >= 0.9) return 'bg-emerald-500/25'
  if (e.acc >= 0.75) return 'bg-amber-400/35'
  return 'bg-red-500/40 font-semibold'
}
const unitHeat = computed(() => Object.fromEntries(CHARS.map((c) => {
  let raw = 0, ok = 0
  for (const r of rows.value) { const e = r.table[c]; if (e) { raw += e.raw; ok += e.raw * e.acc } }
  return [c, raw ? { raw, acc: ok / raw } : undefined]
})))

// ---- giao bài
const selectedIds = ref<string[]>([])
const assignOpen = ref(false)
const allSelected = computed(() => rows.value.length > 0 && selectedIds.value.length === rows.value.length)
const toggle = (id: string) => { selectedIds.value = selectedIds.value.includes(id) ? selectedIds.value.filter(x => x !== id) : [...selectedIds.value, id] }
watch(unitIds, () => { selectedIds.value = [] })

// ---- xuất báo cáo tình hình luyện tập (đúng phạm vi đang xem)
async function exportReport() {
  const scopeName = platoonOptions.value.find(o => o.value === selected.value)?.label ?? ''
  const blob = await writeTable('Tình hình luyện tập', [
    { header: 'STT', key: 'stt', width: 6 }, { header: 'Họ và tên', key: 'name', width: 26 }, { header: 'Tên đăng nhập', key: 'username', width: 16 },
    { header: 'Đơn vị', key: 'unit', width: 22 }, { header: 'Phút hôm nay', key: 'today', width: 12 }, { header: 'Phút 7 ngày', key: 'week', width: 12 },
    { header: 'Số ngày luyện (7)', key: 'days', width: 14 }, { header: 'Chính xác 7 ngày', key: 'acc', width: 14 }, { header: 'Tốc độ TB (chữ/phút)', key: 'cpm', width: 16 },
    { header: 'Chỉ tiêu', key: 'target', width: 26 }, { header: 'Ngày đạt chỉ tiêu (7)', key: 'met', width: 16 }, { header: 'Ký tự yếu', key: 'weak', width: 18 },
    { header: 'Buổi gần nhất', key: 'last', width: 18 },
  ], rows.value.slice().sort((a, b) => (m.platoonLabel(a.p.unit_id)).localeCompare(m.platoonLabel(b.p.unit_id), 'vi') || a.p.full_name.localeCompare(b.p.full_name, 'vi')).map((r, i) => ({
    stt: i + 1, name: r.p.full_name, username: r.p.username, unit: m.platoonLabel(r.p.unit_id), today: r.todayMin, week: r.weekMin, days: r.daysPracticed,
    acc: r.weekAcc == null ? '' : `${Math.round(r.weekAcc * 100)}%`, cpm: r.weekCpm ?? '', target: r.target ? targetLabel(r.target) : '',
    met: r.target ? `${r.week.filter(d => d.met).length}/7` : '', weak: r.weak.join(' '), last: r.last ? new Date(r.last.ts).toLocaleString('vi-VN') : 'Chưa luyện',
  })), `Tình hình luyện tập — ${scopeName} — xuất lúc ${new Date().toLocaleString('vi-VN')}`)
  saveFile(`bao-cao-luyen-tap-${new Date().toISOString().slice(0, 10)}.xlsx`, blob)
}

const pct = (x: number | null | undefined) => x == null ? '—' : `${Math.round(x * 100)}%`
function doing(r: Row): string {
  if (r.live === 'offline') return `Ngoài ứng dụng · ${agoLabel(r.presence?.updated_at, now.value)}`
  const f = r.presence?.activity?.focus
  const what = r.presence?.label || r.presence?.page || ''
  const tag = f === 'exam' ? 'Đang làm bài thi' : f === 'training' ? 'Đang luyện' : f === 'reflex' ? 'Đang chơi phản xạ'
    : r.live === 'idle' ? 'Mở app, không thao tác' : isLearningPage(r.presence?.page) ? 'Đang học' : 'Đang xem'
  return `${tag}: ${what}`
}
</script>

<template>
  <ManageShell title="Theo dõi học viên">
    <template #actions>
      <Button variant="outline" size="sm" :disabled="pending || !rows.length" @click="exportReport"><Download />Xuất báo cáo</Button>
      <Button variant="outline" size="sm" :disabled="loading" @click="loadMembers"><RefreshCw :class="loading ? 'animate-spin' : ''" />Làm mới</Button>
    </template>

    <div class="flex flex-wrap items-center gap-3">
      <Select v-if="platoonOptions.length > 1" v-model="selected" :options="platoonOptions" class="w-72 max-w-full" />
      <span v-else-if="platoonOptions.length" class="text-sm font-semibold">{{ platoonOptions[0]?.label }}</span>
      <span v-else class="text-sm text-muted-foreground">Chưa có trung đội nào trong phạm vi quản lý.</span>
      <Button v-if="isAdmin && !overview" size="sm" variant="ghost" @click="selected = `c:${m.platoons.value.find(u => u.id === selected)?.parent_id}`">← Về đại đội</Button>
      <Segmented v-if="!overview" v-model="view" :options="[{ value: 'live', label: 'Trực tiếp' }, { value: 'heat', label: 'Ký tự yếu' }]" />
      <button v-if="selectedUnit && (selectedTarget || m.canAssign.value)" type="button" class="inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors" :class="selectedTarget ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300' : 'border-dashed text-muted-foreground'" :disabled="!m.canAssign.value" :title="m.canAssign.value ? 'Đặt chỉ tiêu luyện tập' : ''" @click="targetOpen = true">
        <Goal class="size-3.5" />{{ selectedTarget ? `Chỉ tiêu: ${targetLabel(selectedTarget)}` : 'Đặt chỉ tiêu luyện tập' }}
      </button>
      <Button v-if="m.canAssign.value && selected && !overview" class="ml-auto max-sm:w-full" @click="assignOpen = true">
        <ClipboardCheck />Giao kiểm tra{{ selectedIds.length ? ` (${selectedIds.length})` : '' }}
      </Button>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div v-for="c in tiles" :key="c.label" class="rounded-xl border bg-card p-4">
        <div class="flex items-center gap-1.5 text-xs text-muted-foreground"><span v-if="c.dot" class="size-2 rounded-full" :class="c.dot" />{{ c.label }}</div>
        <div v-if="pending" class="mt-2 h-7 w-14 animate-pulse rounded bg-muted" />
        <div v-else class="mt-1 font-mono text-2xl font-semibold" :class="c.cls">{{ c.value }}<span v-if="c.of != null" class="text-sm font-normal text-muted-foreground">/{{ c.of }}</span></div>
      </div>
    </div>

    <!-- Tổng hợp: các đại đội (tiểu đoàn) / các trung đội -->
    <Card v-if="overview" class="table-card">
      <CardHeader><CardTitle>{{ byCompany ? 'So sánh các đại đội' : 'So sánh các trung đội' }}</CardTitle><CardDescription>Số liệu 7 ngày gần nhất. Bấm tên {{ byCompany ? 'đại đội' : 'trung đội' }} để xem chi tiết.</CardDescription></CardHeader>
      <div class="table-scroll">
        <table class="data-table min-w-[720px]">
          <thead><tr><th>{{ byCompany ? 'Đại đội' : 'Trung đội' }}</th><th class="num">Học viên</th><th class="num">Đang online</th><th class="num">Luyện hôm nay</th><th class="num">Đạt chỉ tiêu</th><th class="num">Phút TB/người</th><th class="num">Chính xác TB</th><th>Ký tự yếu chung</th></tr></thead>
          <tbody>
            <TableSkeleton v-if="pending" :cols="8" :rows="3" />
            <template v-else>
            <tr v-for="s in sumRows" :key="s.key">
              <td><button type="button" class="font-semibold text-primary hover:underline" @click="selected = s.key">{{ s.label }}</button><div v-if="s.sub" class="text-xs text-muted-foreground">{{ s.sub }}</div></td>
              <td class="num">{{ s.total }}</td>
              <td class="num">{{ s.online }}</td>
              <td class="num">{{ s.practicedToday }}/{{ s.total }}</td>
              <td class="num"><template v-if="s.withTarget"><span :class="s.metToday === s.withTarget ? 'text-emerald-600' : ''">{{ s.metToday }}/{{ s.withTarget }}</span></template><span v-else class="text-muted-foreground" title="Chưa đặt chỉ tiêu">—</span></td>
              <td class="num">{{ s.avgWeekMin }}</td>
              <td class="num">{{ pct(s.avgAcc) }}</td>
              <td><span v-for="c in s.weak" :key="c" class="mr-1 inline-grid size-6 place-items-center rounded bg-red-500/10 font-mono text-xs font-semibold text-red-700 dark:text-red-300">{{ c }}</span><span v-if="!s.weak.length" class="text-muted-foreground">—</span></td>
            </tr>
            <tr v-if="!summary.length" class="empty"><td colspan="8">{{ byCompany ? 'Chưa có đại đội. Lập đại đội ở mục Đơn vị & tài khoản.' : 'Chưa có trung đội.' }}</td></tr>
            </template>
          </tbody>
        </table>
      </div>
      <TablePager v-model:page="sumPage" v-model:size="sumSize" :total="sumTotal" :page-count="sumPages" :unit="byCompany ? 'đại đội' : 'trung đội'" />
    </Card>

    <!-- Theo dõi trực tiếp -->
    <Card v-else-if="view === 'live'" class="table-card">
      <div class="table-scroll">
        <table class="data-table min-w-[880px]">
          <thead>
            <tr>
              <th v-if="m.canAssign.value" class="w-10"><Checkbox :checked="allSelected" :indeterminate="!allSelected && selectedIds.length > 0" label="Chọn tất cả học viên (mọi trang)" @update:checked="selectedIds = $event ? rows.map(r => r.p.id) : []" /></th>
              <th>Học viên</th><th>Trạng thái</th><th class="num">Hôm nay</th><th>Buổi gần nhất</th><th class="num">Chính xác 7 ngày</th><th>Ký tự yếu</th>
            </tr>
          </thead>
          <tbody>
            <TableSkeleton v-if="pending" :cols="m.canAssign.value ? 7 : 6" />
            <template v-else>
              <tr v-for="r in pageRows" :key="r.p.id" :class="selectedIds.includes(r.p.id) ? 'is-selected' : ''">
                <td v-if="m.canAssign.value"><Checkbox :checked="selectedIds.includes(r.p.id)" :label="`Chọn ${r.p.full_name}`" @update:checked="toggle(r.p.id)" /></td>
                <td>
                  <NuxtLink :to="`/manage/student/${r.p.id}`" class="font-semibold text-foreground no-underline hover:text-primary">{{ r.p.full_name || r.p.username }}</NuxtLink>
                  <div class="mt-0.5 text-xs text-muted-foreground"><span class="font-mono">{{ r.p.username }}</span><span v-if="r.p.disabled" class="text-destructive"> · đã khóa</span></div>
                </td>
                <td class="max-w-[300px]">
                  <div class="flex items-start gap-2"><span class="mt-1.5 size-2.5 shrink-0 rounded-full" :class="isStudying(r) ? 'animate-pulse bg-emerald-500' : r.live === 'offline' ? 'bg-border' : 'bg-amber-400'" /><span class="leading-5" :class="r.live === 'offline' ? 'text-muted-foreground' : ''">{{ doing(r) }}</span></div>
                </td>
                <td class="num">
                  <template v-if="r.target">
                    <span :class="r.week[6]?.met ? 'font-semibold text-emerald-600' : ''">{{ r.todayMin }}</span><small class="font-sans text-muted-foreground">/{{ r.target.min }} ph</small>
                    <div class="ml-auto mt-1 h-1 w-16 overflow-hidden rounded-full bg-muted"><div class="h-full rounded-full" :class="r.week[6]?.met ? 'bg-emerald-500' : 'bg-amber-400'" :style="{ width: `${Math.min(100, (r.todayMin / r.target.min) * 100)}%` }" /></div>
                    <div class="mt-1 flex justify-end gap-0.5" :title="`Đạt chỉ tiêu ${r.week.filter(d => d.met).length}/7 ngày gần nhất`"><i v-for="d in r.week" :key="d.day" class="size-1.5 rounded-full" :class="d.met ? 'bg-emerald-500' : d.min ? 'bg-amber-400' : 'bg-border'" /></div>
                  </template>
                  <template v-else>{{ r.todayMin }}<small class="ml-0.5 font-sans text-muted-foreground">ph</small></template>
                </td>
                <td><template v-if="r.last"><span class="font-mono font-semibold">{{ pct(r.last.acc) }}</span><div class="text-xs text-muted-foreground">{{ modeLabel(r.last.mode) }}<template v-if="r.last.cpm"> · {{ Math.round(r.last.cpm) }} chữ/phút</template> · {{ agoLabel(new Date(r.last.ts).toISOString(), now) }}</div></template><span v-else class="text-muted-foreground">—</span></td>
                <td class="num"><span :class="r.weekAcc == null ? 'text-muted-foreground' : r.weekAcc >= 0.9 ? 'text-emerald-600' : r.weekAcc >= 0.75 ? 'text-amber-600' : 'text-red-600'">{{ pct(r.weekAcc) }}</span></td>
                <td><span v-for="c in r.weak" :key="c" class="mr-1 inline-grid size-6 place-items-center rounded bg-red-500/10 font-mono text-xs font-semibold text-red-700 dark:text-red-300">{{ c }}</span><span v-if="!r.weak.length" class="text-muted-foreground">—</span></td>
              </tr>
              <tr v-if="!rows.length" class="empty"><td colspan="7">Chưa có học viên. Tạo tài khoản ở mục Tài khoản.</td></tr>
            </template>
          </tbody>
        </table>
      </div>
      <TablePager v-model:page="page" v-model:size="pageSize" :total="pageTotal" :page-count="pageCount" unit="học viên" />
    </Card>

    <!-- Bản đồ nhiệt -->
    <Card v-else>
      <CardHeader>
        <CardTitle>Bản đồ ký tự yếu</CardTitle>
        <CardDescription>Độ chính xác từng ký tự trong 45 ngày (ưu tiên lần gần đây).
          <span class="ml-2 inline-flex items-center gap-1"><i class="inline-block size-3 rounded bg-red-500/40" />&lt; 75%</span>
          <span class="ml-2 inline-flex items-center gap-1"><i class="inline-block size-3 rounded bg-amber-400/35" />75–90%</span>
          <span class="ml-2 inline-flex items-center gap-1"><i class="inline-block size-3 rounded bg-emerald-500/25" />≥ 90%</span>
          <span class="ml-2 inline-flex items-center gap-1"><i class="inline-block size-3 rounded bg-muted/50" />chưa đủ dữ liệu</span>
        </CardDescription>
      </CardHeader>
      <CardContent class="overflow-x-auto">
        <p v-if="pending" class="py-8 text-center text-sm text-muted-foreground">Đang tải…</p>
        <table v-else class="border-separate border-spacing-0.5 text-center font-mono text-[11px]">
          <thead><tr><th class="sticky left-0 bg-card pr-2 text-left font-sans text-xs font-medium">Học viên</th><th v-for="c in CHARS" :key="c" class="w-7 font-semibold">{{ c }}</th></tr></thead>
          <tbody>
            <tr class="font-semibold">
              <td class="sticky left-0 bg-card pr-2 text-left font-sans text-xs">Cả trung đội</td>
              <td v-for="c in CHARS" :key="c" class="h-7 rounded" :class="heatClass(unitHeat[c])" :title="unitHeat[c] ? `${c}: ${Math.round(unitHeat[c]!.acc * 100)}%` : c">{{ unitHeat[c] && unitHeat[c]!.raw >= 3 ? Math.round(unitHeat[c]!.acc * 100) : '' }}</td>
            </tr>
            <tr v-for="r in pageRows" :key="r.p.id">
              <td class="sticky left-0 max-w-[160px] truncate bg-card pr-2 text-left font-sans text-xs"><NuxtLink :to="`/manage/student/${r.p.id}`" class="no-underline hover:underline">{{ r.p.full_name || r.p.username }}</NuxtLink></td>
              <td v-for="c in CHARS" :key="c" class="h-7 rounded" :class="heatClass(r.table[c])" :title="r.table[c] ? `${c}: ${Math.round(r.table[c]!.acc * 100)}% (${r.table[c]!.raw} lần)` : `${c}: chưa có dữ liệu`">{{ r.table[c] && r.table[c]!.raw >= 3 ? Math.round(r.table[c]!.acc * 100) : '' }}</td>
            </tr>
          </tbody>
        </table>
      </CardContent>
      <TablePager v-model:page="page" v-model:size="pageSize" :total="pageTotal" :page-count="pageCount" unit="học viên" />
    </Card>

    <ManageTargetDialog v-model:open="targetOpen" :unit="selectedUnit" />
    <ManageExamCreate v-if="selected && !overview" v-model:open="assignOpen" :unit-id="selected" :students="students.filter(s => !s.disabled)" :selected="selectedIds" :online="onlineIds" @created="(id) => navigateTo(`/manage/exams/${id}`)" />
  </ManageShell>
</template>
