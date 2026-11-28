<script setup lang="ts">
import { ClipboardCheck, Crown, Gauge, Medal, RefreshCw, Target, Timer, Trophy } from '@lucide/vue'

/**
 * Bảng xếp hạng dùng chung (người học: /leaderboard, cán bộ: /manage/leaderboard).
 * Số liệu do hàm SQL `leaderboard` tổng hợp phía máy chủ, chỉ trong phạm vi được xem.
 */
interface Row {
  user_id: string; full_name: string; rank: string; unit_name: string | null; is_me: boolean
  minutes: number; sessions: number; chars: number; acc: number | null; best_cpm: number | null
  active_days: number; exam_avg: number | null; exam_count: number
}
type Scope = 'platoon' | 'company' | 'all' | 'independent'
type Metric = 'minutes' | 'acc' | 'cpm' | 'exam'

const auth = useAuth()
const { push } = useToast()
const role = computed(() => auth.profile.value?.role)
/** Cần gặp ít nhất ngần này ký tự trong kỳ mới được xếp hạng độ chính xác (tránh "1 câu đúng 100%"). */
const MIN_CHARS = 100

const scopeOptions = computed(() => {
  const r = role.value
  const o: { value: Scope; label: string }[] = []
  if (r === 'student' || r === 'platoon' || r === 'company' || r === 'admin') o.push({ value: 'platoon', label: 'Trung đội' })
  if (r === 'student' || r === 'company' || r === 'admin') o.push({ value: 'company', label: 'Đại đội' })
  if (r === 'admin') o.push({ value: 'all', label: 'Toàn hệ thống' })
  if (r === 'independent' || r === 'admin') o.push({ value: 'independent', label: 'Người tự học' })
  return o
})
const scope = ref<Scope>('platoon')
watch(scopeOptions, (o) => { if (!o.some(x => x.value === scope.value)) scope.value = o[0]?.value ?? 'platoon' }, { immediate: true })

// Đại đội / quản trị chọn đơn vị cụ thể
const unitOptions = computed(() => {
  const units = auth.units.value
  const me = auth.profile.value
  if (scope.value === 'platoon' && (role.value === 'admin' || role.value === 'company')) {
    return units.filter(u => u.kind === 'platoon' && (role.value === 'admin' || u.parent_id === me?.unit_id))
      .map(u => ({ value: u.id, label: role.value === 'admin' ? `${u.name} · ${units.find(c => c.id === u.parent_id)?.name ?? ''}` : u.name }))
  }
  if (scope.value === 'company' && role.value === 'admin') return units.filter(u => u.kind === 'company').map(u => ({ value: u.id, label: u.name }))
  return []
})
const unit = ref('')
watch(unitOptions, (o) => { if (o.length && !o.some(x => x.value === unit.value)) unit.value = o[0]!.value }, { immediate: true })
const needsUnit = computed(() => unitOptions.value.length > 0)

const days = ref('7')
const metric = ref<Metric>('minutes')
const metricTabs = computed(() => [
  { value: 'minutes' as const, label: 'Chăm chỉ', icon: Timer, hint: 'Tổng phút luyện trong kỳ' },
  { value: 'acc' as const, label: 'Chính xác', icon: Target, hint: `Độ chính xác (cần ≥ ${MIN_CHARS} ký tự trong kỳ)` },
  { value: 'cpm' as const, label: 'Tốc độ', icon: Gauge, hint: 'Tốc độ cao nhất khi đạt ≥ 90% chính xác' },
  ...(scope.value === 'independent' ? [] : [{ value: 'exam' as const, label: 'Kiểm tra', icon: ClipboardCheck, hint: 'Điểm trung bình bài kiểm tra do cán bộ giao' }]),
])
watch(metricTabs, (t) => { if (!t.some(x => x.value === metric.value)) metric.value = 'minutes' })

const key = computed(() => {
  if (!auth.loggedIn.value) return ''
  if (needsUnit.value && !unit.value) return ''
  if (!scopeOptions.value.length) return ''
  return `lb:${auth.profile.value?.id}:${scope.value}:${needsUnit.value ? unit.value : ''}:${days.value}`
})
const { data, loading, pending, error, refresh } = useCached<Row[]>(() => key.value, async () => {
  const sb = useSupabase()
  if (!sb) return []
  const { data: rows, error: e } = await sb.rpc('leaderboard', { p_scope: scope.value, p_unit: needsUnit.value ? unit.value : null, p_days: Number(days.value) })
  if (e) throw new Error(/not_allowed/.test(e.message) ? 'Bạn không có quyền xem bảng này.' : /could not find the function/i.test(e.message) ? 'Máy chủ chưa có chức năng bảng xếp hạng: quản trị cần chạy lại tệp supabase/schema.sql trong Supabase (SQL Editor).' : e.message)
  return ((rows || []) as Row[]).map(r => ({ ...r, minutes: Number(r.minutes), acc: r.acc == null ? null : Number(r.acc), best_cpm: r.best_cpm == null ? null : Number(r.best_cpm), exam_avg: r.exam_avg == null ? null : Number(r.exam_avg) }))
})

const valueOf = (r: Row): number | null => {
  if (metric.value === 'minutes') return r.minutes > 0 ? r.minutes : null
  if (metric.value === 'acc') return r.chars >= MIN_CHARS ? r.acc : null
  if (metric.value === 'cpm') return r.best_cpm
  return r.exam_count ? r.exam_avg : null
}
/** Đã xếp hạng (có giá trị) trước, cùng giá trị cùng hạng; chưa đủ điều kiện xếp sau, không có hạng. */
const ranked = computed(() => {
  const rows = [...(data.value || [])]
  rows.sort((a, b) => (valueOf(b) ?? -1) - (valueOf(a) ?? -1) || b.minutes - a.minutes || a.full_name.localeCompare(b.full_name, 'vi'))
  let place = 0, prev: number | null = null
  return rows.map((r, i) => {
    const v = valueOf(r)
    if (v == null) return { r, v, place: null as number | null }
    if (v !== prev) { place = i + 1; prev = v }
    return { r, v, place }
  })
})
// Phân trang bảng (dùng chung TablePager)
const { rows: pageRows, page, size: pageSize, total: pageTotal, pageCount } = usePaged(ranked, { key: 'rank' })
watch([scope, unit, days, metric], () => { page.value = 1 })
const podium = computed(() => ranked.value.filter(x => x.place != null && x.place <= 3).slice(0, 3))
const mine = computed(() => ranked.value.find(x => x.r.is_me))
const rankedCount = computed(() => ranked.value.filter(x => x.place != null).length)

const fmt = (v: number | null, m: Metric = metric.value) => {
  if (v == null) return '—'
  if (m === 'minutes') return `${Math.round(v)}`
  if (m === 'acc') return `${(v * 100).toFixed(1)}`
  if (m === 'cpm') return `${Math.round(v)}`
  return v.toFixed(1)
}
const unitOf = (m: Metric) => ({ minutes: 'phút', acc: '%', cpm: 'chữ/phút', exam: '/10' })[m]
const showUnitCol = computed(() => scope.value === 'company' || scope.value === 'all')
const nameOf = (r: Row) => r.full_name || 'Ẩn danh'
const medal = ['text-amber-500', 'text-slate-400', 'text-orange-700']
const podiumOrder = computed(() => { const p = podium.value; return p.length === 3 ? [p[1]!, p[0]!, p[2]!] : p })

// Người tự học: bật/tắt hiện tên
const optIn = computed(() => !!auth.profile.value?.leaderboard_opt_in)
const savingOpt = ref(false)
async function toggleOptIn() {
  savingOpt.value = true
  try { await auth.updateProfile({ leaderboard_opt_in: !optIn.value }); push(optIn.value ? 'Tên của bạn sẽ hiện trên bảng xếp hạng.' : 'Đã ẩn tên khỏi bảng xếp hạng.', 'ok'); await refresh() } catch (e) { push((e as Error).message, 'error') } finally { savingOpt.value = false }
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <!-- Bộ lọc -->
    <div class="flex flex-wrap items-center gap-3">
      <Segmented v-if="scopeOptions.length > 1" v-model="scope" :options="scopeOptions" />
      <Select v-if="needsUnit" v-model="unit" :options="unitOptions" class="w-64 max-w-full" />
      <Segmented v-model="days" :options="[{ value: '7', label: '7 ngày' }, { value: '30', label: '30 ngày' }, { value: '90', label: '90 ngày' }]" />
      <Button variant="outline" size="sm" class="ml-auto" :disabled="loading" @click="refresh"><RefreshCw :class="loading ? 'animate-spin' : ''" />Làm mới</Button>
    </div>

    <div v-if="scope === 'independent' && role === 'independent'" class="flex flex-wrap items-center gap-3 rounded-xl border border-dashed bg-card p-4 text-sm">
      <div class="min-w-0 flex-1"><b>{{ optIn ? 'Tên của bạn đang hiện trên bảng xếp hạng.' : 'Tên của bạn đang ẩn.' }}</b> <span class="text-muted-foreground">{{ optIn ? 'Người tự học khác thấy họ tên và số liệu tổng hợp của bạn.' : 'Chỉ bạn thấy vị trí của mình. Bật để cùng thi đua với người tự học khác.' }}</span></div>
      <Button size="sm" :variant="optIn ? 'outline' : 'default'" :disabled="savingOpt" @click="toggleOptIn">{{ optIn ? 'Ẩn tên của tôi' : 'Hiện tên của tôi' }}</Button>
    </div>

    <!-- Tiêu chí -->
    <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <button v-for="t in metricTabs" :key="t.value" type="button" class="flex items-center gap-3 rounded-xl border p-3 text-left transition-colors"
        :class="metric === t.value ? 'border-primary bg-primary/5 ring-1 ring-primary/30' : 'bg-card hover:border-primary/40'" @click="metric = t.value">
        <span class="grid size-9 shrink-0 place-items-center rounded-lg" :class="metric === t.value ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'"><component :is="t.icon" class="size-4" /></span>
        <span class="min-w-0"><span class="block text-sm font-semibold">{{ t.label }}</span><span class="block truncate text-[11px] text-muted-foreground">{{ t.hint }}</span></span>
      </button>
    </div>

    <p v-if="error" class="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{{ error }}</p>

    <!-- Hạng của tôi -->
    <div v-if="mine" class="flex flex-wrap items-center gap-4 rounded-xl border border-primary/40 bg-primary/5 p-4">
      <AccountAvatar class="size-11" />
      <div class="min-w-0 flex-1">
        <div class="text-xs font-medium uppercase tracking-wide text-primary">Hạng của bạn</div>
        <div class="text-sm text-muted-foreground"><template v-if="mine.place">Đứng <b class="text-foreground">#{{ mine.place }}</b> / {{ rankedCount }} người</template><template v-else>Chưa đủ điều kiện xếp hạng ở tiêu chí này — luyện thêm nhé!</template></div>
      </div>
      <div class="text-right"><span class="font-mono text-2xl font-semibold">{{ fmt(mine.v) }}</span><span class="ml-1 text-xs text-muted-foreground">{{ mine.v == null ? '' : unitOf(metric) }}</span></div>
    </div>

    <!-- Bục vinh quang -->
    <div v-if="podium.length" class="grid items-end gap-3" :class="podium.length === 3 ? 'grid-cols-3' : podium.length === 2 ? 'grid-cols-2' : 'grid-cols-1 sm:max-w-sm'">
      <div v-for="x in podiumOrder" :key="x.r.user_id" class="flex flex-col items-center gap-2 rounded-2xl border bg-card px-3 text-center"
        :class="[x.place === 1 ? 'pb-6 pt-7 border-amber-400/60 bg-gradient-to-b from-amber-400/10 to-card' : 'pb-5 pt-5', x.r.is_me ? 'ring-2 ring-primary/50' : '']">
        <div class="relative">
          <AccountAvatar :class="x.place === 1 ? 'size-16' : 'size-12'" />
          <Crown v-if="x.place === 1" class="absolute -top-4 left-1/2 size-6 -translate-x-1/2 fill-amber-400 text-amber-500" />
        </div>
        <div class="flex items-center gap-1 text-xs font-bold" :class="medal[(x.place ?? 1) - 1]"><Medal class="size-4" />Hạng {{ x.place }}</div>
        <div class="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-5">{{ nameOf(x.r) }}<span v-if="x.r.is_me" class="text-primary"> (bạn)</span></div>
        <div><span class="font-mono text-xl font-semibold">{{ fmt(x.v) }}</span><span class="ml-1 text-xs text-muted-foreground">{{ unitOf(metric) }}</span></div>
      </div>
    </div>

    <!-- Bảng đầy đủ -->
    <Card class="table-card">
      <div class="table-scroll">
        <table class="data-table min-w-[720px]">
          <thead>
            <tr>
              <th class="w-16">Hạng</th><th>Họ tên</th><th v-if="showUnitCol">Trung đội</th>
              <th class="num">{{ metricTabs.find(t => t.value === metric)?.label }}</th>
              <th class="num">Phút luyện</th><th class="num">Ngày luyện</th><th class="num">Chính xác</th><th class="num">Tốc độ</th>
              <th v-if="scope !== 'independent'" class="num">Điểm KT</th>
            </tr>
          </thead>
          <tbody>
            <TableSkeleton v-if="pending" :cols="showUnitCol ? 9 : 8" />
            <template v-else>
              <tr v-for="x in pageRows" :key="x.r.user_id" :class="x.r.is_me ? 'is-selected' : ''">
                <td>
                  <span v-if="x.place && x.place <= 3" class="inline-flex items-center gap-1 font-mono font-bold" :class="medal[x.place - 1]"><Trophy class="size-4" />{{ x.place }}</span>
                  <span v-else-if="x.place" class="font-mono text-muted-foreground">{{ x.place }}</span>
                  <span v-else class="text-muted-foreground">—</span>
                </td>
                <td><span class="font-medium">{{ nameOf(x.r) }}</span><span v-if="x.r.is_me" class="ml-1.5 rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">BẠN</span></td>
                <td v-if="showUnitCol" class="text-muted-foreground">{{ x.r.unit_name }}</td>
                <td class="num font-semibold">{{ fmt(x.v) }}<small v-if="x.v != null" class="ml-1 font-sans font-normal text-muted-foreground">{{ unitOf(metric) }}</small></td>
                <td class="num">{{ Math.round(x.r.minutes) }}</td>
                <td class="num">{{ x.r.active_days }}</td>
                <td class="num">{{ x.r.acc == null ? '—' : `${Math.round(x.r.acc * 100)}%` }}</td>
                <td class="num">{{ x.r.best_cpm == null ? '—' : Math.round(x.r.best_cpm) }}</td>
                <td v-if="scope !== 'independent'" class="num">{{ x.r.exam_count ? x.r.exam_avg?.toFixed(1) : '—' }}</td>
              </tr>
              <tr v-if="!ranked.length" class="empty"><td :colspan="9">{{ needsUnit && !unitOptions.length ? 'Chưa có đơn vị.' : 'Chưa có ai trong phạm vi này.' }}</td></tr>
            </template>
          </tbody>
        </table>
      </div>
      <TablePager v-model:page="page" v-model:size="pageSize" :total="pageTotal" :page-count="pageCount" unit="người" />
    </Card>
    <p class="m-0 text-xs text-muted-foreground">Số liệu tổng hợp từ các buổi luyện đã đồng bộ lên máy chủ trong {{ days }} ngày gần nhất. Cùng giá trị thì cùng hạng; người chưa đủ điều kiện ở tiêu chí đang chọn xếp cuối, không có hạng.</p>
  </div>
</template>
