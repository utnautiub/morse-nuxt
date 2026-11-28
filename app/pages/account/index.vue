<script setup lang="ts">
import { ArrowRight, ChartLine, Check, ClipboardCheck, History, Radar, Trophy, Users, X, Clock3, Cloud, CloudOff, Flame, Gauge, KeyRound, LayoutDashboard, Lock, LogOut, ShieldAlert, Sparkles, Target, Trash2, UserRound } from '@lucide/vue'
import { PASSWORD_MIN, ROLE_LABEL } from '~/types/account'
import { gradeLabel } from '~/config/grading'

useHead({ title: 'Tài khoản của tôi' })
const auth = useAuth()
const route = useRoute()
const { push } = useToast()
const dialog = useSystemDialog()
const sync = useSyncStatus()
const assignments = useExamAssignments()
const sessions = useSessionsStore()

const p = computed(() => auth.profile.value)
const forced = computed(() => !!p.value?.must_change_password)
const form = ref({ full_name: '' })
watch(p, (v) => { if (v) form.value = { full_name: v.full_name } }, { immediate: true })
const pw = ref({ current: '', next: '', again: '' })
const busy = ref('')
const tab = ref(forced.value || route.query.force ? 'security' : 'profile')
watch(forced, (v) => { if (v) tab.value = 'security' })

watch(() => auth.ready.value && !auth.loggedIn.value, (out) => { if (out) void navigateTo('/login?redirect=/account') }, { immediate: true })

// ---- Bài kiểm tra (học viên) ----
interface DoneRow { id: string; status: string; score: number | null; grade: string | null; submitted_at: string | null; exam: { title: string; mode: string; speed: number } | null }
const history = ref<DoneRow[]>([])
async function loadHistory() {
  const sb = useSupabase()
  if (!sb || p.value?.role !== 'student') return
  await assignments.refresh()
  const { data } = await sb.from('exam_assignments').select('id, status, score, grade, submitted_at, exam:exams(title, mode, speed)')
    .eq('user_id', p.value.id).eq('status', 'submitted').order('submitted_at', { ascending: false }).limit(100)
  history.value = (data || []) as unknown as DoneRow[]
}
watch(() => p.value?.id, () => { void loadHistory() }, { immediate: true })
// Xem lại chi tiết bài đã làm
const resultId = ref<string | null>(null)
const resultOpen = ref(false)
const showAllExams = ref(false)
function openResult(id: string) { resultId.value = id; resultOpen.value = true }
const examAvg = computed(() => history.value.length ? history.value.reduce((t, h) => t + Number(h.score || 0), 0) / history.value.length : null)

// ---- Tổng quan luyện tập (tính từ dữ liệu đã đồng bộ về máy) ----
const all = computed(() => sessions.all)
const streak = computed(() => sessions.streak)
const DAY = 864e5
function windowStats(from: number, to: number) {
  const list = all.value.filter(s => s.ts >= from && s.ts < to)
  const n = list.reduce((t, s) => t + (s.n || 0), 0)
  const ok = list.reduce((t, s) => t + (s.acc || 0) * (s.n || 0), 0)
  return { count: list.length, min: Math.round(list.reduce((t, s) => t + (s.sec || 0), 0) / 60), acc: n ? ok / n : null }
}
const now = Date.now()
const thisWeek = computed(() => windowStats(now - 7 * DAY, now + DAY))
const lastWeek = computed(() => windowStats(now - 14 * DAY, now - 7 * DAY))
const accDelta = computed(() => thisWeek.value.acc != null && lastWeek.value.acc != null ? Math.round((thisWeek.value.acc - lastWeek.value.acc) * 100) : null)
const minDelta = computed(() => thisWeek.value.min - lastWeek.value.min)
const bestCpm = computed(() => Math.max(0, ...all.value.filter(s => s.ts >= now - 30 * DAY && (s.acc || 0) >= 0.9).map(s => Math.round(s.cpm || 0))))
const lastCpm = computed(() => { const v = all.value.find(s => s.cpm)?.cpm; return v ? Math.round(v) : null })

const CHARS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ...'0123456789']
const table = computed(() => sessions.table)
const charState = (c: string) => {
  const e = table.value[c]
  if (!e || e.raw < 3) return 'new'
  return e.acc >= 0.9 ? 'good' : e.acc >= 0.75 ? 'mid' : 'weak'
}
const mastered = computed(() => CHARS.filter(c => charState(c) === 'good').length)
const weak = computed(() => Object.entries(table.value).filter(([, e]) => e.raw >= 3 && e.acc < 0.9).sort((a, b) => a[1].acc - b[1].acc).slice(0, 10))

// ---- Hồ sơ ----
const greeting = computed(() => { const h = new Date().getHours(); return h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối' })

async function saveProfile() {
  busy.value = 'profile'
  try { await auth.updateProfile({ full_name: form.value.full_name.trim() }); push('Đã lưu hồ sơ.', 'ok') } catch (e) { push((e as Error).message, 'error') } finally { busy.value = '' }
}
async function changePassword() {
  if (pw.value.next.length < PASSWORD_MIN) return push(`Mật khẩu mới tối thiểu ${PASSWORD_MIN} ký tự.`, 'warn')
  if (pw.value.next !== pw.value.again) return push('Mật khẩu nhập lại không khớp.', 'warn')
  if (pw.value.next === pw.value.current) return push('Mật khẩu mới phải khác mật khẩu hiện tại.', 'warn')
  const wasForced = forced.value
  busy.value = 'pw'
  try {
    await auth.changePassword(pw.value.current, pw.value.next)
    pw.value = { current: '', next: '', again: '' }
    push(wasForced ? 'Đã đổi mật khẩu. Bạn có thể sử dụng hệ thống.' : 'Đã đổi mật khẩu.', 'ok')
    if (wasForced || route.query.force) await navigateTo(auth.isManager.value ? MANAGER_HOME : '/')
  } catch (e) { push((e as Error).message, 'error') } finally { busy.value = '' }
}
async function logout() {
  busy.value = 'logout'
  try { if (await auth.logout()) { push('Đã đăng xuất. Dữ liệu cá nhân đã được xóa khỏi máy này.', 'ok'); await navigateTo('/') } } finally { busy.value = '' }
}
async function deleteAccount() {
  const name = await dialog.prompt({
    title: 'Xóa vĩnh viễn tài khoản?',
    description: 'Toàn bộ lịch sử luyện tập trên máy chủ sẽ bị xóa và không thể khôi phục. Nhập tên đăng nhập để xác nhận.',
    inputLabel: 'Tên đăng nhập', confirmText: 'Xóa tài khoản', destructive: true,
  })
  if (!name) return
  try {
    await authFetch('/api/me/delete', { confirm: name.trim() })
    await auth.logout()
    push('Đã xóa tài khoản.', 'ok')
    await navigateTo('/')
  } catch (e) { push((e as Error).message, 'error') }
}
const fmt = (v: string | number | null) => v ? new Date(v).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : ''
const pct = (x: number | null | undefined) => x == null ? '—' : `${Math.round(x * 100)}%`
const syncInfo = computed(() => ({
  off: { label: 'Chưa bật đồng bộ', ok: false }, idle: { label: 'Sẵn sàng đồng bộ', ok: true }, offline: { label: 'Mất mạng, sẽ gửi sau', ok: false },
  syncing: { label: 'Đang đồng bộ…', ok: true }, ok: { label: 'Đã đồng bộ', ok: true }, error: { label: 'Lỗi đồng bộ', ok: false },
})[sync.value.state])
// Kiểm tra trực tiếp các điều kiện mật khẩu (màn hình bắt buộc đổi mật khẩu).
const pwRules = computed(() => [
  { ok: pw.value.next.length >= PASSWORD_MIN, label: `Ít nhất ${PASSWORD_MIN} ký tự` },
  { ok: !!pw.value.next && pw.value.next !== pw.value.current, label: 'Khác mật khẩu tạm' },
  { ok: !!pw.value.again && pw.value.next === pw.value.again, label: 'Hai lần nhập khớp nhau' },
])
const manageLinks = computed(() => [
  { to: '/manage/overview', icon: LayoutDashboard, title: 'Tổng quan đơn vị', desc: 'Xu hướng, ai cần chú ý, kết quả kiểm tra', show: true },
  { to: '/manage', icon: Radar, title: 'Theo dõi học viên', desc: 'Ai đang học, học gì, ký tự yếu', show: true },
  { to: '/manage/exams', icon: ClipboardCheck, title: p.value?.role === 'admin' ? 'Kết quả kiểm tra' : 'Giao bài kiểm tra', desc: p.value?.role === 'admin' ? 'Điểm kiểm tra các đại đội' : 'Giao bài, xem điểm trực tiếp', show: true },
  { to: '/manage/accounts', icon: Users, title: p.value?.role === 'platoon' ? 'Tài khoản học viên' : 'Đơn vị & tài khoản', desc: p.value?.role === 'admin' ? 'Lập đại đội, cấp tài khoản cán bộ đại đội' : p.value?.role === 'company' ? 'Lập trung đội, cấp tài khoản cán bộ và học viên' : 'Tạo, nhập Excel, đặt lại mật khẩu', show: true },
  { to: '/manage/leaderboard', icon: Trophy, title: 'Bảng xếp hạng', desc: 'Thi đua giữa các học viên', show: p.value?.role !== 'admin' },
  { to: '/manage/audit', icon: History, title: 'Nhật ký thao tác', desc: 'Ai đã làm gì, khi nào', show: true },
].filter(l => l.show))
const settingTabs = computed(() => [
  { value: 'profile', label: 'Hồ sơ' },
  { value: 'security', label: 'Mật khẩu' },
  { value: 'data', label: 'Dữ liệu & thiết bị' },
])
</script>

<template>
  <!-- Bắt buộc đổi mật khẩu: chỉ hiện đúng một việc cần làm -->
  <div v-if="p && forced" class="mx-auto w-full max-w-lg py-4 sm:py-8">
    <div class="overflow-hidden rounded-2xl border border-amber-500/50 bg-card shadow-sm">
      <div class="flex gap-4 border-b border-amber-500/30 bg-amber-500/10 px-8 py-6 max-sm:px-5">
        <span class="grid size-12 shrink-0 place-items-center rounded-full bg-amber-500 text-white"><ShieldAlert class="size-6" /></span>
        <div>
          <div class="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400">Bước bắt buộc</div>
          <h1 class="mt-1 text-2xl font-semibold leading-tight tracking-[-0.035em]">Đổi mật khẩu để tiếp tục</h1>
          <p class="mb-0 mt-2 text-sm leading-6 text-muted-foreground">Tài khoản <b class="font-mono text-foreground">{{ p.username }}</b> đang dùng <b class="text-foreground">mật khẩu tạm</b> được cấp khi tạo tài khoản. Bạn <b class="text-foreground">phải đặt mật khẩu mới</b> thì mới sử dụng được hệ thống.</p>
        </div>
      </div>
      <form class="flex flex-col gap-4 px-8 py-6 max-sm:px-5" @submit.prevent="changePassword">
        <Field label="Mật khẩu tạm (đang dùng)"><AccountPasswordInput v-model="pw.current" autocomplete="current-password" required autofocus /></Field>
        <Field label="Mật khẩu mới"><AccountPasswordInput v-model="pw.next" autocomplete="new-password" required /></Field>
        <AccountPasswordStrength :value="pw.next" class="-mt-2" />
        <Field label="Nhập lại mật khẩu mới"><AccountPasswordInput v-model="pw.again" autocomplete="new-password" required /></Field>
        <ul class="m-0 grid list-none gap-1.5 rounded-lg bg-muted/50 p-3 text-xs">
          <li v-for="r in pwRules" :key="r.label" class="flex items-center gap-2" :class="r.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'">
            <component :is="r.ok ? Check : X" class="size-3.5" />{{ r.label }}
          </li>
        </ul>
        <Button type="submit" class="h-11" :disabled="busy === 'pw' || !pwRules.every(r => r.ok)"><KeyRound />{{ busy === 'pw' ? 'Đang lưu…' : 'Đổi mật khẩu và tiếp tục' }}</Button>
        <p class="m-0 text-center text-xs text-muted-foreground">Không phải tài khoản của bạn? <button type="button" class="font-medium text-primary hover:underline" @click="logout">Đăng xuất</button></p>
      </form>
    </div>
  </div>

  <div v-else-if="p" class="mx-auto flex w-full max-w-6xl flex-col gap-5">
    <!-- Thẻ hồ sơ -->
    <section class="flex flex-wrap items-center gap-x-5 gap-y-4 rounded-2xl border bg-card p-6 max-sm:p-4">
      <AccountAvatar class="size-20 max-sm:size-16" :title="p.full_name || p.username" />
      <div class="min-w-0 flex-1">
        <div class="text-xs text-muted-foreground">{{ greeting }},</div>
        <h1 class="mt-0.5 truncate text-2xl font-semibold tracking-[-0.04em]">{{ p.full_name || p.username }}</h1>
        <div class="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
          <Badge>{{ ROLE_LABEL[p.role] }}</Badge>
          <Badge v-if="p.unit_id" variant="outline">{{ auth.unitName(p.unit_id) }}</Badge>
          <span class="font-mono text-muted-foreground">@{{ p.username }}</span>
          <span class="text-border max-sm:hidden">|</span>
          <span class="inline-flex items-center gap-1 text-muted-foreground" :title="sync.error || ''">
            <component :is="syncInfo.ok ? Cloud : CloudOff" class="size-3.5" :class="syncInfo.ok ? 'text-emerald-600' : 'text-amber-600'" />{{ syncInfo.label }}<template v-if="sync.pending"> · {{ sync.pending }} chờ gửi</template>
          </span>
        </div>
      </div>
      <div class="flex flex-wrap gap-2 max-sm:w-full">
        <Button variant="outline" size="sm" :disabled="busy === 'logout'" @click="logout"><LogOut />Đăng xuất</Button>
      </div>
    </section>


    <!-- Bài kiểm tra đang chờ -->
    <div v-for="a in assignments.pending.value" :key="a.id" class="flex flex-wrap items-center gap-4 rounded-xl border border-primary/40 bg-primary/5 p-4">
      <span class="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground"><ClipboardCheck class="size-5" /></span>
      <div class="min-w-0 flex-1"><div class="text-xs font-medium uppercase tracking-wide text-primary">Bài kiểm tra được giao</div><div class="font-semibold">{{ a.exam?.title }}</div><div class="text-xs text-muted-foreground">{{ a.exam?.speed }} chữ/phút · giao lúc {{ fmt(a.created_at) }}</div></div>
      <NuxtLink :to="{ path: `/exam/${a.exam?.mode}`, query: { assignment: a.id } }" class="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground no-underline">{{ a.status === 'started' ? 'Làm tiếp' : 'Làm bài ngay' }}<ArrowRight class="size-4" /></NuxtLink>
    </div>

    <!-- Cán bộ / quản trị: lối vào công việc quản lý thay cho số liệu học tập -->
    <Card v-if="auth.isManager.value">
      <CardHeader><CardTitle class="flex items-center gap-2"><LayoutDashboard class="size-5" />Công việc quản lý</CardTitle><CardDescription>{{ p.unit_id ? `Phạm vi: ${auth.unitName(p.unit_id)}` : 'Phạm vi: toàn hệ thống' }}</CardDescription></CardHeader>
      <CardContent class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <NuxtLink v-for="l in manageLinks" :key="l.title" :to="l.to" class="group flex flex-col gap-2 rounded-xl border p-4 text-foreground no-underline transition-colors hover:border-primary/50 hover:bg-primary/5">
          <span class="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary"><component :is="l.icon" class="size-5" /></span>
          <span class="font-semibold">{{ l.title }}</span>
          <span class="text-xs leading-5 text-muted-foreground">{{ l.desc }}</span>
        </NuxtLink>
      </CardContent>
      <p class="mx-5 mb-5 mt-0 rounded-lg bg-muted/60 p-3 text-xs leading-5 text-muted-foreground max-sm:mx-4">
        Tài khoản cán bộ chỉ dùng để quản lý nên không có mục luyện tập. Muốn tự luyện Morse, hãy <b class="text-foreground">đăng xuất và đăng ký một tài khoản người dùng riêng</b>, để số liệu học tập không lẫn với công việc quản lý.
      </p>
    </Card>

    <ProgressUnitTarget v-if="!auth.isManager.value" />

    <!-- Chỉ số chính (người học) -->
    <div v-if="!auth.isManager.value" class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <ProgressTile :icon="Flame" hot label="Chuỗi ngày luyện" :value="streak.current" unit="ngày" :sub="`Dài nhất ${streak.best} ngày${streak.today ? ' · hôm nay ✓' : ''}`" />
      <ProgressTile :icon="Clock3" label="Thời gian 7 ngày" :value="thisWeek.min" unit="phút" :sub="`${minDelta >= 0 ? '+' : ''}${minDelta} phút so với tuần trước`" />
      <ProgressTile :icon="Target" label="Độ chính xác 7 ngày" :value="pct(thisWeek.acc)" :sub="accDelta == null ? `${thisWeek.count} buổi trong tuần` : `${accDelta >= 0 ? '+' : ''}${accDelta} điểm % so với tuần trước`" />
      <ProgressTile :icon="Gauge" label="Tốc độ tốt nhất (30 ngày)" :value="bestCpm || '—'" unit="chữ/phút" :sub="lastCpm ? `Buổi gần nhất ${lastCpm} chữ/phút` : 'Tính khi đạt ≥ 90%'" />
    </div>

    <div v-if="!auth.isManager.value" class="grid items-start gap-4" :class="p.role === 'student' ? 'lg:grid-cols-2' : ''">
      <Card v-if="p.role === 'student'">
        <CardHeader class="flex-row items-start justify-between gap-3">
          <div><CardTitle class="flex items-center gap-2"><ClipboardCheck class="size-5" />Kết quả kiểm tra</CardTitle><CardDescription>Bài do cán bộ giao, điểm do máy chủ chấm.</CardDescription></div>
          <div v-if="examAvg != null" class="shrink-0 text-right text-xs text-muted-foreground">Điểm TB<br><b class="font-mono text-xl text-foreground">{{ examAvg.toFixed(1) }}</b></div>
        </CardHeader>
        <CardContent class="flex flex-col gap-2">
          <button v-for="h in (showAllExams ? history : history.slice(0, 6))" :key="h.id" type="button" class="group flex w-full items-center justify-between gap-3 rounded-lg border p-3 text-left text-sm transition-colors hover:border-primary/40 hover:bg-muted/40" :aria-label="`Xem chi tiết ${h.exam?.title}`" @click="openResult(h.id)">
            <div class="min-w-0"><div class="truncate font-medium">{{ h.exam?.title }}</div><div class="text-xs text-muted-foreground">Nộp lúc {{ fmt(h.submitted_at) }} · <span class="text-primary group-hover:underline">Xem chi tiết</span></div></div>
            <div class="shrink-0 text-right"><span class="font-mono text-lg font-semibold">{{ Number(h.score ?? 0).toFixed(1) }}</span><span class="text-muted-foreground">/10</span><div class="text-xs text-muted-foreground">{{ gradeLabel(h.grade) }}</div></div>
          </button>
          <p v-if="!history.length" class="py-4 text-center text-sm text-muted-foreground">Chưa có bài kiểm tra nào đã nộp.</p>
          <Button v-if="history.length > 6" variant="ghost" size="sm" class="self-center" @click="showAllExams = !showAllExams">{{ showAllExams ? 'Thu gọn' : `Xem tất cả ${history.length} bài` }}</Button>
          <ExamResultDialog v-model:open="resultOpen" :assignment-id="resultId" />
        </CardContent>
      </Card>

      <!-- Lối sang trang Tiến bộ (nơi duy nhất có thống kê chi tiết) -->
      <Card>
        <CardHeader class="flex-row items-start justify-between gap-3">
          <div><CardTitle class="flex items-center gap-2"><ChartLine class="size-5" />Tiến bộ của tôi</CardTitle><CardDescription>Biểu đồ, lịch hoạt động, bảng ký tự và lịch sử đầy đủ nằm ở trang Tiến bộ.</CardDescription></div>
          <div class="shrink-0 text-right text-xs text-muted-foreground">Thành thạo<br><b class="font-mono text-xl text-foreground">{{ mastered }}</b>/36</div>
        </CardHeader>
        <CardContent class="flex flex-col gap-4">
          <div>
            <div class="mb-2 text-xs font-medium text-muted-foreground">Ký tự cần luyện thêm</div>
            <div v-if="weak.length" class="flex flex-wrap gap-1.5">
              <span v-for="[c, e] in weak" :key="c" class="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-sm font-semibold" :class="e.acc >= 0.75 ? 'border-amber-500/40 bg-amber-400/15' : 'border-red-500/40 bg-red-500/10'">{{ c }}<small class="font-normal text-muted-foreground">{{ pct(e.acc) }}</small></span>
            </div>
            <p v-else class="m-0 text-sm text-muted-foreground">{{ all.length ? 'Không có ký tự nào dưới 90%. Rất tốt!' : 'Chưa có buổi luyện nào.' }}</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <NuxtLink to="/progress" class="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground no-underline hover:opacity-90">Xem trang Tiến bộ<ArrowRight class="size-4" /></NuxtLink>
            <NuxtLink v-if="weak.length" to="/train/adaptive" class="inline-flex h-9 items-center gap-2 rounded-md border px-3.5 text-xs font-medium no-underline hover:bg-muted"><Sparkles class="size-4 text-primary" />Luyện ký tự yếu</NuxtLink>
            <NuxtLink v-else-if="!all.length" to="/train/koch" class="inline-flex h-9 items-center gap-2 rounded-md border px-3.5 text-xs font-medium no-underline hover:bg-muted">Bắt đầu luyện</NuxtLink>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- Cài đặt tài khoản -->
    <Card id="settings" :class="forced ? 'border-amber-500/60' : ''">
      <CardHeader><CardTitle class="flex items-center gap-2"><UserRound class="size-5" />Cài đặt tài khoản</CardTitle></CardHeader>
      <CardContent>
        <Tabs v-model="tab" :tabs="settingTabs">
          <form v-if="tab === 'profile'" class="flex max-w-2xl flex-col gap-5" @submit.prevent="saveProfile">
            <Field label="Họ và tên"><div class="flex flex-wrap gap-2"><Input v-model="form.full_name" maxlength="80" class="min-w-0 flex-1 basis-60" /><Button type="submit" :disabled="busy === 'profile' || !form.full_name.trim() || form.full_name.trim() === p.full_name">Lưu</Button></div></Field>
            <!-- Thông tin do hệ thống / cấp trên quản lý: hiện dạng chữ, không phải ô nhập bị khóa -->
            <dl class="m-0 grid gap-x-6 gap-y-3 rounded-xl border bg-muted/25 p-4 text-sm sm:grid-cols-2">
              <div class="min-w-0"><dt class="text-xs text-muted-foreground">Tên đăng nhập</dt><dd class="m-0 mt-0.5 flex items-center gap-1.5 font-mono font-medium"><Lock class="size-3.5 shrink-0 text-muted-foreground" /><span class="truncate">{{ p.username }}</span></dd></div>
              <div class="min-w-0"><dt class="text-xs text-muted-foreground">Vai trò</dt><dd class="m-0 mt-0.5 font-medium">{{ ROLE_LABEL[p.role] }}</dd></div>
              <div v-if="p.unit_id" class="min-w-0 sm:col-span-2"><dt class="text-xs text-muted-foreground">Đơn vị</dt><dd class="m-0 mt-0.5 font-medium">{{ auth.unitName(p.unit_id) }}</dd></div>
              <p class="m-0 text-xs leading-5 text-muted-foreground sm:col-span-2">{{ p.role === 'independent' ? 'Tài khoản tự do: không thuộc đơn vị nào, dữ liệu chỉ mình bạn xem.' : p.role === 'admin' ? 'Tên đăng nhập và vai trò không đổi được.' : 'Tên đăng nhập không đổi được; đơn vị và vai trò do cán bộ cấp trên phân công.' }}</p>
            </dl>
          </form>

          <form v-else-if="tab === 'security'" class="flex max-w-md flex-col gap-4" @submit.prevent="changePassword">
            <Field label="Mật khẩu hiện tại"><AccountPasswordInput v-model="pw.current" autocomplete="current-password" required /></Field>
            <Field :label="`Mật khẩu mới (≥ ${PASSWORD_MIN})`"><AccountPasswordInput v-model="pw.next" autocomplete="new-password" required /></Field>
            <Field label="Nhập lại"><AccountPasswordInput v-model="pw.again" autocomplete="new-password" required /></Field>
            <div><Button type="submit" :disabled="busy === 'pw'"><KeyRound />Đổi mật khẩu</Button></div>
          </form>

          <div v-else class="flex max-w-2xl flex-col gap-4 text-sm">
            <p class="m-0 leading-6 text-muted-foreground">Lịch sử luyện tập được lưu theo tài khoản trên máy chủ, đăng nhập máy nào cũng thấy. Khi đăng xuất, ứng dụng gửi nốt dữ liệu rồi xóa dữ liệu cá nhân khỏi máy này. <b class="text-foreground">Trên máy dùng chung, luôn đăng xuất sau khi học.</b></p>
            <div class="flex flex-wrap gap-2">
              <Button variant="outline" :disabled="busy === 'logout'" @click="logout"><LogOut />Đăng xuất khỏi máy này</Button>
              <Button v-if="p.role === 'independent'" variant="ghost" class="text-destructive" @click="deleteAccount"><Trash2 />Xóa tài khoản</Button>
            </div>
          </div>
        </Tabs>
      </CardContent>
    </Card>
  </div>
</template>
