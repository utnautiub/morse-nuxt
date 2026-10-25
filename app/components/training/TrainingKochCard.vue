<script setup lang="ts">
import { Play } from '@lucide/vue'
import { buildTimeline, KOCH } from '~/utils/morse'
import { toPlayOpts, toTimingOpts } from '~/utils/audio'
import type { TrainingState } from '~/composables/useTraining'

/** Koch: bắt đầu 2 ký tự, thêm dần khi đạt 90%. Mức được nhớ để lần sau học tiếp. */
const props = defineProps<{ t: TrainingState }>()
const settings = useSettingsStore()
const player = useMorsePlayer()
const learned = computed(() => KOCH.slice(0, props.t.P.level + 1))
const fresh = computed(() => KOCH[props.t.P.level]!)
const customChars = computed(() => props.t.customKochChars)
const hear = (c: string) => player.play(buildTimeline(c, toTimingOpts(settings.s, { charSpace: 1, wordSpace: 1 })), toPlayOpts(settings.s))
const hearCustom = () => { if (customChars.value.length) player.play(buildTimeline(customChars.value.join(' '), toTimingOpts(settings.s, { charSpace: 1, wordSpace: 1 })), toPlayOpts(settings.s)) }
const state = (i: number) => (i < props.t.P.level + 1 ? (i === props.t.P.level ? 'new' : 'on') : 'off')
</script>

<template>
  <Card>
    <CardHeader class="flex-row flex-wrap items-start justify-between gap-4 max-sm:flex-col">
      <div class="min-w-0">
        <CardTitle>{{ customChars.length ? 'Bài luyện Koch tùy chỉnh' : `Mức ${t.P.level} / ${KOCH.length - 1}` }}</CardTitle>
        <CardDescription v-if="customChars.length">Tập trung vào {{ customChars.join(' và ') }}. Bản điện trong bài này chỉ dùng các ký tự đã chọn.</CardDescription>
        <CardDescription v-else><span class="inline-flex flex-wrap items-center gap-2">Đang học {{ learned.length }} ký tự. Ký tự mới nhất: <b class="font-mono">{{ fresh }}</b><MorsePattern :ch="fresh" :abbrev="settings.s.abbrev" compact :label="`Mã Morse của ký tự ${fresh}`" />. Mức này được nhớ để lần sau học tiếp.</span></CardDescription>
      </div>
      <div class="flex flex-wrap gap-2">
        <template v-if="customChars.length">
          <Button variant="outline" size="sm" @click="hearCustom"><Play />Nghe hai ký tự</Button>
          <NuxtLink to="/train/koch" class="inline-flex min-h-9 items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium no-underline transition hover:bg-muted">Trở về lộ trình Koch</NuxtLink>
        </template>
        <template v-else>
          <Button variant="outline" size="sm" :disabled="t.P.level <= 1" @click="t.prevLevel()">Mức trước</Button>
          <Button variant="outline" size="sm" :disabled="t.P.level >= KOCH.length - 1" @click="t.nextLevel()">Mức sau</Button>
          <Button variant="secondary" size="sm" @click="hear(fresh)"><Play />Nghe ký tự mới</Button>
        </template>
      </div>
    </CardHeader>
    <CardContent>
      <div v-if="customChars.length" class="koch-custom-focus">
        <div v-for="character in customChars" :key="character" class="koch-custom-character">
          <b>{{ character }}</b>
          <MorsePattern :ch="character" :abbrev="settings.s.abbrev" big :label="`Mã Morse của ký tự ${character}`" />
          <Button variant="outline" size="sm" @click="hear(character)"><Play class="size-3.5" />Nghe riêng</Button>
        </div>
        <p class="text-xs leading-5 text-muted-foreground">Gợi ý: nghe từng mã riêng trước, sau đó phát bản điện hỗn hợp và tự gõ nội dung vào ô thu bên dưới.</p>
      </div>
      <div v-else class="flex flex-wrap gap-1.5">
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
