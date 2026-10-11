<script setup lang="ts">
import type { DayStat } from '~/types'

/** Mục tiêu luyện tập: tốc độ đạt ngưỡng chính xác, phút mỗi ngày, 7 ngày gần nhất. */
const props = defineProps<{ bestCpm: number; todayMin: number; week: DayStat[] }>()
const settings = useSettingsStore()
const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const reached = computed(() => props.bestCpm >= settings.goals.cpm)
const dayClass = (d: DayStat) => (d.min >= settings.goals.minutes ? 'bg-success border-success' : d.count ? 'bg-accent/35 border-accent/60' : 'bg-secondary')
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Mục tiêu luyện tập</CardTitle>
      <CardDescription>{{ reached ? 'Bạn đã đạt mục tiêu tốc độ. Hãy nâng mục tiêu lên.' : 'Đặt mục tiêu để theo dõi tiến độ.' }}</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <Field label="Tốc độ mục tiêu" :right="settings.goals.cpm + ' ký tự/phút'">
        <Slider :model-value="settings.goals.cpm" :min="25" :max="250" :step="5" aria-label="Tốc độ mục tiêu" @update:model-value="settings.setGoals({ cpm: $event })" />
      </Field>
      <Field label="Độ chính xác tối thiểu" :right="settings.goals.acc + '%'">
        <Slider :model-value="settings.goals.acc" :min="70" :max="100" aria-label="Độ chính xác" @update:model-value="settings.setGoals({ acc: $event })" />
      </Field>
      <Field label="Số phút luyện mỗi ngày" :right="settings.goals.minutes + ' phút'">
        <Slider :model-value="settings.goals.minutes" :min="5" :max="60" :step="5" aria-label="Phút mỗi ngày" @update:model-value="settings.setGoals({ minutes: $event })" />
      </Field>
      <div class="flex flex-col gap-3">
        <div>
          <div class="flex justify-between text-sm"><span>Tốc độ đạt ≥ {{ settings.goals.acc }}%</span><b class="font-mono text-[13px]">{{ bestCpm || 0 }}/{{ settings.goals.cpm }}</b></div>
          <Progress :value="(bestCpm / settings.goals.cpm) * 100" />
        </div>
        <div>
          <div class="flex justify-between text-sm"><span>Hôm nay</span><b class="font-mono text-[13px]">{{ Math.round(todayMin) }}/{{ settings.goals.minutes }} phút</b></div>
          <Progress :value="(todayMin / settings.goals.minutes) * 100" />
        </div>
      </div>
      <div class="grid grid-cols-7 gap-1.5" aria-label="7 ngày gần nhất">
        <div v-for="d in week" :key="d.key" class="flex flex-col items-center gap-1" :title="`${d.min.toFixed(0)} phút`">
          <i class="aspect-square w-full max-w-9 rounded-lg border" :class="dayClass(d)" />
          <small class="text-[11px] text-muted-foreground">{{ DOW[d.d.getDay()] }}</small>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
