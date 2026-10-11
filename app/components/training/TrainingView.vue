<script setup lang="ts">
import { TRAIN_TITLES, type TrainVariant } from '~/config/training'

/** Trang luyện thu: ghép các thẻ; toàn bộ logic nằm trong composables/useTraining.ts. */
const props = defineProps<{ variant: TrainVariant }>()
const t = useTraining(props.variant)
const head = TRAIN_TITLES[props.variant]
</script>

<template>
  <div class="flex flex-col gap-6">
    <LayoutPageHead :title="head.title" :desc="head.desc" />
    <TrainingKochCard v-if="variant === 'koch'" :t="t" />
    <TrainingAdaptiveCard v-if="variant === 'adaptive'" :t="t" />
    <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div class="flex min-w-0 flex-col gap-5">
        <TrainingMessageCard :t="t" />
        <TrainingTypedCard :t="t" />
        <TrainingReadCard :t="t" />
      </div>
      <div class="flex min-w-0 flex-col gap-5">
        <TrainingParamsCard :t="t" />
        <Card>
          <CardHeader>
            <CardTitle>Tốc độ, âm thanh và nhiễu</CardTitle>
            <CardDescription>Chọn hoàn cảnh thu để luyện sát điều kiện thật.</CardDescription>
          </CardHeader>
          <CardContent><SettingsAudioPanel /></CardContent>
        </Card>
        <TrainingExportCard :t="t" />
      </div>
    </div>
  </div>
</template>
