<script setup lang="ts">
import { CalendarDays } from '@lucide/vue'
import { dailySeries } from '~/utils/stats'

/** Lịch hoạt động N tuần (kiểu GitHub): mỗi ô một ngày, càng đậm càng luyện nhiều. */
const props = withDefaults(defineProps<{ weeks?: number }>(), { weeks: 20 })
const sessions = useSessionsStore()
const all = computed(() => sessions.all)
const streak = computed(() => sessions.streak)

const heat = computed(() => {
  const W = props.weeks
  const days = dailySeries(all.value, W * 7 + 6)
  const lastDow = (days[days.length - 1]!.d.getDay() + 6) % 7 // 0 = T2
  const start = days.length - (W - 1) * 7 - lastDow - 1
  const cols: ({ key: string; d: Date; min: number } | null)[][] = []
  for (let w = 0; w < W; w++) {
    const col = []
    for (let k = 0; k < 7; k++) { const d = days[start + w * 7 + k]; col.push(d && (w < W - 1 || k <= lastDow) ? d : null) }
    cols.push(col)
  }
  return cols
})
const activeDays = computed(() => heat.value.flat().filter(d => d && d.min > 0).length)
const totalHours = computed(() => all.value.reduce((t, s) => t + (s.sec || 0), 0) / 3600)
const heatClass = (m: number) => m <= 0 ? 'bg-muted' : m < 10 ? 'bg-primary/25' : m < 20 ? 'bg-primary/50' : m < 40 ? 'bg-primary/75' : 'bg-primary'
const monthLabel = (col: ({ d: Date } | null)[], i: number) => {
  const d = col.find(Boolean)?.d
  if (!d) return ''
  const prev = heat.value[i - 1]?.find(Boolean)?.d
  return !prev || prev.getMonth() !== d.getMonth() ? `Th${d.getMonth() + 1}` : ''
}
const todayText = computed(() => streak.value.today ? 'Hôm nay bạn đã luyện, giữ vững chuỗi nhé.' : streak.value.current ? `Luyện hôm nay để giữ chuỗi ${streak.value.current} ngày.` : 'Bắt đầu một buổi ngắn hôm nay để mở chuỗi ngày luyện.')
</script>

<template>
  <Card>
    <CardHeader class="flex-row items-start justify-between gap-3">
      <div><CardTitle class="flex items-center gap-2"><CalendarDays class="size-5" />Hoạt động {{ weeks }} tuần</CardTitle><CardDescription>{{ todayText }}</CardDescription></div>
      <div class="shrink-0 text-right text-xs text-muted-foreground"><b class="font-mono text-base text-foreground">{{ activeDays }}</b> ngày luyện<br><b class="font-mono text-foreground">{{ totalHours.toFixed(1) }}</b> giờ tổng · {{ all.length }} buổi</div>
    </CardHeader>
    <CardContent>
      <div class="grid grid-flow-col gap-[3px]" :style="{ gridTemplateColumns: `auto repeat(${weeks}, minmax(0, 1fr))`, gridTemplateRows: 'auto repeat(7, auto)' }">
        <span v-for="(l, k) in ['', 'T2', '', 'T4', '', 'T6', '', 'CN']" :key="`l${k}`" class="flex items-center pr-1.5 text-[10px] leading-none text-muted-foreground">{{ l }}</span>
        <template v-for="(col, i) in heat" :key="i">
          <span class="h-4 overflow-visible whitespace-nowrap text-[10px] leading-4 text-muted-foreground">{{ monthLabel(col, i) }}</span>
          <span v-for="(d, k) in col" :key="k" class="aspect-square w-full rounded-[3px]" :class="d ? heatClass(d.min) : 'bg-transparent'"
            :title="d ? `${d.d.toLocaleDateString('vi-VN')}: ${d.min ? Math.max(1, Math.round(d.min)) + ' phút' : 'không luyện'}` : ''" />
        </template>
      </div>
      <div class="mt-3 flex items-center justify-end gap-1 text-[10px] text-muted-foreground">Ít<span v-for="m in [0, 5, 15, 30, 60]" :key="m" class="size-[11px] rounded-[2px]" :class="heatClass(m)" />Nhiều</div>
    </CardContent>
  </Card>
</template>
