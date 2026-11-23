<script setup lang="ts">
import { ArrowUp, Check, LoaderCircle, Pencil, RotateCcw, Sparkles, Waves } from '@lucide/vue'
import type { ComponentPublicInstance } from 'vue'
import { KOCH } from '~/utils/morse'
import type { TrainingState } from '~/composables/useTraining'
import { alignSummary } from '~/utils/ai-prompts'

const props = defineProps<{ t: TrainingState }>()
const ink = useInkEntry(props.t)
const inkModes = [{ value: 'popup', label: 'Hiện khi nghe xong ký tự' }, { value: 'dock', label: 'Luôn bật bảng vẽ' }]
const inputRefs = ref<HTMLInputElement[]>([])
const targetGroups = computed(() => props.t.text.trim().split(/\s+/).filter(Boolean))
const groupCount = computed(() => Math.max(1, targetGroups.value.length))
const inputGroups = computed(() => {
  const values = props.t.typed ? props.t.typed.split(' ') : []
  return Array.from({ length: groupCount.value }, (_, index) => values[index] || '')
})
const rows = computed(() => Array.from({ length: Math.ceil(groupCount.value / 5) }, (_, row) => ({
  start: row * 5,
  indexes: Array.from({ length: Math.min(5, groupCount.value - row * 5) }, (_, col) => row * 5 + col),
})))

function setInputRef(el: Element | ComponentPublicInstance | null, index: number) {
  if (el instanceof HTMLInputElement) inputRefs.value[index] = el
}
function setGroup(index: number, raw: string) {
  const target = targetGroups.value[index] || ''
  const limit = Math.min(24, Math.max(5, target.length + 2))
  const value = raw.toUpperCase().replace(/[^A-Z0-9.,?/=+()@-]/g, '').slice(0, limit)
  const values = [...inputGroups.value]
  values[index] = value
  // Giữ ô trống ở giữa để ký tự của các nhóm sau không bị dồn sang trái.
  props.t.typed = values.join(' ').replace(/ +$/, '')
  if (target && value.length >= target.length && index < groupCount.value - 1) {
    nextTick(() => inputRefs.value[index + 1]?.focus())
  }
}
function focusGroup(index: number) {
  const target = Math.max(0, Math.min(groupCount.value - 1, index))
  nextTick(() => inputRefs.value[target]?.focus())
}
function onGroupKeydown(index: number, event: KeyboardEvent) {
  if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault()
    if (index < groupCount.value - 1) focusGroup(index + 1)
    else if (event.key === 'Enter') props.t.check()
    return
  }
  if (event.key === 'ArrowLeft') { event.preventDefault(); focusGroup(index - 1) }
  if (event.key === 'ArrowRight') { event.preventDefault(); focusGroup(index + 1) }
  if (event.key === 'Backspace' && !inputGroups.value[index] && index > 0) {
    event.preventDefault()
    focusGroup(index - 1)
  }
}
function groupStatus(index: number) {
  if (!props.t.res) return ''
  return (inputGroups.value[index] || '').toUpperCase() === (targetGroups.value[index] || '').toUpperCase() ? 'is-correct' : 'is-wrong'
}
function inputSize(index: number) {
  const length = targetGroups.value[index]?.length || 5
  return length >= 9 ? '0.66rem' : length >= 7 ? '0.72rem' : length >= 6 ? '0.8rem' : '0.92rem'
}
function groupStatusLabel(index: number) { return inputGroups.value[index]?.trim() ? 'Sai' : 'Thiếu' }
function setWaterfall(value: boolean) {
  props.t.setP({ waterfall: value })
  if (value) { props.t.show = false; ink.setMode('off') }
}
const inkOn = computed(() => ink.enabled)
const resultAiPrompt = computed(() => props.t.res ? `Phân tích bài thu vừa rồi của mình (${props.t.variant === 'koch' ? `Koch mức ${props.t.P.level}` : props.t.variant}): ${alignSummary(props.t.res)}. Vì sao mình sai các ký tự đó và nên luyện gì tiếp?` : '')
// Ô ghi dấu mở đầu "=" và dấu kết "+" của bản điện (chỉ để tập ghi; không tính vào điểm).
const frameOpen = ref('')
const frameClose = ref('')
watch(() => props.t.playText, () => { frameOpen.value = ''; frameClose.value = '' })
const frameState = (value: string, want: string) => (props.t.res ? (value.trim() === want ? 'is-correct' : 'is-wrong') : '')
function setInk(on: boolean) { ink.setMode(on ? (ink.mode === 'off' ? 'popup' : ink.mode) : 'off') }
const onCheck = () => (inkOn.value ? (ink.phase === 'write' ? ink.review() : ink.grade()) : props.t.check())
const checkLabel = computed(() => !inkOn.value || ink.phase === 'write' ? 'Kiểm tra' : 'Chấm điểm')
const checkDisabled = computed(() => inkOn.value ? (ink.phase === 'write' ? !ink.writtenCount : !!props.t.res) : !props.t.typed.trim())
watch(() => props.t.text, () => {
  inputRefs.value = []
})
watch(() => props.t.focusMode, (active) => {
  if (active) {
    nextTick(() => inputRefs.value[0]?.focus({ preventScroll: true }))
  } else if (import.meta.client && document.activeElement instanceof HTMLInputElement && document.activeElement.hasAttribute('data-training-group')) {
    document.activeElement.blur()
  }
})
</script>

<template>
  <Card>
    <CardHeader class="training-typed-header">
      <CardTitle>Bản thu của bạn</CardTitle>
      <CardDescription>{{ t.P.waterfall ? 'Gõ theo tín hiệu; bản thu chỉ chốt ký tự trước khi tín hiệu tiếp theo bắt đầu.' : 'Nhập lần lượt từng nhóm bạn nghe được. Mỗi ô tương ứng một nhóm của bản điện; dùng phím cách để chuyển ô.' }}</CardDescription>
    </CardHeader>
    <CardContent class="training-typed-content flex flex-col gap-4">
      <div v-if="t.focusMode" class="training-focus-transport flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/20 px-3 py-2">
        <div class="flex items-center gap-2 text-sm"><MorseLamp :on="t.player.lamp" /><span>{{ t.player.playing ? 'Đang phát tín hiệu' : 'Sẵn sàng thu' }}</span></div>
        <MorseTransportControls :state="t.player.playing ? 'playing' : 'idle'" start-label="Nghe lại" stop-label="Dừng phát" size="sm" @start="t.play()" @stop="t.player.stop()" />
      </div>
      <SwitchRow
        class="training-waterfall-toggle"
        label="Thu nước chảy (ghi lùi một ký tự)"
        hint="Khi tín hiệu ký tự tiếp theo bắt đầu, băng bản thu mới chốt ký tự trước đó. Cách này giúp giữ nhịp nghe liên tục, thay vì ngắt mạch sau mỗi âm để ghi ngay. Trò chơi phản xạ không dùng chế độ này."
        :model-value="t.P.waterfall"
        @update:model-value="setWaterfall($event)"
      />
      <div class="training-ink-options flex flex-col gap-3 rounded-lg border border-dashed bg-muted/20 p-3" data-testid="ink-options">
        <SwitchRow
          label="Viết chữ bằng tay thay vì gõ (Beta)"
          hint="Nghe xong ký tự nào thì viết ký tự đó vào bảng vẽ; nét chữ bay xuống ô tương ứng của bảng điện. Dấu mở đầu và kết thúc bản điện cũng được viết."
          :model-value="inkOn"
          @update:model-value="setInk($event)"
        />
        <template v-if="inkOn">
          <Segmented :model-value="ink.mode" :options="inkModes" @update:model-value="ink.setMode(($event ?? 'popup') as 'popup' | 'dock')" />
          <SwitchRow label="Gợi ý mã Morse" hint="Hiện chấm và gạch của ký tự cần viết trên bảng viết." :model-value="ink.hintMorse" @update:model-value="ink.hintMorse = $event" />
          <SwitchRow label="Hiện ký tự cần viết" hint="Hiện luôn ký tự đó để tập viết (không còn là bài thu thật)." :model-value="ink.hintChar" @update:model-value="ink.hintChar = $event" />
          <SwitchRow label="Tự gửi sau khi nhấc bút" hint="Tắt để chỉ gửi khi bấm Xong. Hợp với ký tự có nhiều nét như = hoặc E." :model-value="ink.autoSend" @update:model-value="ink.autoSend = $event" />
        </template>
        <p v-if="inkOn" class="flex items-start gap-1.5 text-xs leading-5 text-muted-foreground"><Pencil class="mt-0.5 size-3 shrink-0" />Bản thử nghiệm: chấm bằng AI đọc chữ viết (cần bật chia sẻ AI và khóa cá nhân) hoặc tự đánh dấu đúng/sai từng ô.</p>
      </div>
      <p class="training-answer-count text-xs leading-5 text-muted-foreground">{{ t.P.waterfall ? 'Khi bật thu nước chảy, chữ trong ô sẽ được che và chỉ hiện dần trên băng thu phía dưới.' : `${groupCount} ô tương ứng ${groupCount} ${t.isGroup ? 'nhóm' : 'phần'} trong bản điện này.` }}</p>

      <TrainingInkSheet v-if="inkOn" :entry="ink" />
      <div v-else class="training-answer-sheet" role="group" aria-label="Bảng nhập bản điện theo nhóm">
        <div v-if="t.useHeader" class="training-frame-row">
          <span class="training-answer-row-label">Đầu</span>
          <div class="training-answer-cell training-frame-cell" :class="frameState(frameOpen, '=')">
            <input v-model="frameOpen" type="text" autocomplete="off" spellcheck="false" maxlength="2" aria-label="Dấu mở đầu bản điện" data-testid="frame-open" />
            <small v-if="t.res && frameState(frameOpen, '=') === 'is-wrong'">Đúng là =</small>
          </div>
          <span class="training-frame-note">Dấu mở đầu bản điện</span>
        </div>
        <div v-for="row in rows" :key="row.start" class="training-answer-row">
          <span class="training-answer-row-label">{{ row.start + 1 }}</span>
          <div
            v-for="index in row.indexes"
            :key="index"
            class="training-answer-cell"
            :class="[groupStatus(index), { 'is-waterfall': t.P.waterfall }]"
          >
            <input
              :ref="el => setInputRef(el, index)"
              :value="inputGroups[index]"
              type="text"
              inputmode="text"
              autocomplete="off"
              autocapitalize="characters"
              spellcheck="false"
              :maxlength="Math.min(24, Math.max(5, (targetGroups[index]?.length || 5) + 2))"
              :style="{ fontSize: inputSize(index) }"
              :data-training-group="index"
              :aria-label="`Nhóm ${index + 1}`"
              @input="setGroup(index, ($event.target as HTMLInputElement).value)"
              @keydown="onGroupKeydown(index, $event)"
            />
            <small v-if="t.res && groupStatus(index) === 'is-wrong'">{{ groupStatusLabel(index) }}</small>
          </div>
        </div>
        <div v-if="t.useHeader" class="training-frame-row">
          <span class="training-answer-row-label">Kết</span>
          <div class="training-answer-cell training-frame-cell" :class="frameState(frameClose, '+')">
            <input v-model="frameClose" type="text" autocomplete="off" spellcheck="false" maxlength="2" aria-label="Dấu kết thúc bản điện" data-testid="frame-close" />
            <small v-if="t.res && frameState(frameClose, '+') === 'is-wrong'">Đúng là +</small>
          </div>
          <span class="training-frame-note">Dấu kết thúc bản điện</span>
        </div>
      </div>

      <div v-if="inkOn && ink.phase === 'review'" class="training-ink-review flex flex-col gap-2 rounded-lg border bg-muted/20 p-3 text-xs leading-5">
        <p class="text-muted-foreground">{{ ink.graded ? 'Đã chấm. Ô xanh là đúng, ô đỏ là sai; ký tự đúng ghi dưới mỗi ô.' : 'Chạm vào ô để đánh dấu: lần 1 đúng (xanh), lần 2 sai (đỏ). Ô chưa đánh dấu và AI chưa đọc được tính là sai.' }}</p>
        <div v-if="!ink.graded" class="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" :disabled="!ink.aiReady || ink.aiBusy" @click="ink.askAi()"><LoaderCircle v-if="ink.aiBusy" class="animate-spin" /><Sparkles v-else />Nhờ AI đọc chữ</Button>
          <Button size="sm" variant="ghost" @click="ink.backToWrite()"><RotateCcw />Quay lại viết</Button>
          <span v-if="!ink.aiReady" class="text-muted-foreground">Bật chia sẻ AI và nhập khóa cá nhân trong Cài đặt để dùng AI đọc.</span>
        </div>
        <p v-if="ink.aiError" class="text-destructive" role="alert">{{ ink.aiError }}</p>
      </div>

      <div v-if="t.P.waterfall" class="training-waterfall-preview rounded-xl border bg-muted/20 p-3" aria-live="polite">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2"><div class="flex items-center gap-2 text-sm font-semibold"><Waves class="size-4 text-primary" />Băng thu nước chảy</div><Badge variant="secondary">Lùi 1 ký tự</Badge></div>
        <div class="min-h-12 rounded-lg border border-dashed bg-card px-3 py-2 font-mono text-base leading-7 tracking-[0.12em] break-words">{{ t.waterfallDisplay.visible || 'Ký tự đã chốt sẽ xuất hiện ở đây…' }}<span v-if="t.waterfallDisplay.pending" class="waterfall-pending-mark ml-1 inline-block rounded bg-primary/10 px-1 text-primary" :title="`${[...t.waterfallDisplay.pending.replace(/\s/g, '')].length} ký tự đang chờ ghi`" aria-label="Có ký tự đang chờ ghi">···</span></div>
        <p class="mt-2 text-xs leading-5 text-muted-foreground">{{ t.waterfallDisplay.pending ? `${[...t.waterfallDisplay.pending.replace(/\s/g, '')].length} ký tự đang chờ được chốt khi có tín hiệu tiếp theo.` : 'Chưa có ký tự đang chờ.' }} Khi bài phát kết thúc, ký tự cuối vẫn ở vùng chờ; bấm Kiểm tra để chấm toàn bộ phần đã gõ.</p>
      </div>

      <div class="training-check-actions flex flex-wrap items-center gap-3">
        <Button :disabled="checkDisabled" data-testid="check" @click="onCheck()"><Check />{{ checkLabel }}</Button>
        <Badge v-if="t.res" :variant="t.res.acc >= 0.9 ? 'success' : 'destructive'">Chính xác {{ Math.round(t.res.acc * 100) }}%</Badge>
        <Button v-if="t.variant === 'koch' && t.res && t.res.acc >= 0.9 && t.P.level < KOCH.length - 1" variant="secondary" @click="t.nextLevel()"><ArrowUp />Lên mức {{ t.P.level + 1 }}</Button>
      </div>
      <div v-if="t.res" class="flex flex-wrap items-center justify-between gap-2">
        <TrainingResultLine class="training-result-line" :r="t.res" />
        <AiAskButton :prompt="resultAiPrompt" label="Hỏi AI phân tích lỗi" />
      </div>
      <TrainingInkPad v-if="inkOn" :entry="ink" />
    </CardContent>
  </Card>
</template>
