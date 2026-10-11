<script setup lang="ts">
import { Play } from 'lucide-vue-next'
import { buildTimeline, KOCH, MORSE } from '~/utils/morse'
import { toPlayOpts, toTimingOpts } from '~/utils/audio'
import type { TrainingState } from '~/composables/useTraining'

/** Koch: bắt đầu 2 ký tự, thêm dần khi đạt 90%. Mức được nhớ để lần sau học tiếp. */
const props = defineProps<{ t: TrainingState }>()
const settings = useSettingsStore()
const player = useMorsePlayer()
const learned = computed(() => KOCH.slice(0, props.t.P.level + 1))
const fresh = computed(() => KOCH[props.t.P.level]!)
const hear = (c: string) => player.play(buildTimeline(c, toTimingOpts(settings.s, { charSpace: 1, wordSpace: 1 })), toPlayOpts(settings.s))
const state = (i: number) => (i < props.t.P.level + 1 ? (i === props.t.P.level ? 'new' : 'on') : 'off')
</script>

<template>
  <Card>
    <CardHeader class="flex-row flex-wrap items-start justify-between gap-4 max-sm:flex-col">
      <div>
        <CardTitle>Mức {{ t.P.level }} / {{ KOCH.length - 1 }}</CardTitle>
        <CardDescription>Đang học {{ learned.length }} ký tự. Ký tự mới nhất: <b class="font-mono">{{ fresh }}</b> ({{ MORSE[fresh] }}). Mức này được nhớ để lần sau học tiếp.</CardDescription>
      </div>
      <div class="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" :disabled="t.P.level <= 1" @click="t.prevLevel()">Mức trước</Button>
        <Button variant="outline" size="sm" :disabled="t.P.level >= KOCH.length - 1" @click="t.nextLevel()">Mức sau</Button>
        <Button variant="secondary" size="sm" @click="hear(fresh)"><Play />Nghe ký tự mới</Button>
      </div>
    </CardHeader>
    <CardContent>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="(c, i) in KOCH"
          :key="c + i"
          type="button"
          class="size-9 rounded-md border font-mono font-bold"
          :class="{
            'bg-primary text-primary-foreground border-primary': state(i) === 'new',
            'bg-secondary text-foreground border-input': state(i) === 'on',
            'text-muted-foreground/55 cursor-default': state(i) === 'off',
          }"
          :aria-label="`Ký tự ${c}`"
          @click="i <= t.P.level && hear(c)"
        >{{ c }}</button>
      </div>
    </CardContent>
  </Card>
</template>
