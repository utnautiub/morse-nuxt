<script setup lang="ts">
import { Pause, Play, RotateCcw, Square } from '@lucide/vue'

type TransportState = 'idle' | 'playing' | 'paused' | 'finished'
withDefaults(defineProps<{
  state: TransportState
  mode?: 'player' | 'activity'
  startLabel?: string
  restartLabel?: string
  pauseLabel?: string
  resumeLabel?: string
  stopLabel?: string
  size?: 'sm' | 'default' | 'lg'
  showStop?: boolean
  disabled?: boolean
}>(), {
  mode: 'player', startLabel: 'Bắt đầu phát', restartLabel: 'Làm lại',
  pauseLabel: 'Tạm dừng', resumeLabel: 'Tiếp tục', stopLabel: 'Dừng phát',
  size: 'default', showStop: true, disabled: false,
})
const emit = defineEmits<{ start: []; pause: []; resume: []; stop: [] }>()
</script>

<template>
  <div class="morse-transport-controls" role="group" aria-label="Điều khiển phát và bài luyện">
    <Button v-if="state === 'idle' || state === 'finished'" :size="size" :disabled="disabled" @click="emit('start')">
      <RotateCcw v-if="state === 'finished'" />
      <Play v-else />
      {{ state === 'finished' ? restartLabel : startLabel }}
    </Button>
    <template v-else-if="mode === 'activity'">
      <Button v-if="state === 'playing'" variant="outline" :size="size" :disabled="disabled" @click="emit('pause')"><Pause />{{ pauseLabel }}</Button>
      <Button v-else variant="outline" :size="size" :disabled="disabled" @click="emit('resume')"><Play />{{ resumeLabel }}</Button>
      <Button v-if="showStop" variant="destructive" :size="size" :disabled="disabled" @click="emit('stop')"><Square />{{ stopLabel }}</Button>
    </template>
    <Button v-else variant="destructive" :size="size" :disabled="disabled" @click="emit('stop')"><Square />{{ stopLabel }}</Button>
  </div>
</template>

<style scoped>
.morse-transport-controls { display: inline-flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
.morse-transport-controls :deep(button) { white-space: nowrap; }
</style>
