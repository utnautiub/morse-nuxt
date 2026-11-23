<script setup lang="ts">
import { AudioLines, Gauge, Sparkles, Timer } from '@lucide/vue'
import { TRAIN_TITLES, TRAIN_VARIANTS, type TrainVariant } from '~/config/training'

/** Trang luyện thu: khi bắt đầu phát, bố cục chuyển sang vùng nhập tập trung thay vì cuộn xuống. */
const props = defineProps<{ variant: TrainVariant }>()
const t = useTraining(props.variant)
const head = TRAIN_TITLES[props.variant]
const modeLinks = [
  { variant: 'speed' as const, label: 'Theo tốc độ', icon: Gauge },
  { variant: 'farnsworth' as const, label: 'Farnsworth', icon: Timer },
  { variant: 'koch' as const, label: 'Học theo Koch', icon: AudioLines },
  { variant: 'adaptive' as const, label: 'Luyện thông minh', icon: Sparkles },
].filter(item => TRAIN_VARIANTS.includes(item.variant))
useAiPageContext(() => ({
  data: {
    method: props.variant,
    groups: t.P.count,
    ...(props.variant === 'koch' ? { kochLevel: t.P.level } : {}),
    ...(t.focusCharacters.length ? { focusCharacters: t.focusCharacters.join('') } : {}),
    // Chỉ sau khi chấm mới có kết quả; nội dung bản điện không gửi trước khi người học kiểm tra.
    ...(t.res ? { lastResultAccuracyPercent: Math.round(t.res.acc * 100), correct: t.res.correct, wrong: t.res.wrong, missed: t.res.missed } : {}),
  },
  suggestions: t.res ? ['Phân tích lỗi bài thu vừa rồi', 'Mình có nên tăng tốc độ chưa?'] : [],
}))
</script>

<template>
  <div class="training-view flex flex-col gap-6" data-guide="page-root" :class="{ 'is-training-focus': t.focusMode }">
    <div class="training-page-heading" data-guide="training-intro"><LayoutPageHead :title="head.title" :desc="head.desc" /></div>
    <section v-if="t.focusCharacters.length" class="training-focus-banner flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/[.035] px-4 py-3">
      <div class="min-w-0"><b class="text-sm">Bài luyện theo đề xuất cá nhân</b><p class="mt-1 text-xs text-muted-foreground">Bản điện chỉ dùng các ký tự: <span class="font-mono font-semibold text-foreground">{{ t.focusCharacters.join(' · ') }}</span></p></div>
      <NuxtLink :to="`/train/${variant}`" class="shrink-0 text-xs font-medium text-primary underline-offset-4 hover:underline">Bỏ giới hạn ký tự</NuxtLink>
    </section>
    <nav class="training-mode-switcher" aria-label="Chuyển phương pháp luyện tập" data-guide="training-methods">
      <span class="training-mode-switcher-label">ĐỔI CÁCH LUYỆN</span>
      <div class="training-mode-switcher-options">
        <NuxtLink
          v-for="item in modeLinks"
          :key="item.variant"
          :to="`/train/${item.variant}`"
          class="training-mode-switcher-link"
          :class="{ 'is-active': variant === item.variant }"
          :aria-current="variant === item.variant ? 'page' : undefined"
        ><component :is="item.icon" class="size-4" /><span>{{ item.label }}</span></NuxtLink>
      </div>
    </nav>
    <div v-if="variant === 'koch'" class="training-focus-prelude"><TrainingKochCard :t="t" /></div>
    <div v-if="variant === 'adaptive'" class="training-focus-prelude"><TrainingAdaptiveCard :t="t" /></div>
    <div class="training-workspace grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]" :class="{ 'is-focus-mode': t.focusMode }">
      <div class="training-workspace-main flex min-w-0 flex-col gap-5" data-guide="training-main">
        <div class="training-block training-block-message"><TrainingMessageCard :t="t" /></div>
        <div class="training-block training-block-typed"><TrainingTypedCard :t="t" /></div>
        <div class="training-block training-block-read"><TrainingReadCard :t="t" /></div>
      </div>
      <div class="training-workspace-side flex min-w-0 flex-col gap-5">
        <div class="training-params-slot" data-guide="training-params"><TrainingParamsCard :t="t" /></div>
        <div class="training-audio-slot" data-guide="training-audio">
          <Card>
            <CardHeader>
              <CardTitle>Tốc độ, âm thanh và nhiễu</CardTitle>
              <CardDescription>Chọn hoàn cảnh thu để luyện sát điều kiện thật.</CardDescription>
            </CardHeader>
            <CardContent><SettingsAudioPanel /></CardContent>
          </Card>
        </div>
        <div class="training-export-slot"><TrainingExportCard :t="t" /></div>
      </div>
    </div>
  </div>
</template>
