<script setup lang="ts">
import type { DayStat } from '~/types'

/** Biểu đồ độ chính xác (%) và tốc độ (ký tự/phút) theo ngày, 7 hoặc 30 ngày. */
defineProps<{ series: DayStat[]; accTarget: number; cpmTarget: number }>()
const range = defineModel<string>('range', { default: '7' })
</script>

<template>
  <Card>
    <CardHeader class="flex-row flex-wrap items-start justify-between gap-4 max-sm:flex-col">
      <div><CardTitle>Tiến bộ theo ngày</CardTitle><CardDescription>Độ chính xác và tốc độ trung bình mỗi ngày luyện.</CardDescription></div>
      <Segmented v-model="range" :options="[{ value: '7', label: '7 ngày' }, { value: '30', label: '30 ngày' }]" />
    </CardHeader>
    <CardContent class="flex flex-col gap-5">
      <div>
        <h4 class="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Độ chính xác (%)</h4>
        <MorseTrendChart :data="series" field="acc" :scale="100" unit="%" :target="accTarget" :max="100" title="Độ chính xác theo ngày" />
      </div>
      <div>
        <h4 class="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Tốc độ (ký tự/phút)</h4>
        <MorseTrendChart :data="series" field="cpm" :target="cpmTarget" title="Tốc độ theo ngày" />
      </div>
    </CardContent>
  </Card>
</template>
