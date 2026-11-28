<script setup lang="ts">
import { ArrowRight, ChevronRight, ClipboardCheck } from '@lucide/vue'
import { gradeLabel } from '~/config/grading'

/** Học viên: mọi bài kiểm tra được giao — bài đang chờ (làm ngay) và bài đã làm (xem lại chi tiết). */
interface Row { id: string; status: 'sent' | 'started' | 'submitted' | 'cancelled'; score: number | null; grade: string | null; created_at: string; submitted_at: string | null; auto_submitted?: boolean; exam: { title: string; mode: string; speed: number; status: string } | null }
const auth = useAuth()
const isStudent = computed(() => auth.profile.value?.role === 'student')
const { data, pending } = useCached(
  () => isStudent.value ? `my-exams:${auth.profile.value?.id}` : '',
  async () => {
    const sb = useSupabase()
    if (!sb) return [] as Row[]
    const { data: rows, error } = await sb.from('exam_assignments')
      .select('id, status, score, grade, created_at, submitted_at, auto_submitted, exam:exams(title, mode, speed, status)')
      .eq('user_id', auth.profile.value!.id).order('created_at', { ascending: false }).limit(200)
    if (error) throw new Error(error.message)
    return (rows || []) as unknown as Row[]
  },
)
const all = computed<Row[]>(() => data.value ?? [])
const waiting = computed(() => all.value.filter(r => (r.status === 'sent' || r.status === 'started') && r.exam?.status === 'open'))
const history = computed(() => all.value.filter(r => r.status === 'submitted' || r.status === 'cancelled' || r.exam?.status !== 'open'))
const done = computed(() => all.value.filter(r => r.status === 'submitted'))
const avg = computed(() => done.value.length ? done.value.reduce((t, r) => t + Number(r.score || 0), 0) / done.value.length : null)
const { rows: pageRows, page, size: pageSize, total: pageTotal, pageCount } = usePaged(history, { key: 'my-exams', size: 10 })

const resultId = ref<string | null>(null)
const resultOpen = ref(false)
function openResult(r: Row) { if (r.status === 'submitted') { resultId.value = r.id; resultOpen.value = true } }
const fmt = (iso: string | null) => iso ? new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '—'
const gradeTone = (g: string | null) => ({ gioi: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300', kha: 'bg-sky-500/15 text-sky-700 dark:text-sky-300', dat: 'bg-amber-400/20 text-amber-700 dark:text-amber-300', 'khong-dat': 'bg-red-500/15 text-red-700 dark:text-red-300' } as Record<string, string>)[g || ''] || 'bg-muted'
</script>

<template>
  <Card v-if="isStudent" class="table-card" data-testid="progress-exams">
    <CardHeader class="flex-row flex-wrap items-start justify-between gap-3">
      <div>
        <CardTitle class="flex items-center gap-2"><ClipboardCheck class="size-5" />Bài kiểm tra được giao</CardTitle>
        <CardDescription>Bài do cán bộ giao; điểm do máy chủ chấm. Bấm vào bài đã làm để xem lại từng câu.</CardDescription>
      </div>
      <div v-if="done.length" class="flex gap-4 text-right text-xs text-muted-foreground">
        <div>Đã làm<br><b class="font-mono text-xl text-foreground">{{ done.length }}</b></div>
        <div>Điểm TB<br><b class="font-mono text-xl text-foreground">{{ avg!.toFixed(1) }}</b></div>
      </div>
    </CardHeader>

    <!-- Bài đang chờ làm -->
    <div v-if="waiting.length" class="flex flex-col gap-2 px-5 pb-4 max-sm:px-4">
      <div v-for="a in waiting" :key="a.id" class="flex flex-wrap items-center gap-3 rounded-xl border border-primary/40 bg-primary/5 p-3.5">
        <div class="min-w-0 flex-1">
          <div class="truncate font-semibold">{{ a.exam?.title }}</div>
          <div class="text-xs text-muted-foreground">{{ a.exam?.mode === 'basic' ? 'Thi cơ bản' : 'Thi nâng cao' }} · {{ a.exam?.speed }} chữ/phút · giao {{ fmt(a.created_at) }}</div>
        </div>
        <NuxtLink :to="{ path: `/exam/${a.exam?.mode}`, query: { assignment: a.id } }" class="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground no-underline">{{ a.status === 'started' ? 'Làm tiếp' : 'Làm bài' }}<ArrowRight class="size-4" /></NuxtLink>
      </div>
    </div>

    <div class="table-scroll">
      <table class="data-table min-w-[560px]">
        <thead><tr><th>Bài kiểm tra</th><th>Ngày giao</th><th class="num">Điểm</th><th>Xếp loại</th><th class="w-8" /></tr></thead>
        <tbody>
          <TableSkeleton v-if="pending" :cols="5" :rows="3" />
          <template v-else>
            <tr v-for="r in pageRows" :key="r.id" :class="r.status === 'submitted' ? 'cursor-pointer' : ''" :tabindex="r.status === 'submitted' ? 0 : undefined"
              :aria-label="r.status === 'submitted' ? `Xem chi tiết ${r.exam?.title}` : undefined" @click="openResult(r)" @keydown.enter="openResult(r)">
              <td><div class="font-semibold">{{ r.exam?.title }}</div><div class="text-xs text-muted-foreground">{{ r.exam?.mode === 'basic' ? 'Cơ bản' : 'Nâng cao' }} · {{ r.exam?.speed }} chữ/phút</div></td>
              <td class="whitespace-nowrap text-muted-foreground">{{ fmt(r.created_at) }}</td>
              <td class="num text-base font-bold">{{ r.status === 'submitted' ? Number(r.score).toFixed(1) : '' }}</td>
              <td>
                <span v-if="r.status === 'submitted'" class="inline-flex rounded-md px-2 py-0.5 text-xs font-semibold" :class="gradeTone(r.grade)">{{ gradeLabel(r.grade) }}</span>
                <span v-else class="text-xs text-muted-foreground">{{ r.status === 'cancelled' ? 'Không làm (bài đã đóng)' : 'Bài đã đóng' }}</span>
              </td>
              <td><ChevronRight v-if="r.status === 'submitted'" class="size-4 text-muted-foreground" /></td>
            </tr>
            <tr v-if="!history.length" class="empty"><td colspan="5">{{ waiting.length ? 'Chưa có bài nào đã làm.' : 'Chưa được giao bài kiểm tra nào.' }}</td></tr>
          </template>
        </tbody>
      </table>
    </div>
    <TablePager v-model:page="page" v-model:size="pageSize" :total="pageTotal" :page-count="pageCount" unit="bài" />
    <ExamResultDialog v-model:open="resultOpen" :assignment-id="resultId" />
  </Card>
</template>
