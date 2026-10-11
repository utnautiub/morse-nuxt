<script setup lang="ts">
import { ArrowLeftRight, Play, Target } from 'lucide-vue-next'
import { buildTimeline, GROUPS, groupById } from '~/utils/morse'
import { toPlayOpts, toTimingOpts } from '~/utils/audio'

/** Bảng mã chia nhóm dễ nhớ; nhấn ký tự để nghe. */
const emit = defineEmits<{ (e: 'practice', pool: string): void }>()
const settings = useSettingsStore()
const player = useMorsePlayer()
const gid = ref('len')
const group = computed(() => groupById(gid.value) ?? GROUPS[0]!)
const timing = () => toTimingOpts(settings.s, { abbrev: !!group.value.abbrev, charSpace: 1, wordSpace: 1 })
const play = (c: string) => player.play(buildTimeline(c, timing()), toPlayOpts(settings.s))
const playRow = (chars: string[]) => player.play(buildTimeline(chars.join(' '), timing()), toPlayOpts(settings.s))
const isPairRow = (chars: string[]) => !!group.value.pair && chars.length === 2
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Bảng mã theo nhóm</CardTitle>
      <CardDescription>Chọn một cách chia nhóm. Nhấn vào ký tự để nghe, hoặc nhấn “Nghe cả hàng”.</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-5">
      <div class="flex gap-1.5 overflow-x-auto pb-1" role="tablist">
        <button
          v-for="g in GROUPS"
          :key="g.id"
          type="button"
          role="tab"
          :aria-selected="gid === g.id"
          class="shrink-0 rounded-full border border-input bg-card px-3.5 py-1.5 text-sm font-medium text-muted-foreground aria-selected:border-primary aria-selected:bg-primary aria-selected:text-primary-foreground"
          @click="gid = g.id"
        >{{ g.title }}</button>
      </div>
      <p class="max-w-prose text-sm text-muted-foreground">{{ group.desc }}</p>

      <div class="flex flex-wrap gap-3">
        <div v-for="(r, i) in group.rows" :key="gid + i" class="flex flex-col gap-1.5" :class="isPairRow(r.chars) ? 'w-auto' : 'w-full'">
          <div v-if="r.label || !group.pair" class="flex min-h-8 items-center justify-between gap-2">
            <h4 v-if="r.label" class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{{ r.label }}</h4>
            <Button v-if="!group.pair" variant="ghost" size="sm" @click="playRow(r.chars)"><Play />Nghe cả hàng</Button>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <template v-if="isPairRow(r.chars)">
              <button type="button" class="rounded-lg border bg-card hover:border-primary hover:bg-muted" :aria-label="`Phát ${r.chars[0]}`" @click="play(r.chars[0]!)"><MorseGlyph :ch="r.chars[0]!" /></button>
              <ArrowLeftRight class="size-4 text-muted-foreground" />
              <button type="button" class="rounded-lg border bg-card hover:border-primary hover:bg-muted" :aria-label="`Phát ${r.chars[1]}`" @click="play(r.chars[1]!)"><MorseGlyph :ch="r.chars[1]!" /></button>
            </template>
            <template v-else>
              <button v-for="c in r.chars" :key="c" type="button" class="rounded-lg border bg-card hover:border-primary hover:bg-muted" :aria-label="`Phát ${c}`" @click="play(c)">
                <MorseGlyph :ch="c" :abbrev="!!group.abbrev" />
              </button>
            </template>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <Button @click="emit('practice', 'g:' + gid)"><Target />Luyện nghe nhóm này</Button>
        <MorseLamp :on="player.lamp.value" />
      </div>
    </CardContent>
  </Card>
</template>
