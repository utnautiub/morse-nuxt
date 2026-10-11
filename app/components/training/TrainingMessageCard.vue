<script setup lang="ts">
import { ChevronLeft, ChevronRight, Dices, Eye, EyeOff, Play, Square } from 'lucide-vue-next'
import type { TrainingState } from '~/composables/useTraining'

/** Thẻ bản điện: phát/dừng, băng giấy, tiến độ, hiển thị bản điện. */
const props = defineProps<{ t: TrainingState }>()
const onEdit = (e: Event) => {
  const el = e.target as HTMLTextAreaElement
  const v = el.value.toUpperCase().replace(/[^A-Z0-9.,?/=+()@ \n]/g, '')
  props.t.text = v; el.value = v
}
const toggleEdit = (v: boolean) => { if (props.t.player.playing) props.t.player.stop(); props.t.editing = v }
</script>

<template>
  <Card>
    <CardHeader class="flex-row flex-wrap items-start justify-between gap-4 max-sm:flex-col">
      <div>
        <CardTitle>Bản điện</CardTitle>
        <CardDescription>{{ t.tokenCount }} {{ t.isGroup ? 'nhóm' : 'từ' }} · thời gian phát {{ fmtTime(t.tl.total) }} · bài {{ t.hi + 1 }}/{{ t.hist.length }}</CardDescription>
      </div>
      <div class="flex flex-wrap gap-2">
        <Button variant="outline" size="icon" aria-label="Bài trước" :disabled="t.hi === 0" @click="t.go(-1)"><ChevronLeft /></Button>
        <Button variant="outline" size="icon" aria-label="Bài sau" @click="t.go(1)"><ChevronRight /></Button>
        <Button variant="outline" size="sm" @click="t.show = !t.show"><EyeOff v-if="t.show" /><Eye v-else />{{ t.show ? 'Ẩn' : 'Hiện' }}</Button>
        <Button variant="outline" size="sm" @click="t.stopAll(); t.makeMsg()"><Dices />Bản điện mới</Button>
      </div>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <MorseLamp :on="t.player.lamp" />
        <Button v-if="!t.player.playing" data-testid="play" @click="t.play()"><Play />Bắt đầu phát</Button>
        <Button v-else variant="destructive" data-testid="stop" @click="t.player.stop()"><Square />Dừng phát</Button>
      </div>
      <MorseTape :tl="t.tl" :idx="t.player.playing ? t.player.idx : -1" :abbrev="t.timing.abbrev" />
      <MorsePlayProgress :elapsed="t.progress.elapsed" :total="t.progress.total || t.tl.total" />
      <textarea
        v-if="t.editing"
        :value="t.text"
        rows="6"
        class="w-full rounded-md border border-input bg-card px-3 py-2 font-mono text-sm focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/20"
        aria-label="Soạn bản điện"
        @input="onEdit"
      />
      <MorseMessageView v-else :src="t.tl.src" :cur-src-idx="t.curSrcAll" :hidden="!t.show" :skip="t.skip" :counts="t.isGroup" />
      <MorseHotkeyHint :items="[['Space', 'phát/dừng'], ['R', 'phát lại'], ['Enter', 'bài mới'], ['Esc', 'dừng'], ['↑↓', 'tốc độ'], ['←→', 'bài trước/sau'], ['Ctrl+Enter', 'chấm']]" />
      <SwitchRow label="Soạn bản điện tùy ý" hint="Gõ nội dung riêng thay cho bản điện ngẫu nhiên." :model-value="t.editing" @update:model-value="toggleEdit($event)" />
    </CardContent>
  </Card>
</template>
