<script setup lang="ts">
import { ArrowLeft, Trophy } from '@lucide/vue'
import type { Session } from '~/types'

useHead({ title: 'Thống kê thi Morse' })
const sessions = useSessionsStore()
const exams = computed(() => sessions.all.filter(s => s.mode === 'exam-basic' || s.mode === 'exam-advanced' || s.mode === 'exam-self'))
const avg = computed(() => exams.value.length ? Math.round(exams.value.reduce((n, s) => n + s.acc, 0) / exams.value.length * 100) : 0)
const best = computed(() => exams.value.length ? Math.round(Math.max(...exams.value.map(s => s.acc)) * 100) : 0)
const totalCorrect = computed(() => exams.value.reduce((sum, s) => sum + (s.correct || 0), 0))
const totalChars = computed(() => exams.value.reduce((sum, s) => sum + (s.n || 0), 0))
const label = (s: Session) => s.mode === 'exam-advanced' ? 'Thi nâng cao' : s.mode === 'exam-self' ? 'Thi chuẩn' : 'Thi cơ bản'
const date = (ts: number) => new Date(ts).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const confusions = computed(() => {
  const map: Record<string, number> = {}
  for (const session of exams.value) for (const [target, choices] of Object.entries(session.conf || {})) for (const [answer, count] of Object.entries(choices)) map[`${target} → ${answer}`] = (map[`${target} → ${answer}`] || 0) + count
  return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 8)
})
</script>

<template>
  <div class="flex flex-col gap-6" data-guide="page-root">
    <div data-guide="exam-stats-intro"><LayoutPageHead title="Thống kê thi" desc="Theo dõi kết quả các bài thi cơ bản và nâng cao đã hoàn thành trên thiết bị." /></div>
    <div class="flex flex-wrap items-center justify-between gap-3"><NuxtLink to="/exam" class="inline-flex items-center gap-2 text-sm font-medium text-primary no-underline hover:underline"><ArrowLeft class="size-4" />Quay lại khu vực thi</NuxtLink><NuxtLink to="/progress" class="text-sm text-muted-foreground no-underline hover:text-foreground">Tất cả tiến bộ →</NuxtLink></div>
    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4" data-guide="exam-stats-summary">
      <div class="rounded-xl border bg-card p-4"><div class="text-xs text-muted-foreground">Bài thi hoàn thành</div><div class="mt-2 font-mono text-3xl font-semibold">{{ exams.length }}</div></div>
      <div class="rounded-xl border bg-card p-4"><div class="text-xs text-muted-foreground">Độ chính xác trung bình</div><div class="mt-2 font-mono text-3xl font-semibold">{{ exams.length ? avg + '%' : '–' }}</div></div>
      <div class="rounded-xl border bg-card p-4"><div class="text-xs text-muted-foreground">Kết quả cao nhất</div><div class="mt-2 font-mono text-3xl font-semibold">{{ exams.length ? best + '%' : '–' }}</div></div>
      <div class="rounded-xl border bg-card p-4"><div class="text-xs text-muted-foreground">Tổng ký tự đã thi</div><div class="mt-2 font-mono text-3xl font-semibold">{{ totalChars }}</div><div class="mt-1 text-xs text-muted-foreground">Đúng {{ totalCorrect }} ký tự</div></div>
    </div>
    <Card data-guide="exam-stats-history">
      <CardHeader><CardTitle class="flex items-center gap-2"><Trophy class="size-5 text-primary" />Lịch sử bài thi</CardTitle><CardDescription>Mỗi bài gồm 30 chữ cái và 30 chữ số. Mở bài thi để xem kết quả theo từng ký tự.</CardDescription></CardHeader>
      <CardContent>
        <div v-if="!exams.length" class="flex flex-col items-center gap-3 py-9 text-center"><span class="grid size-12 place-items-center rounded-full border bg-muted/50"><Trophy class="size-5 text-muted-foreground" /></span><div><p class="font-medium">Chưa có dữ liệu thi</p><p class="mt-1 text-sm text-muted-foreground">Hoàn thành bài thi cơ bản hoặc nâng cao, kết quả sẽ được ghi lại ở đây.</p></div><NuxtLink to="/exam" class="mt-1 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground no-underline">Chọn bài thi <ArrowLeft class="size-4 rotate-180" /></NuxtLink></div>
        <div v-else class="flex flex-col divide-y">
          <details v-for="s in exams" :key="s.id" class="group py-3 first:pt-0 last:pb-0">
            <summary class="flex cursor-pointer list-none flex-wrap items-center gap-3 rounded-lg py-2 outline-none hover:bg-muted/35 sm:px-2">
              <span class="grid size-10 place-items-center rounded-lg border bg-muted/30"><Trophy class="size-4" /></span>
              <span class="min-w-0 flex-1"><b class="block text-sm">{{ label(s) }}</b><small class="mt-1 block text-xs text-muted-foreground">{{ date(s.ts) }} · {{ s.cpm }} chữ/phút</small></span>
              <span class="text-right"><b class="block font-mono text-lg">{{ Math.round(s.acc * 100) }}%</b><small class="text-xs text-muted-foreground">{{ s.correct }}/{{ s.n }} đúng</small></span>
            </summary>
            <div class="mt-2 grid gap-3 rounded-lg bg-muted/30 p-3 sm:grid-cols-2">
              <div class="flex flex-wrap gap-2"><Badge variant="success">Đúng {{ s.correct || 0 }}</Badge><Badge variant="destructive">Sai {{ s.wrong || 0 }}</Badge><Badge variant="outline">Bỏ sót {{ s.missed || 0 }}</Badge></div>
              <div v-if="Object.keys(s.per || {}).length" class="sm:col-span-2"><h3 class="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Ký tự cần ôn</h3><MorseCharBars :items="Object.entries(s.per || {}).filter(([, pair]) => pair[0] > pair[1]).map(([character, pair]) => ({ c: character, acc: pair[1] / pair[0] })).sort((a, b) => a.acc - b.acc).slice(0, 12)" /></div>
              <p v-if="s.sec" class="text-xs text-muted-foreground">Thời gian làm bài: {{ Math.max(1, Math.round(s.sec / 60)) }} phút.</p>
            </div>
          </details>
        </div>
      </CardContent>
    </Card>
    <Card v-if="confusions.length">
      <CardHeader><CardTitle>Các cặp hay nhầm trong bài thi</CardTitle><CardDescription>Cộng dồn các lần nhập nhầm trên những bài thi đã hoàn thành.</CardDescription></CardHeader>
      <CardContent class="flex flex-wrap gap-2"><Badge v-for="([pair, count]) in confusions" :key="pair" variant="outline">{{ pair }} · {{ count }} lần</Badge></CardContent>
    </Card>
  </div>
</template>
