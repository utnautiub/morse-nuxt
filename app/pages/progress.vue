<script setup lang="ts">
import { Clock, Flame, Percent, Trophy } from 'lucide-vue-next'
import { dailySeries } from '~/utils/stats'

useHead({ title: 'Tiến bộ' })
const settings = useSettingsStore()
const sessions = useSessionsStore()

const range = ref('7')
const days = computed(() => Number(range.value))
const series = computed(() => dailySeries(sessions.all, days.value))
const week = computed(() => dailySeries(sessions.all, 7))
const st = computed(() => sessions.streak)

const inRange = computed(() => series.value.reduce((t, d) => ({ n: t.n + d.n, ok: t.ok + (d.acc || 0) * d.n, c: t.c + d.count }), { n: 0, ok: 0, c: 0 }))
const accAvg = computed(() => (inRange.value.n ? inRange.value.ok / inRange.value.n : null))
const minutes7 = computed(() => week.value.reduce((t, d) => t + d.min, 0))
const todayMin = computed(() => week.value[week.value.length - 1]?.min ?? 0)
/** Tốc độ cao nhất (30 ngày) trong các bài đạt độ chính xác mục tiêu. */
const bestCpm = computed(() => {
  const since = Date.now() - 30 * 864e5
  return Math.max(0, ...sessions.all.filter(s => s.mode !== 'quiz' && s.cpm && s.ts >= since && !s.legacy && s.acc >= settings.goals.acc / 100).map(s => s.cpm as number))
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <LayoutPageHead title="Tiến bộ" desc="Lịch sử luyện tập, biểu đồ tiến bộ, ký tự yếu và mục tiêu của bạn. Dữ liệu lưu trên thiết bị, không cần mạng." />
    <div class="grid grid-cols-4 gap-3.5 max-lg:grid-cols-2">
      <ProgressTile :icon="Flame" label="Chuỗi ngày luyện" :value="st.current" unit="ngày" :sub="`Dài nhất ${st.best} ngày${st.today ? ' · hôm nay đã luyện' : ''}`" :hot="st.current >= 3" />
      <ProgressTile :icon="Clock" label="Thời gian luyện" :value="Math.round(minutes7)" unit="phút / 7 ngày" :sub="`Tổng cộng ${Math.round(st.totalMin)} phút`" />
      <ProgressTile :icon="Percent" :label="`Chính xác ${days} ngày`" :value="accAvg == null ? '–' : Math.round(accAvg * 100)" :unit="accAvg == null ? '' : '%'" :sub="`${inRange.c} bài trong khoảng`" />
      <ProgressTile :icon="Trophy" label="Tốc độ tốt nhất" :value="bestCpm || '–'" :unit="bestCpm ? 'ký tự/phút' : ''" :sub="`Khi đạt ≥ ${settings.goals.acc}% (30 ngày)`" />
    </div>
    <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div class="flex min-w-0 flex-col gap-5">
        <ProgressChartsCard v-model:range="range" :series="series" :acc-target="settings.goals.acc" :cpm-target="settings.goals.cpm" />
        <ProgressHistoryCard :sessions="sessions.all" />
      </div>
      <div class="flex min-w-0 flex-col gap-5">
        <ProgressGoalsCard :best-cpm="bestCpm" :today-min="todayMin" :week="week" />
        <ProgressWeakCard />
      </div>
    </div>
  </div>
</template>
