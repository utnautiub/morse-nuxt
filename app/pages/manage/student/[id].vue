<script setup lang="ts">
import { ArrowLeft, KeyRound, Lock, LockOpen } from '@lucide/vue'
import type { ExamAssignment, PresenceRow, Profile } from '~/types/account'
import type { Session } from '~/types'
import { charTable, confusions, dailySeries, streakInfo } from '~/utils/stats'
import { modeLabel } from '~/utils/stats/labels'
import { gradeLabel } from '~/config/grading'

useHead({ title: 'Hồ sơ học viên' })
const route = useRoute()
const m = useManage()
const dialog = useSystemDialog()
const { push } = useToast()
const id = computed(() => String(route.params.id))

const p = ref<Profile | null>(null)
const presence = ref<PresenceRow | undefined>()
const list = ref<Session[]>([])
const exams = ref<(ExamAssignment & { exam: { title: string; speed: number; mode: string } | null })[]>([])
const notFound = ref(false)

// Có bộ nhớ đệm theo học viên: mở lại hồ sơ đã xem hiện ngay, tải mới ở nền.
const { data: bundle, pending } = useCached(() => `student:${id.value}`, async () => {
  const sb = useSupabase()
  if (!sb) return null
  const { data } = await sb.from('profiles').select('*').eq('id', id.value).maybeSingle<Profile>()
  if (!data) return { profile: null }
  const [pr, ss, ex] = await Promise.all([
    m.presence([id.value]),
    m.sessions([id.value], 90),
    sb.from('exam_assignments').select('*, exam:exams(title, speed, mode)').eq('user_id', id.value).order('created_at', { ascending: false }).limit(30),
  ])
  return { profile: data, presence: pr[id.value], list: ss[id.value] || [], exams: (ex.data || []) as typeof exams.value }
})
watch(bundle, (b) => {
  if (!b) return
  notFound.value = !b.profile
  p.value = b.profile
  presence.value = b.presence
  list.value = b.list || []
  exams.value = b.exams || []
}, { immediate: true })

const table = computed(() => charTable(list.value))
// Phân trang bảng (dùng chung TablePager)
const { rows: pageRows, page, size: pageSize, total: pageTotal, pageCount } = usePaged(list, { key: 'student-history' })
const resultId = ref<string | null>(null)
const resultOpen = ref(false)
function openResult(id: string) { resultId.value = id; resultOpen.value = true }
const weak = computed(() => Object.entries(table.value).filter(([, e]) => e.raw >= 3).sort((a, b) => a[1].acc - b[1].acc).slice(0, 10))
const conf = computed(() => confusions(list.value))
const series = computed(() => dailySeries(list.value, 30))
const streak = computed(() => streakInfo(list.value))
const live = computed(() => liveState(presence.value))
const week = computed(() => list.value.filter(s => s.ts >= Date.now() - 7 * 864e5))
const weekMin = computed(() => Math.round(week.value.reduce((t, s) => t + (s.sec || 0), 0) / 60))
const canManage = computed(() => m.canAct.value && p.value?.role === 'student')

async function resetPassword() {
  if (!p.value || !(await dialog.confirm({ title: `Đặt lại mật khẩu cho ${p.value.full_name}?`, description: 'Hệ thống tạo mật khẩu mới; học viên phải đổi mật khẩu ở lần đăng nhập tiếp theo.', confirmText: 'Đặt lại' }))) return
  try {
    const out = await authFetch<{ username: string; password: string }>('/api/manage/users/update', { id: p.value.id, action: 'reset-password' })
    await dialog.alert({ title: 'Mật khẩu mới', description: `Tên đăng nhập: ${out.username}\nMật khẩu: ${out.password}\n\nGhi lại và đưa cho học viên. Mật khẩu này chỉ hiện một lần.` })
  } catch (e) { push((e as Error).message, 'error') }
}
async function toggleLock() {
  if (!p.value) return
  const lock = !p.value.disabled
  if (lock && !(await dialog.confirm({ title: `Khóa tài khoản ${p.value.full_name}?`, description: 'Học viên sẽ không đăng nhập được cho đến khi mở khóa.', confirmText: 'Khóa', destructive: true }))) return
  try { await authFetch('/api/manage/users/update', { id: p.value.id, disabled: lock }); p.value = { ...p.value, disabled: lock }; push(lock ? 'Đã khóa.' : 'Đã mở khóa.', 'ok') } catch (e) { push((e as Error).message, 'error') }
}
const pct = (x: number | null | undefined) => x == null ? '—' : `${Math.round(Number(x) * 100)}%`
const fmt = (ts: number | string | null) => ts ? new Date(ts).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : ''
</script>

<template>
  <ManageShell :title="p ? (p.full_name || p.username) : 'Hồ sơ học viên'" :desc="p ? `${m.platoonLabel(p.unit_id)} · ${p.username}` : ''">
    <template #actions>
      <NuxtLink :to="{ path: '/manage', query: p?.unit_id ? { unit: p.unit_id } : {} }" class="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-medium no-underline hover:bg-muted"><ArrowLeft class="size-3.5" />Danh sách</NuxtLink>
      <template v-if="canManage">
        <Button size="sm" variant="outline" @click="resetPassword"><KeyRound />Đặt lại mật khẩu</Button>
        <Button size="sm" variant="outline" @click="toggleLock"><component :is="p?.disabled ? LockOpen : Lock" />{{ p?.disabled ? 'Mở khóa' : 'Khóa' }}</Button>
      </template>
    </template>

    <p v-if="notFound" class="text-sm text-muted-foreground">Không tìm thấy học viên hoặc bạn không có quyền xem.</p>
    <template v-else-if="p">
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div class="col-span-2 rounded-lg border bg-card p-4 lg:col-span-1">
          <div class="text-xs text-muted-foreground">Trạng thái</div>
          <div class="mt-1 flex items-center gap-2 font-semibold"><span class="size-2.5 rounded-full" :class="{ active: 'bg-emerald-500', idle: 'bg-amber-400', offline: 'bg-border' }[live]" />{{ { active: 'Đang học', idle: 'Không thao tác', offline: 'Offline' }[live] }}</div>
          <div class="mt-1 truncate text-xs text-muted-foreground">{{ live === 'offline' ? agoLabel(presence?.updated_at) : presence?.label }}</div>
        </div>
        <div class="rounded-lg border bg-card p-4"><div class="text-xs text-muted-foreground">Chuỗi ngày luyện</div><div class="mt-1 font-mono text-2xl font-semibold">{{ streak.current }}<span class="text-sm font-normal text-muted-foreground"> / dài nhất {{ streak.best }}</span></div></div>
        <div class="rounded-lg border bg-card p-4"><div class="text-xs text-muted-foreground">Phút luyện 7 ngày</div><div class="mt-1 font-mono text-2xl font-semibold">{{ weekMin }}</div></div>
        <div class="rounded-lg border bg-card p-4"><div class="text-xs text-muted-foreground">Số buổi (90 ngày)</div><div class="mt-1 font-mono text-2xl font-semibold">{{ list.length }}</div></div>
        <div class="rounded-lg border bg-card p-4"><div class="text-xs text-muted-foreground">Bài kiểm tra đã nộp</div><div class="mt-1 font-mono text-2xl font-semibold">{{ exams.filter(e => e.status === 'submitted').length }}</div></div>
      </div>

      <div class="grid gap-4 lg:grid-cols-2">
        <Card><CardHeader class="pb-0"><CardTitle class="text-base">Độ chính xác theo ngày</CardTitle><CardDescription>30 ngày gần nhất · vạch vàng: mốc 90%</CardDescription></CardHeader><CardContent class="pt-2"><MorseTrendChart :data="series" field="acc" title="Độ chính xác theo ngày (30 ngày)" unit="%" :scale="100" :max="100" :target="90" /></CardContent></Card>
        <Card><CardHeader class="pb-0"><CardTitle class="text-base">Tốc độ luyện theo ngày</CardTitle><CardDescription>Chữ/phút trung bình mỗi ngày</CardDescription></CardHeader><CardContent class="pt-2"><MorseTrendChart :data="series" field="cpm" title="Tốc độ luyện theo ngày" unit=" chữ/phút" /></CardContent></Card>
      </div>

      <div class="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Ký tự yếu</CardTitle><CardDescription>Sắp theo độ chính xác tăng dần (ít nhất 3 lần gặp).</CardDescription></CardHeader>
          <CardContent>
            <div v-if="weak.length" class="flex flex-col gap-2">
              <div v-for="[c, e] in weak" :key="c" class="flex items-center gap-3 text-sm">
                <span class="w-6 font-mono text-lg font-semibold">{{ c }}</span>
                <div class="h-2 flex-1 overflow-hidden rounded-full bg-muted"><div class="h-full rounded-full" :class="e.acc >= 0.9 ? 'bg-emerald-500' : e.acc >= 0.75 ? 'bg-amber-400' : 'bg-red-500'" :style="{ width: `${Math.round(e.acc * 100)}%` }" /></div>
                <span class="w-24 text-right font-mono text-xs">{{ pct(e.acc) }} · {{ e.raw }} lần</span>
              </div>
            </div>
            <p v-else class="text-sm text-muted-foreground">Chưa đủ dữ liệu.</p>
            <div v-if="conf.length" class="mt-4 border-t pt-3 text-sm"><b>Hay nhầm:</b> <span v-for="[k, n] in conf" :key="k" class="mr-3 font-mono">{{ k }} <small class="text-muted-foreground">×{{ n }}</small></span></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Bài kiểm tra được giao</CardTitle></CardHeader>
          <CardContent class="flex flex-col gap-2 text-sm">
            <button v-for="a in exams" :key="a.id" type="button" class="group flex w-full items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors hover:border-primary/40 hover:bg-muted/40" :aria-label="`Xem chi tiết ${a.exam?.title}`" @click="openResult(a.id)">
              <div class="min-w-0"><div class="truncate font-medium">{{ a.exam?.title }}</div><div class="text-xs text-muted-foreground">{{ fmt(a.submitted_at || a.created_at) }}<template v-if="a.blur_count"> · rời cửa sổ {{ a.blur_count }} lần</template></div></div>
              <div class="shrink-0 text-right">
                <template v-if="a.status === 'submitted'"><b class="font-mono">{{ Number(a.score).toFixed(1) }}</b>/10 · {{ gradeLabel(a.grade) }}</template>
                <span v-else class="text-muted-foreground">{{ { sent: 'Chưa làm', started: 'Đang làm', cancelled: 'Đã đóng' }[a.status as 'sent'] || a.status }}</span>
              </div>
            </button>
            <p v-if="!exams.length" class="text-muted-foreground">Chưa được giao bài nào.</p>
          </CardContent>
        </Card>
      </div>

      <Card class="table-card">
        <CardHeader><CardTitle>Lịch sử luyện tập</CardTitle><CardDescription>{{ list.length }} buổi trong 90 ngày gần nhất</CardDescription></CardHeader>
        <div class="table-scroll">
          <table class="data-table min-w-[620px]">
            <thead><tr><th>Thời gian</th><th>Nội dung</th><th class="num">Tốc độ</th><th class="num">Số ký tự</th><th class="num">Chính xác</th><th class="num">Thời lượng</th></tr></thead>
            <tbody>
              <TableSkeleton v-if="pending" :cols="6" />
              <template v-else>
                <tr v-for="s in pageRows" :key="s.id">
                  <td class="whitespace-nowrap text-muted-foreground">{{ fmt(s.ts) }}</td><td class="font-medium">{{ s.name || modeLabel(s.mode) }}</td><td class="num">{{ s.cpm ? Math.round(s.cpm) : '—' }}</td>
                  <td class="num">{{ s.n }}</td><td class="num"><span :class="s.acc >= 0.9 ? 'text-emerald-600' : s.acc >= 0.75 ? 'text-amber-600' : 'text-red-600'">{{ pct(s.acc) }}</span></td><td class="num">{{ Math.max(1, Math.round((s.sec || 0) / 60)) }} ph</td>
                </tr>
                <tr v-if="!list.length" class="empty"><td colspan="6">Chưa có buổi luyện nào được đồng bộ.</td></tr>
              </template>
            </tbody>
          </table>
        </div>
        <TablePager v-model:page="page" v-model:size="pageSize" :total="pageTotal" :page-count="pageCount" unit="buổi" />
      </Card>
    </template>
    <ExamResultDialog v-model:open="resultOpen" :assignment-id="resultId" />
  </ManageShell>
</template>
