<script setup lang="ts">
import { ArrowRight, BookOpen, Gauge, Trophy } from '@lucide/vue'
import type { Session } from '~/types'

useHead({ title: 'Thi kiểm tra Morse' })
const sessions = useSessionsStore()
const exams = computed(() => sessions.all.filter(s => s.mode === 'exam-basic' || s.mode === 'exam-advanced' || s.mode === 'exam-self'))
const averageAccuracy = computed(() => exams.value.length ? Math.round(exams.value.reduce((sum, item) => sum + item.acc, 0) / exams.value.length * 100) : null)
const bestAccuracy = computed(() => exams.value.length ? Math.round(Math.max(...exams.value.map(item => item.acc)) * 100) : null)
const latest = computed(() => exams.value[0] as Session | undefined)
const dateOf = (ts: number) => new Date(ts).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
</script>

<template>
  <div class="flex flex-col gap-6" data-guide="page-root">
    <div data-guide="exam-intro"><LayoutPageHead title="Thi kiểm tra Morse" desc="Bài kiểm tra cá nhân gồm hai đợt: chữ cái và chữ số. Nghe tín hiệu rồi nhập ngay vào bảng điện." /></div>

    <section class="grid items-stretch gap-4 lg:grid-cols-2" aria-label="Chọn cấp độ thi" data-guide="exam-levels">
      <Card class="flex flex-col">
        <CardHeader>
          <div class="mb-2 flex items-center gap-2"><span class="grid size-10 place-items-center rounded-xl border bg-muted/60"><BookOpen class="size-5" /></span><Badge variant="outline">Cấp độ 1</Badge></div>
          <CardTitle>Thi cơ bản</CardTitle>
          <CardDescription>Dành cho người mới, ưu tiên nghe rõ và ghi đúng từng ký tự.</CardDescription>
        </CardHeader>
        <CardContent class="flex flex-1 flex-col gap-4">
          <div class="grid grid-cols-3 gap-2 text-sm">
            <div class="rounded-lg border p-3"><span class="block text-xs text-muted-foreground">Tốc độ</span><b class="mt-1 block font-mono">15–45</b><span class="text-xs text-muted-foreground">chữ/phút</span></div>
            <div class="rounded-lg border p-3"><span class="block text-xs text-muted-foreground">Mặc định</span><b class="mt-1 block font-mono">15</b><span class="text-xs text-muted-foreground">chữ/phút</span></div>
            <div class="rounded-lg border p-3"><span class="block text-xs text-muted-foreground">Bài thi</span><b class="mt-1 block font-mono">60</b><span class="text-xs text-muted-foreground">ký tự</span></div>
          </div>
          <p class="text-sm leading-6 text-muted-foreground">Đợt 1 gồm 30 chữ cái A–Z. Đợt 2 gồm 30 chữ số 0–9. Hai đợt được chấm chung thành một kết quả.</p>
          <NuxtLink to="/exam/basic" class="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground no-underline transition-colors hover:bg-primary/90">Thi cơ bản <ArrowRight class="size-4" /></NuxtLink>
        </CardContent>
      </Card>

      <Card class="flex flex-col">
        <CardHeader>
          <div class="mb-2 flex items-center gap-2"><span class="grid size-10 place-items-center rounded-xl border bg-muted/60"><Gauge class="size-5" /></span><Badge variant="outline">Cấp độ 2</Badge></div>
          <CardTitle>Thi nâng cao</CardTitle>
          <CardDescription>Cho người đã quen nhận diện mã Morse ở nhịp nhanh hơn.</CardDescription>
        </CardHeader>
        <CardContent class="flex flex-1 flex-col gap-4">
          <div class="grid grid-cols-3 gap-2 text-sm">
            <div class="rounded-lg border p-3"><span class="block text-xs text-muted-foreground">Tốc độ</span><b class="mt-1 block font-mono">45–250</b><span class="text-xs text-muted-foreground">chữ/phút</span></div>
            <div class="rounded-lg border p-3"><span class="block text-xs text-muted-foreground">Mặc định</span><b class="mt-1 block font-mono">65</b><span class="text-xs text-muted-foreground">chữ/phút</span></div>
            <div class="rounded-lg border p-3"><span class="block text-xs text-muted-foreground">Bài thi</span><b class="mt-1 block font-mono">60</b><span class="text-xs text-muted-foreground">ký tự</span></div>
          </div>
          <p class="text-sm leading-6 text-muted-foreground">Bố cục bảng điện giữ nguyên như bài cơ bản. Có thể tắt hiệu ứng điền ký tự để tập trung khi thi ở tốc độ cao.</p>
          <NuxtLink to="/exam/advanced" class="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-lg border bg-card px-4 text-sm font-semibold text-foreground no-underline transition-colors hover:bg-muted">Thi nâng cao <ArrowRight class="size-4" /></NuxtLink>
        </CardContent>
      </Card>
    </section>

    <Card data-guide="exam-standard">
      <CardHeader>
        <div class="mb-1 flex items-center gap-2"><Badge variant="outline">Theo bản gốc</Badge></div>
        <CardTitle>Thi chuẩn như bản gốc</CardTitle>
        <CardDescription>Bản điện mẫu rồi chính thức, chữ rồi số, mỗi phần 50 nhóm có đầu điện; phát ở 75 hoặc 40 chữ/phút, nhập lại vào phiếu trong 30 phút và chấm theo nhóm.</CardDescription>
      </CardHeader>
      <CardContent><NuxtLink to="/exam/standard" class="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground no-underline transition-colors hover:bg-primary/90">Vào thi chuẩn <ArrowRight class="size-4" /></NuxtLink></CardContent>
    </Card>

    <Card data-guide="exam-history">
      <CardHeader class="flex-row flex-wrap items-center justify-between gap-3">
        <div><CardTitle>Thống kê thi</CardTitle><CardDescription>{{ exams.length }} bài thi đã hoàn thành</CardDescription></div>
        <NuxtLink to="/exam/stats" class="inline-flex items-center gap-1.5 text-sm font-medium text-primary no-underline hover:underline">Xem chi tiết <ArrowRight class="size-4" /></NuxtLink>
      </CardHeader>
      <CardContent>
        <div v-if="exams.length" class="grid gap-3 sm:grid-cols-3">
          <div class="rounded-lg border p-4"><span class="text-xs text-muted-foreground">Số bài đã thi</span><div class="mt-1 font-mono text-2xl font-semibold">{{ exams.length }}</div></div>
          <div class="rounded-lg border p-4"><span class="text-xs text-muted-foreground">Độ chính xác trung bình</span><div class="mt-1 font-mono text-2xl font-semibold">{{ averageAccuracy }}%</div></div>
          <div class="rounded-lg border p-4"><span class="text-xs text-muted-foreground">Kết quả tốt nhất</span><div class="mt-1 font-mono text-2xl font-semibold">{{ bestAccuracy }}%</div></div>
        </div>
        <div v-else class="flex flex-col items-center gap-3 py-7 text-center">
          <span class="grid size-11 place-items-center rounded-full border bg-muted/50"><Trophy class="size-5 text-muted-foreground" /></span>
          <div><p class="font-medium">Chưa có kết quả thi</p><p class="mt-1 text-sm text-muted-foreground">Kết quả sẽ xuất hiện ở đây sau khi hoàn thành cả hai đợt.</p></div>
        </div>
        <p v-if="latest" class="mt-4 border-t pt-3 text-xs text-muted-foreground">Lần gần nhất: {{ latest.mode === 'exam-advanced' ? 'Thi nâng cao' : 'Thi cơ bản' }} · {{ Math.round(latest.acc * 100) }}% · {{ dateOf(latest.ts) }}</p>
      </CardContent>
    </Card>
  </div>
</template>
