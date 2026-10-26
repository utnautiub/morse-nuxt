<script setup lang="ts">
import { ChevronLeft, ChevronRight, Dices, Eye, EyeOff, Maximize2, Minimize2 } from '@lucide/vue'
import type { TrainingState } from '~/composables/useTraining'

const props = defineProps<{ t: TrainingState }>()
const settings = useSettingsStore()
const timingSummary = computed(() => {
  const timing = props.t.timing
  const speed = props.t.P.ramp
    ? `${Math.round(props.t.P.rampFrom * 5)}–${Math.round(props.t.P.rampTo * 5)}`
    : `${Math.round(timing.cpm ?? 75)}`
  const charSpace = timing.charSpace ?? 1
  const wordSpace = timing.wordSpace ?? 1
  const gaps = charSpace > 1 || wordSpace > 1 ? ` · giãn cách ×${charSpace}/×${wordSpace}` : ''
  return `${speed} chữ/phút${gaps}`
})
const revealDialogOpen = ref(false)
const rememberVisible = ref(false)
const pendingEdit = ref(false)
const focusActionPulse = ref(false)
let focusPulseTimer: ReturnType<typeof setTimeout> | undefined
function pulseFocusAction() {
  focusActionPulse.value = true
  if (focusPulseTimer) clearTimeout(focusPulseTimer)
  focusPulseTimer = setTimeout(() => { focusActionPulse.value = false; focusPulseTimer = undefined }, 2600)
}
watch(() => props.t.player.playing, (playing, wasPlaying) => { if (wasPlaying && !playing) pulseFocusAction() })
watch(() => !!props.t.res, (hasResult, hadResult) => { if (hasResult && !hadResult) pulseFocusAction() })
onBeforeUnmount(() => { if (focusPulseTimer) clearTimeout(focusPulseTimer) })

const onEdit = (e: Event) => {
  const el = e.target as HTMLTextAreaElement
  const v = el.value.toUpperCase().replace(/[^A-Z0-9.,?/=+()@ \n-]/g, '')
  props.t.text = v
  el.value = v
}
const toggleEdit = (v: boolean) => {
  if (props.t.player.playing) props.t.player.stop()
  if (v && !props.t.show) {
    pendingEdit.value = true
    revealDialogOpen.value = true
    return
  }
  props.t.editing = v
}
function toggleVisibility() {
  if (props.t.show) {
    props.t.show = false
    props.t.editing = false
  } else {
    pendingEdit.value = false
    rememberVisible.value = false
    revealDialogOpen.value = true
  }
}
function revealAnswer() {
  props.t.show = true
  if (rememberVisible.value) settings.set({ hideAnswerByDefault: false })
  if (pendingEdit.value) props.t.editing = true
  pendingEdit.value = false
  revealDialogOpen.value = false
}
function makeNew() {
  props.t.stopAll()
  props.t.makeMsg()
}
</script>

<template>
  <Card class="training-message-card" :class="{ 'is-focus-mode': t.focusMode }">
    <CardHeader class="training-message-card-header flex-row flex-wrap items-start justify-between gap-3 max-sm:flex-col">
      <div class="min-w-0">
        <CardTitle>Bản điện</CardTitle>
        <CardDescription>{{ t.tokenCount }} {{ t.isGroup ? 'nhóm' : 'từ' }} · {{ timingSummary }} · thời gian phát {{ fmtTime(t.tl.total) }} · bài {{ t.hi + 1 }}/{{ t.hist.length }}</CardDescription>
      </div>
      <div class="flex flex-wrap gap-2 training-message-actions">
        <Button class="training-history-control" variant="outline" size="icon" aria-label="Bài trước" :disabled="t.hi === 0" @click="t.go(-1)"><ChevronLeft /></Button>
        <Button class="training-history-control" variant="outline" size="icon" aria-label="Bài sau" @click="t.go(1)"><ChevronRight /></Button>
        <Button class="training-visibility-control" variant="outline" size="sm" @click="toggleVisibility"><EyeOff v-if="t.show" /><Eye v-else />{{ t.show ? 'Ẩn' : 'Hiện' }}</Button>
        <Button class="training-new-control" variant="outline" size="sm" @click="makeNew"><Dices />Bản điện mới</Button>
        <Button v-if="t.focusMode" class="training-exit-focus-control" :class="{ 'focus-completion-pulse': focusActionPulse }" variant="ghost" size="sm" @click="t.exitFocusMode()"><Minimize2 />Thoát tập trung</Button>
        <Button v-else class="training-enter-focus-control" :class="{ 'focus-completion-pulse': focusActionPulse }" variant="outline" size="sm" @click="t.enterFocusMode()"><Maximize2 />Tập trung</Button>
      </div>
    </CardHeader>
    <CardContent class="training-message-card-content flex flex-col gap-4">
      <div class="training-message-transport flex flex-wrap items-center justify-between gap-3">
        <MorseLamp :on="t.player.lamp" />
        <MorseTransportControls class="training-main-transport" :state="t.player.playing ? 'playing' : 'idle'" start-label="Bắt đầu phát" stop-label="Dừng phát" @start="t.play()" @stop="t.player.stop()" />
      </div>
      <MorseTape v-if="t.show && !t.editing" class="training-message-tape" :tl="t.tl" :idx="t.player.playing ? t.player.idx : -1" :abbrev="t.timing.abbrev" compact />
      <div v-else-if="!t.show" class="training-answer-concealed" role="status">
        <EyeOff class="size-4 shrink-0" />
        <span>Băng tín hiệu và nội dung bản điện đang ẩn để bạn tập trung nghe.</span>
      </div>
      <MorsePlayProgress :elapsed="t.progress.elapsed" :total="t.progress.total || t.tl.total" />
      <textarea
        v-if="t.editing && t.show"
        :value="t.text"
        rows="6"
        class="w-full rounded-md border border-input bg-card px-3 py-2 font-mono text-sm focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/20"
        aria-label="Soạn bản điện"
        @input="onEdit"
      />
      <MorseMessageView v-else-if="t.show" :src="t.tl.src" :cur-src-idx="t.curSrcAll" :hidden="false" :skip="t.skip" :counts="t.isGroup" />
      <MorseHotkeyHint class="training-message-hotkeys" :items="[['Space', 'phát/dừng'], ['R', 'phát lại'], ['Enter', 'bài mới'], ['Esc', 'thoát tập trung']]" />
      <SwitchRow label="Soạn bản điện tùy ý" hint="Gõ nội dung riêng thay cho bản điện ngẫu nhiên." :model-value="t.editing" @update:model-value="toggleEdit($event)" />
    </CardContent>
  </Card>

  <Dialog v-model:open="revealDialogOpen" title="Hiện bản điện?" description="Mã Morse và nội dung bản điện sẽ hiện ra. Nếu đang luyện nghe, hãy chỉ mở khi bạn thực sự muốn xem đáp án.">
    <label class="flex cursor-pointer items-start gap-2 rounded-lg border border-dashed p-3 text-sm">
      <input v-model="rememberVisible" type="checkbox" class="mt-0.5 accent-primary" />
      <span><b>Không tự động ẩn trong các lần phát sau</b><span class="mt-1 block text-xs text-muted-foreground">Lưu lựa chọn này vào Cài đặt. Bạn có thể đổi lại bất cứ lúc nào.</span></span>
    </label>
    <template #footer>
      <Button variant="outline" @click="revealDialogOpen = false">Để sau</Button>
      <Button @click="revealAnswer"><Eye />Hiện bản điện</Button>
    </template>
  </Dialog>
</template>
