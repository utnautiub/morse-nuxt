<script setup lang="ts">
import { Repeat, Square } from '@lucide/vue'
import { buildTimeline, patternOf } from '~/utils/morse'
import { toPlayOpts, toTimingOpts } from '~/utils/audio'

/** Gõ ký tự bất kỳ để nghe ngay và xem dạng tín hiệu. */
const settings = useSettingsStore()
const player = useMorsePlayer()
const txt = ref('')
const chars = computed(() => [...txt.value].filter(c => c !== ' ' && patternOf(c, settings.s.abbrev)))
const hasDigits = computed(() => /\d/.test(txt.value))
const timing = () => toTimingOpts(settings.s, { charSpace: 1, wordSpace: 1 })

function onInput(e: Event) {
  const el = e.target as HTMLInputElement
  const v = el.value.toUpperCase().replace(/[^A-Z0-9.,?/=+()@ ]/g, '').slice(0, 40)
  const added = v.length > txt.value.length ? v.slice(txt.value.length) : ''
  txt.value = v; el.value = v
  if (added.trim()) player.play(buildTimeline(added, timing()), toPlayOpts(settings.s))
}
const playAll = () => { if (txt.value.trim()) player.play(buildTimeline(txt.value, timing()), toPlayOpts(settings.s)) }
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Gõ chữ cái hoặc số bất kỳ và nghe tín hiệu</CardTitle>
      <CardDescription>Mỗi ký tự bạn gõ sẽ được phát ngay, kèm dạng tín hiệu bên dưới.</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <input
        :value="txt"
        class="h-14 w-full rounded-md border border-input bg-card px-3 font-mono text-2xl tracking-widest focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/20"
        placeholder="Gõ thử: SOS" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Ký tự cần phát"
        @input="onInput"
      />
      <div class="flex flex-wrap items-center justify-between gap-3">
        <MorseLamp :on="player.lamp.value" />
        <div class="flex gap-2">
          <Button :disabled="!txt.trim()" @click="playAll"><Repeat />Phát cả dòng</Button>
          <Button v-if="player.playing.value" variant="outline" @click="player.stop()"><Square />Dừng</Button>
        </div>
      </div>
      <div class="flex min-h-22 flex-wrap content-start gap-2">
        <p v-if="!chars.length" class="text-sm text-muted-foreground">Dạng tín hiệu của từng ký tự sẽ hiện ở đây.</p>
        <MorseGlyph v-for="(c, i) in chars" :key="i" :ch="c" :abbrev="settings.s.abbrev" big />
      </div>
    </CardContent>
  </Card>
</template>
