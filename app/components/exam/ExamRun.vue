<script setup lang="ts">
import { ArrowRight, Check, Play, Square } from 'lucide-vue-next'
import { EXAM_STEPS } from '~/config/exam'
import type { ExamState } from '~/composables/useExam'

/** Làm bài: thanh các bước, nghe bản điện (bước 1–4), nhập số liệu (bước 5). */
const props = defineProps<{ e: ExamState }>()
const playLabel = computed(() => (props.e.played ? (props.e.locked ? 'Đã phát' : 'Phát lại') : 'Bắt đầu phát'))
</script>

<template>
  <div class="flex flex-col gap-5">
    <div class="flex gap-2 max-sm:overflow-x-auto max-sm:pb-1" role="list">
      <div
        v-for="(s, i) in EXAM_STEPS"
        :key="s.key"
        role="listitem"
        class="flex flex-none items-center gap-2 rounded-full border bg-card py-1.5 pr-3.5 pl-1.5 text-sm text-muted-foreground"
        :class="{ 'border-primary font-semibold text-foreground': i === e.step }"
      >
        <span
          class="grid size-6 place-items-center rounded-full bg-secondary text-xs font-bold text-foreground"
          :class="{ 'bg-primary text-primary-foreground': i === e.step, 'bg-success/20 text-success': i < e.step }"
        ><Check v-if="i < e.step" class="size-3.5" /><template v-else>{{ i + 1 }}</template></span>
        <span>{{ s.short }}</span>
      </div>
    </div>

    <Card v-if="e.step < 4">
      <CardHeader><CardTitle>{{ e.stepDef.title }}</CardTitle><CardDescription>{{ e.stepDef.text }}</CardDescription></CardHeader>
      <CardContent class="flex flex-col gap-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <MorseLamp :on="e.player.lamp" />
          <Badge variant="outline">{{ e.cpm }} chữ, số/phút</Badge>
        </div>
        <MorsePlayProgress :elapsed="e.player.elapsed" :total="e.player.total || 0" />
        <div class="flex flex-wrap gap-2">
          <Button v-if="!e.player.playing" :disabled="e.locked" data-testid="step-play" @click="e.playStep()"><Play />{{ playLabel }}</Button>
          <Button v-else variant="destructive" @click="e.player.stop()"><Square />Dừng phát</Button>
          <Button :variant="e.played ? 'default' : 'outline'" :disabled="e.player.playing" data-testid="step-next" @click="e.next()">Tiếp tục<ArrowRight /></Button>
        </div>
        <MorseHotkeyHint :items="[['Space', 'phát/dừng'], ['Enter', e.played ? 'tiếp tục' : 'bắt đầu phát'], ['Esc', 'dừng']]" />
      </CardContent>
    </Card>
    <ExamEntry v-else :e="e" />
  </div>
</template>
