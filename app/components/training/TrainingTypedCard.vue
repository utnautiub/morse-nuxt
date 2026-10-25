<script setup lang="ts">
import { ArrowUp, Check, Waves } from '@lucide/vue'
import type { ComponentPublicInstance } from 'vue'
import { KOCH } from '~/utils/morse'
import type { TrainingState } from '~/composables/useTraining'

const props = defineProps<{ t: TrainingState }>()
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
  if (value) props.t.show = false
}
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
      <p class="training-answer-count text-xs leading-5 text-muted-foreground">{{ t.P.waterfall ? 'Khi bật thu nước chảy, chữ trong ô sẽ được che và chỉ hiện dần trên băng thu phía dưới.' : `${groupCount} ô tương ứng ${groupCount} ${t.isGroup ? 'nhóm' : 'phần'} trong bản điện này.` }}</p>

      <div class="training-answer-sheet" role="group" aria-label="Bảng nhập bản điện theo nhóm">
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
      </div>

      <div v-if="t.P.waterfall" class="training-waterfall-preview rounded-xl border bg-muted/20 p-3" aria-live="polite">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2"><div class="flex items-center gap-2 text-sm font-semibold"><Waves class="size-4 text-primary" />Băng thu nước chảy</div><Badge variant="secondary">Lùi 1 ký tự</Badge></div>
        <div class="min-h-12 rounded-lg border border-dashed bg-card px-3 py-2 font-mono text-base leading-7 tracking-[0.12em] break-words">{{ t.waterfallDisplay.visible || 'Ký tự đã chốt sẽ xuất hiện ở đây…' }}<span v-if="t.waterfallDisplay.pending" class="waterfall-pending-mark ml-1 inline-block rounded bg-primary/10 px-1 text-primary" :title="`${[...t.waterfallDisplay.pending.replace(/\s/g, '')].length} ký tự đang chờ ghi`" aria-label="Có ký tự đang chờ ghi">···</span></div>
        <p class="mt-2 text-xs leading-5 text-muted-foreground">{{ t.waterfallDisplay.pending ? `${[...t.waterfallDisplay.pending.replace(/\s/g, '')].length} ký tự đang chờ được chốt khi có tín hiệu tiếp theo.` : 'Chưa có ký tự đang chờ.' }} Khi bài phát kết thúc, ký tự cuối vẫn ở vùng chờ; bấm Kiểm tra để chấm toàn bộ phần đã gõ.</p>
      </div>

      <div class="training-check-actions flex flex-wrap items-center gap-3">
        <Button :disabled="!t.typed.trim()" data-testid="check" @click="t.check()"><Check />Kiểm tra</Button>
        <Badge v-if="t.res" :variant="t.res.acc >= 0.9 ? 'success' : 'destructive'">Chính xác {{ Math.round(t.res.acc * 100) }}%</Badge>
        <Button v-if="t.variant === 'koch' && t.res && t.res.acc >= 0.9 && t.P.level < KOCH.length - 1" variant="secondary" @click="t.nextLevel()"><ArrowUp />Lên mức {{ t.P.level + 1 }}</Button>
      </div>
      <TrainingResultLine v-if="t.res" class="training-result-line" :r="t.res" />
    </CardContent>
  </Card>
</template>
