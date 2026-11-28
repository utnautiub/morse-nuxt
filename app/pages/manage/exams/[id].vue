<script setup lang="ts">
import { ArrowLeft, Download, FileSearch, Lock, LockOpen, RotateCcw, Trash2, UserPlus } from '@lucide/vue'
import type { Exam, ExamAssignment, PresenceRow, Profile } from '~/types/account'
import { GRADE_THRESHOLDS, gradeLabel } from '~/config/grading'
import { saveFile } from '~/utils/files'
import { writeTable } from '~/utils/xlsx'

useHead({ title: 'Kết quả kiểm tra' })
const route = useRoute()
const m = useManage()
const dialog = useSystemDialog()
const { push } = useToast()
const id = computed(() => String(route.params.id))

const exam = ref<Exam | null>(null)
const rows = ref<(ExamAssignment & { user: Profile | null })[]>([])
const pres = ref<Record<string, PresenceRow>>({})
const now = ref(Date.now())
const loaded = ref(false)
const gradeTone = (g: string | null) => ({ gioi: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300', kha: 'bg-sky-500/15 text-sky-700 dark:text-sky-300', dat: 'bg-amber-400/20 text-amber-700 dark:text-amber-300', 'khong-dat': 'bg-red-500/15 text-red-700 dark:text-red-300' } as Record<string, string>)[g || ''] || 'bg-muted'

async function load() {
  const sb = useSupabase()
  if (!sb) return
  const [{ data: e }, { data: a }] = await Promise.all([
    sb.from('exams').select('*').eq('id', id.value).maybeSingle<Exam>(),
    sb.from('exam_assignments').select('*, user:profiles(*)').eq('exam_id', id.value),
  ])
  exam.value = e
  rows.value = ((a || []) as typeof rows.value).sort((x, y) => (x.user?.full_name || '').localeCompare(y.user?.full_name || '', 'vi'))
  pres.value = await m.presence(rows.value.map(r => r.user_id))
  now.value = Date.now()
  loaded.value = true
}
watch(id, () => { void load() }, { immediate: true })
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => { timer = setInterval(() => { if (document.visibilityState === 'visible' && exam.value?.status === 'open') void load() }, 5000) })
onBeforeUnmount(() => clearInterval(timer))

// Phân trang bảng (dùng chung TablePager)
const { rows: pageRows, page, size: pageSize, total: pageTotal, pageCount } = usePaged(rows, { key: 'exam-rows' })
const done = computed(() => rows.value.filter(r => r.status === 'submitted'))
const avg = computed(() => done.value.length ? done.value.reduce((t, r) => t + Number(r.score || 0), 0) / done.value.length : null)
const dist = computed(() => GRADE_THRESHOLDS.map(g => ({ ...g, count: done.value.filter(r => r.grade === g.id).length })))
const weakAll = computed(() => {
  const per: Record<string, [number, number]> = {}
  for (const r of done.value) for (const [c, [n, ok]] of Object.entries(r.per || {})) { const t = (per[c] ||= [0, 0]); t[0] += n; t[1] += ok }
  return Object.entries(per).map(([c, [n, ok]]) => ({ c, n, acc: n ? ok / n : 0 })).filter(x => x.acc < 0.9).sort((a, b) => a.acc - b.acc).slice(0, 10)
})
const statusLabel = (r: ExamAssignment) => ({ sent: 'Chưa làm', started: 'Đang làm', submitted: r.auto_submitted ? 'Đã thu bài' : 'Đã nộp', cancelled: 'Không làm' })[r.status]
const statusClass = (r: ExamAssignment) => ({ sent: 'text-muted-foreground', started: 'text-amber-600', submitted: 'text-emerald-600', cancelled: 'text-muted-foreground line-through' })[r.status]
const fmtTime = (iso: string | null) => iso ? new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : ''
const dur = (s: number | null) => s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '—'

const answeredOf = (r: ExamAssignment) => (r.draft?.letters?.filter(Boolean).length ?? 0) + (r.draft?.digits?.filter(Boolean).length ?? 0)
async function closeExam() {
  if (!exam.value) return
  const running = rows.value.filter(r => r.status === 'started').length
  const waiting = rows.value.filter(r => r.status === 'sent').length
  const ok = await dialog.confirm({
    title: 'Đóng bài và thu bài?',
    description: `Hệ thống sẽ dừng bài trên máy học viên và CHẤM NGAY:
• ${running} người đang làm: chấm phần đã làm, câu chưa làm tính sai.
• ${waiting} người chưa bắt đầu: ghi "Không làm".
Sau khi đóng, không ai làm hay nộp thêm được.`,
    confirmText: 'Đóng bài & chấm', destructive: true,
  })
  if (!ok) return
  try {
    const out = await authFetch<{ graded: number; skipped: number }>('/api/manage/exams', { action: 'close', id: exam.value.id })
    exam.value = { ...exam.value, status: 'closed' }          // đổi nút ngay, không chờ tải lại
    const parts = [out.graded ? `Đã thu và chấm ${out.graded} bài đang làm` : '', out.skipped ? `${out.skipped} người không làm` : ''].filter(Boolean)
    push(parts.length ? `${parts.join('; ')}.` : 'Mọi học viên đã nộp bài trước khi đóng.', 'ok', { title: 'Đã đóng bài' })
    await load()
  } catch (e) { push((e as Error).message, 'error') }
}
// ---- quản lý bài đã giao
async function examAction(body: Record<string, unknown>, ok: string): Promise<boolean> {
  try { await authFetch('/api/manage/exams', body); push(ok, 'ok'); await load(); return true } catch (e) { push((e as Error).message, 'error'); return false }
}
async function reopenExam() {
  if (!exam.value) return
  if (await dialog.confirm({ title: 'Mở lại bài kiểm tra?', description: 'Mở lại để giao thêm cho người vắng hoặc cho làm lại. Kết quả đã chấm vẫn giữ nguyên.', confirmText: 'Mở lại' }))
    if (await examAction({ action: 'reopen', id: exam.value.id }, 'Đã mở lại bài.') && exam.value) exam.value = { ...exam.value, status: 'open' }
}
async function deleteExam() {
  if (!exam.value) return
  const ok = await dialog.confirm({
    title: `Xóa bài "${exam.value.title}"?`,
    description: `Bài và toàn bộ kết quả (${done.value.length} bài đã nộp) sẽ bị xóa vĩnh viễn. Chỉ dùng khi giao nhầm.`,
    confirmText: 'Xóa bài', destructive: true,
  })
  if (ok && await examAction({ action: 'delete', id: exam.value.id }, 'Đã xóa bài kiểm tra.')) await navigateTo('/manage/exams')
}
async function retake(r: ExamAssignment & { user: Profile | null }) {
  const name = r.user?.full_name || r.user?.username || 'học viên'
  const ok = await dialog.confirm({
    title: `Cho ${name} làm lại?`,
    description: r.status === 'submitted' ? `Điểm hiện tại (${Number(r.score).toFixed(1)}) sẽ bị xóa; học viên làm lại từ đầu với cùng đề.` : 'Học viên làm lại từ đầu với cùng đề.',
    confirmText: 'Cho làm lại', destructive: r.status === 'submitted',
  })
  if (ok) await examAction({ action: 'retake', assignment_id: r.id }, `Đã cho ${name} làm lại — máy học viên sẽ nhận bài.`)
}
// Giao thêm: học viên trong trung đội chưa được giao bài này
const addOpen = ref(false)
const addPick = ref<string[]>([])
const addPool = ref<Profile[]>([])
const poolPres = ref<Record<string, PresenceRow>>({})
const poolOnline = (id: string) => liveState(poolPres.value[id], now.value) !== 'offline'
async function openAdd() {
  if (!exam.value) return
  const have = new Set(rows.value.map(r => r.user_id))
  addPool.value = (await m.members([exam.value.unit_id])).filter(p => !p.disabled && !have.has(p.id))
  poolPres.value = await m.presence(addPool.value.map(p => p.id))
  now.value = Date.now()
  addPick.value = addPool.value.filter(p => poolOnline(p.id)).map(p => p.id)
  addOpen.value = true
}
const togglePick = (id: string) => { addPick.value = addPick.value.includes(id) ? addPick.value.filter(x => x !== id) : [...addPick.value, id] }
async function submitAdd() {
  if (!exam.value || !addPick.value.length) return
  if (await examAction({ action: 'add', id: exam.value.id, user_ids: addPick.value }, `Đã giao thêm cho ${addPick.value.length} học viên.`)) addOpen.value = false
}
const resultId = ref<string | null>(null)
const resultOpen = ref(false)
function openResult(id: string) { resultId.value = id; resultOpen.value = true }
const canRetake = (r: ExamAssignment) => m.canAssign.value && exam.value?.status === 'open' && r.status !== 'sent'

async function exportXlsx() {
  if (!exam.value) return
  const blob = await writeTable('Bảng điểm', [
    { header: 'STT', key: 'stt', width: 6 }, { header: 'Họ và tên', key: 'name', width: 28 }, { header: 'Tên đăng nhập', key: 'username', width: 18 }, { header: 'Trạng thái', key: 'status', width: 12 }, { header: 'Điểm (thang 10)', key: 'score', width: 14 },
    { header: 'Xếp loại', key: 'grade', width: 12 }, { header: 'Đúng / Tổng', key: 'correct', width: 12 }, { header: 'Thời gian làm', key: 'dur', width: 12 },
    { header: 'Rời cửa sổ (lần)', key: 'blur', width: 14 }, { header: 'Nộp lúc', key: 'at', width: 18 },
  ], rows.value.map((r, i) => ({
    stt: i + 1, name: r.user?.full_name, username: r.user?.username, status: statusLabel(r),
    score: r.status === 'submitted' ? Number(r.score) : '', grade: r.status === 'submitted' ? gradeLabel(r.grade) : '',
    correct: r.status === 'submitted' ? `${r.correct}/${r.n}` : '', dur: dur(r.duration_s), blur: r.blur_count || 0,
    at: r.submitted_at ? new Date(r.submitted_at).toLocaleString('vi-VN') : '',
  })), `${exam.value.title} — ${m.platoonLabel(exam.value.unit_id)} — ${new Date(exam.value.created_at).toLocaleDateString('vi-VN')}`)
  saveFile(`bang-diem-${new Date(exam.value.created_at).toISOString().slice(0, 10)}.xlsx`, blob)
}
</script>

<template>
  <ManageShell :title="exam?.title || 'Kết quả kiểm tra'" :desc="exam ? `${m.platoonLabel(exam.unit_id)} · ${exam.mode === 'basic' ? 'Thi cơ bản' : 'Thi nâng cao'} · ${exam.speed} chữ/phút · 30 chữ cái + 30 chữ số` : ''">
    <template #actions>
      <NuxtLink to="/manage/exams" class="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-medium no-underline hover:bg-muted"><ArrowLeft class="size-3.5" />Danh sách</NuxtLink>
      <Button size="sm" variant="outline" :disabled="!rows.length" @click="exportXlsx"><Download />Xuất Excel</Button>
      <template v-if="m.canAssign.value && exam">
        <Button v-if="exam.status === 'open'" size="sm" variant="outline" @click="openAdd"><UserPlus />Giao thêm</Button>
        <Button v-if="exam.status === 'closed'" size="sm" variant="outline" @click="reopenExam"><LockOpen />Mở lại</Button>
        <Button size="sm" variant="ghost" class="text-destructive hover:bg-destructive/10" @click="deleteExam"><Trash2 />Xóa bài</Button>
      </template>
      <Button v-if="m.canAct.value && exam?.status === 'open'" size="sm" @click="closeExam"><Lock />Đóng bài</Button>
    </template>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div class="rounded-lg border bg-card p-4"><div class="text-xs text-muted-foreground">Đã nộp</div><div class="mt-1 font-mono text-2xl font-semibold">{{ done.length }}<span class="text-sm font-normal text-muted-foreground">/{{ rows.length }}</span></div></div>
      <div class="rounded-lg border bg-card p-4"><div class="text-xs text-muted-foreground">Đang làm</div><div class="mt-1 font-mono text-2xl font-semibold text-amber-600">{{ rows.filter(r => r.status === 'started').length }}</div></div>
      <div class="rounded-lg border bg-card p-4"><div class="text-xs text-muted-foreground">Điểm trung bình</div><div class="mt-1 font-mono text-2xl font-semibold">{{ avg == null ? '—' : avg.toFixed(1) }}</div></div>
      <div class="rounded-lg border bg-card p-4">
        <div class="text-xs text-muted-foreground">Xếp loại</div>
        <div class="mt-1 flex flex-wrap gap-x-3 text-sm"><span v-for="g in dist" :key="g.id">{{ g.label }} <b class="font-mono">{{ g.count }}</b></span></div>
      </div>
    </div>

    <Card class="table-card">
      <div class="table-scroll">
        <table class="data-table min-w-[820px]">
          <thead><tr><th>Học viên</th><th>Trạng thái</th><th class="num">Điểm</th><th>Xếp loại</th><th class="num">Đúng</th><th class="num">Thời gian</th><th class="num">Rời cửa sổ</th><th>Online</th><th class="w-20" /></tr></thead>
          <tbody>
            <TableSkeleton v-if="!loaded" :cols="9" />
            <template v-else>
              <tr v-for="r in pageRows" :key="r.id">
                <td><NuxtLink :to="`/manage/student/${r.user_id}`" class="font-semibold text-foreground no-underline hover:text-primary">{{ r.user?.full_name || r.user?.username }}</NuxtLink><div class="font-mono text-xs text-muted-foreground">{{ r.user?.username }}</div></td>
                <td><span class="font-medium" :class="statusClass(r)">{{ statusLabel(r) }}</span><span v-if="r.status === 'started'" class="text-xs text-muted-foreground"> · {{ answeredOf(r) }}/60 câu · từ {{ fmtTime(r.started_at) }}</span><span v-if="r.status === 'submitted' && r.auto_submitted" class="ml-1.5 rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300" title="Cán bộ đóng bài khi học viên đang làm — hệ thống thu bài và chấm phần đã làm">THU BÀI</span><span v-if="r.status === 'submitted'" class="text-xs text-muted-foreground"> · {{ fmtTime(r.submitted_at) }}</span></td>
                <td class="num text-base font-bold">{{ r.status === 'submitted' ? Number(r.score).toFixed(1) : '' }}</td>
                <td><span v-if="r.status === 'submitted'" class="inline-flex rounded-md px-2 py-0.5 text-xs font-semibold" :class="gradeTone(r.grade)">{{ gradeLabel(r.grade) }}</span></td>
                <td class="num">{{ r.status === 'submitted' ? `${r.correct}/${r.n}` : '' }}</td>
                <td class="num">{{ dur(r.duration_s) }}</td>
                <td class="num" :class="r.blur_count > 2 ? 'font-semibold text-destructive' : ''">{{ r.blur_count || '' }}</td>
                <td><span class="inline-block size-2.5 rounded-full" :class="{ active: 'bg-emerald-500', idle: 'bg-amber-400', offline: 'bg-border' }[liveState(pres[r.user_id], now)]" /></td>
                <td class="whitespace-nowrap text-right"><Button v-if="r.status === 'submitted'" size="icon-sm" variant="ghost" title="Xem bài làm" :aria-label="`Xem bài làm của ${r.user?.full_name}`" @click="openResult(r.id)"><FileSearch /></Button><Button v-if="canRetake(r)" size="icon-sm" variant="ghost" title="Cho làm lại" :aria-label="`Cho ${r.user?.full_name} làm lại`" @click="retake(r)"><RotateCcw /></Button></td>
              </tr>
              <tr v-if="!rows.length" class="empty"><td colspan="9">Không tìm thấy bài kiểm tra.</td></tr>
            </template>
          </tbody>
        </table>
      </div>
      <TablePager v-model:page="page" v-model:size="pageSize" :total="pageTotal" :page-count="pageCount" unit="học viên" />
    </Card>

    <p v-if="exam?.status === 'closed' && m.canAssign.value" class="-mt-2 text-xs text-muted-foreground">Bài đã đóng. Cần giao thêm hoặc cho ai làm lại? Bấm <b>Mở lại</b>.</p>

    <ExamResultDialog v-model:open="resultOpen" :assignment-id="resultId" />

    <Dialog v-model:open="addOpen" title="Giao thêm bài kiểm tra" description="Học viên trong trung đội chưa được giao bài này (người đang online được chọn sẵn).">
      <div class="flex flex-col gap-3">
        <div v-if="addPool.length" class="max-h-72 overflow-auto rounded-lg border p-1">
          <div v-for="p in addPool" :key="p.id" role="button" tabindex="-1" class="flex cursor-pointer select-none items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted" :class="addPick.includes(p.id) ? 'bg-primary/5' : ''" @click="togglePick(p.id)">
            <Checkbox :checked="addPick.includes(p.id)" :label="`Chọn ${p.full_name}`" @click.stop @update:checked="togglePick(p.id)" />
            <span class="flex-1 font-medium">{{ p.full_name }}</span>
            <span v-if="poolOnline(p.id)" class="text-xs text-emerald-600">● online</span>
          </div>
        </div>
        <p v-else class="rounded-lg bg-muted/60 p-3 text-sm text-muted-foreground">Mọi học viên trong trung đội đã được giao bài này.</p>
        <div class="flex justify-end gap-2"><Button variant="outline" @click="addOpen = false">Hủy</Button><Button :disabled="!addPick.length" @click="submitAdd">Giao cho {{ addPick.length }} người</Button></div>
      </div>
    </Dialog>

    <Card v-if="weakAll.length">
      <CardHeader><CardTitle>Ký tự cả trung đội hay sai trong bài này</CardTitle></CardHeader>
      <CardContent class="flex flex-wrap gap-2">
        <span v-for="w in weakAll" :key="w.c" class="rounded-lg border px-3 py-2 text-sm"><b class="font-mono text-lg">{{ w.c }}</b> <span class="font-mono text-muted-foreground">{{ Math.round(w.acc * 100) }}% · {{ w.n }} lần</span></span>
      </CardContent>
    </Card>
  </ManageShell>
</template>
