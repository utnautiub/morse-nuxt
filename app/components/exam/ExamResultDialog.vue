<script setup lang="ts">
import { Clock3, EyeOff, Lock, MousePointerClick, Target } from '@lucide/vue'
import { gradeLabel } from '~/config/grading'

/** Xem lại chi tiết một bài kiểm tra (học viên: bài của mình; cán bộ: học viên thuộc quyền). */
const props = defineProps<{ assignmentId: string | null }>()
const open = defineModel<boolean>('open', { default: false })
const { push } = useToast()

interface Answer { target: string; answer: string; ok: boolean; ms: number | null }
interface Detail {
  exam: { id: string; title: string; mode: string; speed: number; status: string; created_at: string }
  student: { full_name: string; username: string } | null
  result: { status: string; score: number | null; grade: string | null; acc: number | null; correct: number | null; n: number | null; blur_count: number; duration_s: number | null; submitted_at: string | null; started_at: string | null; auto_submitted: boolean }
  per: Record<string, [number, number]>; conf: Record<string, Record<string, number>>
  answers: { letters: Answer[]; digits: Answer[] } | null
  key_hidden: boolean
}
const data = ref<Detail | null>(null)
const loading = ref(false)
watch(() => [open.value, props.assignmentId] as const, async ([o, id]) => {
  if (!o || !id) return
  loading.value = true; data.value = null
  try { data.value = await authFetch<Detail>('/api/exams/result', { assignment_id: id }) } catch (e) { push((e as Error).message, 'error'); open.value = false } finally { loading.value = false }
}, { immediate: true })

const r = computed(() => data.value?.result)
const done = computed(() => r.value?.status === 'submitted')
const gradeTone = (g: string | null | undefined) => ({ gioi: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300', kha: 'bg-sky-500/15 text-sky-700 dark:text-sky-300', dat: 'bg-amber-400/20 text-amber-700 dark:text-amber-300', 'khong-dat': 'bg-red-500/15 text-red-700 dark:text-red-300' } as Record<string, string>)[g || ''] || 'bg-muted'
const weak = computed(() => Object.entries(data.value?.per ?? {}).map(([c, [n, ok]]) => ({ c, n, ok, acc: n ? ok / n : 0 })).filter(x => x.ok < x.n).sort((a, b) => a.acc - b.acc || b.n - a.n))
const confusions = computed(() => Object.entries(data.value?.conf ?? {}).flatMap(([c, o]) => Object.entries(o).map(([g, k]) => ({ c, g, k }))).sort((a, b) => b.k - a.k).slice(0, 12))
const dur = (s: number | null | undefined) => s ? `${Math.floor(s / 60)} phút ${String(s % 60).padStart(2, '0')} giây` : '—'
const fmt = (iso: string | null | undefined) => iso ? new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '—'
const wrongIn = (list: Answer[]) => list.filter(x => !x.ok).length
</script>

<template>
  <Dialog v-model:open="open" size="xl" :title="data?.exam.title || 'Chi tiết bài kiểm tra'" :description="data ? `${data.student?.full_name ? data.student.full_name + ' · ' : ''}${data.exam.mode === 'basic' ? 'Thi cơ bản' : 'Thi nâng cao'} · ${data.exam.speed} chữ/phút · giao ${fmt(data.exam.created_at)}` : ''">
    <div v-if="loading || !data" class="flex flex-col gap-3 py-2" aria-busy="true">
      <div class="h-20 animate-pulse rounded-xl bg-muted" /><div class="h-32 animate-pulse rounded-xl bg-muted" />
    </div>
    <div v-else class="flex flex-col gap-4">
      <!-- Điểm -->
      <div v-if="done" class="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-[minmax(0,1.2fr)_repeat(3,minmax(0,1fr))]">
      <div class="col-span-3 flex flex-wrap items-center gap-4 rounded-xl border bg-muted/30 p-4 lg:col-span-1">
        <div class="font-mono text-5xl font-bold leading-none">{{ r!.score?.toFixed(1) }}<span class="text-base font-normal text-muted-foreground">/10</span></div>
        <div class="flex flex-col gap-1">
          <span class="inline-flex self-start rounded-md px-2 py-0.5 text-xs font-semibold" :class="gradeTone(r!.grade)">{{ gradeLabel(r!.grade) }}</span>
          <span class="text-sm text-muted-foreground">Đúng <b class="font-mono text-foreground">{{ r!.correct }}/{{ r!.n }}</b> ký tự<template v-if="r!.acc != null"> · {{ Math.round(r!.acc * 100) }}%</template></span>
        </div>
        <span v-if="r!.auto_submitted" class="ml-auto rounded-md bg-amber-400/20 px-2 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300" title="Cán bộ đóng bài khi đang làm — hệ thống thu bài, câu chưa làm tính sai">THU BÀI KHI ĐÓNG</span>
      </div>
        <div class="min-w-0 rounded-xl border p-3 sm:p-4"><div class="flex items-center gap-1.5 text-xs text-muted-foreground"><Clock3 class="size-3.5" />Thời gian làm</div><div class="mt-1.5 text-sm font-semibold sm:text-base">{{ dur(r!.duration_s) }}</div></div>
        <div class="min-w-0 rounded-xl border p-3 sm:p-4"><div class="flex items-center gap-1.5 text-xs text-muted-foreground"><MousePointerClick class="size-3.5" />Rời cửa sổ</div><div class="mt-1.5 text-sm font-semibold sm:text-base" :class="r!.blur_count > 2 ? 'text-destructive' : ''">{{ r!.blur_count }} lần</div></div>
        <div class="min-w-0 rounded-xl border p-3 sm:p-4"><div class="flex items-center gap-1.5 text-xs text-muted-foreground"><Target class="size-3.5" />Nộp lúc</div><div class="mt-1.5 text-sm font-semibold sm:text-base">{{ fmt(r!.submitted_at) }}</div></div>
      </div>
      <p v-else class="rounded-lg bg-muted/60 p-3 text-sm text-muted-foreground">{{ r!.status === 'started' ? 'Bài đang làm, chưa có kết quả.' : r!.status === 'cancelled' ? 'Không làm bài (bài đã đóng khi chưa bắt đầu).' : 'Chưa làm bài.' }}</p>


      <!-- Đối chiếu từng câu -->
      <template v-if="data.answers">
        <section v-for="part in [{ name: 'Chữ cái', list: data.answers.letters }, { name: 'Chữ số', list: data.answers.digits }]" :key="part.name" class="flex flex-col gap-2">
          <div class="flex items-center justify-between"><b class="text-base">{{ part.name }}</b><span class="text-sm text-muted-foreground">sai / bỏ trống <b class="font-mono text-foreground">{{ wrongIn(part.list) }}/{{ part.list.length }}</b></span></div>
          <div class="grid grid-cols-5 gap-2 sm:grid-cols-10">
            <div v-for="(x, i) in part.list" :key="i" class="flex h-[4.5rem] flex-col items-center justify-center rounded-lg border font-mono leading-tight"
              :class="x.ok ? 'border-emerald-500/30 bg-emerald-500/5' : x.answer ? 'border-red-500/40 bg-red-500/10' : 'border-dashed bg-muted/40'"
              :title="`Câu ${i + 1}: đáp án ${x.target}${x.answer ? `, đã ghi ${x.answer}` : ', bỏ trống'}${x.ms ? ` · ${(x.ms / 1000).toFixed(1)} giây` : ''}`">
              <span class="text-[11px] text-muted-foreground">{{ i + 1 }}</span>
              <b class="text-2xl leading-none" :class="x.ok ? 'text-emerald-700 dark:text-emerald-300' : x.answer ? 'text-red-700 dark:text-red-300' : 'text-muted-foreground'">{{ x.answer || '·' }}</b>
              <span v-if="!x.ok" class="mt-0.5 text-xs font-semibold text-muted-foreground">→ {{ x.target }}</span>
            </div>
          </div>
        </section>
        <p class="m-0 text-sm text-muted-foreground"><span class="mr-3"><i class="mr-1 inline-block size-3 rounded-sm bg-emerald-500/40" />Đúng</span><span class="mr-3"><i class="mr-1 inline-block size-2.5 rounded-sm bg-red-500/40" />Sai (→ đáp án)</span><span><i class="mr-1 inline-block size-2.5 rounded-sm border border-dashed" />Bỏ trống</span></p>
      </template>
      <p v-else-if="data.key_hidden" class="flex items-start gap-2 rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
        <EyeOff class="mt-0.5 size-4 shrink-0" />Bảng đối chiếu từng câu với đáp án sẽ hiện sau khi cán bộ <b class="text-foreground">đóng bài</b> (cả đơn vị dùng chung một đề).
      </p>

      <!-- Ký tự sai, nhầm -->
      <div v-if="done && (weak.length || confusions.length)" class="grid gap-3 sm:grid-cols-2">
        <section v-if="weak.length" class="rounded-lg border p-3">
          <div class="mb-2.5 font-semibold">Ký tự làm sai</div>
          <div class="flex flex-wrap gap-1.5">
            <span v-for="w in weak" :key="w.c" class="inline-flex items-center gap-1.5 rounded-md bg-red-500/10 px-2.5 py-1.5 text-sm"><b class="font-mono text-base">{{ w.c }}</b><span class="font-mono text-muted-foreground">{{ w.ok }}/{{ w.n }}</span></span>
          </div>
        </section>
        <section v-if="confusions.length" class="rounded-lg border p-3">
          <div class="mb-2.5 font-semibold">Hay nhầm</div>
          <div class="flex flex-wrap gap-1.5">
            <span v-for="x in confusions" :key="x.c + x.g" class="rounded-md bg-muted px-2.5 py-1.5 font-mono text-sm">{{ x.c }} → {{ x.g }}<small v-if="x.k > 1" class="ml-1 text-muted-foreground">×{{ x.k }}</small></span>
          </div>
        </section>
      </div>
      <p v-if="done && !weak.length" class="m-0 text-sm font-medium text-emerald-600">Đúng hết, không sai ký tự nào.</p>
      <p v-if="data.exam.status === 'open' && done" class="m-0 flex items-center gap-1.5 text-xs text-muted-foreground"><Lock class="size-3.5" />Bài vẫn đang mở cho người khác làm.</p>
    </div>
  </Dialog>
</template>
