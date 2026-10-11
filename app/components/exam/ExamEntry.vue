<script setup lang="ts">
import { Check } from 'lucide-vue-next'
import type { ExamState } from '~/composables/useExam'

/** Nhập số liệu: bảng ô theo nhóm, đồng hồ đếm ngược, nộp bài (có xác nhận). */
const props = defineProps<{ e: ExamState }>()
const tab = ref<'letters' | 'digits'>('letters')
const confirm = ref(false)
const filled = (k: 'letters' | 'digits') => props.e.typed[k].filter(v => v && v.trim()).length
const remaining = computed(() => props.e.ans!.letters.length - filled('letters') + props.e.ans!.digits.length - filled('digits'))
const options = computed(() => [
  { value: 'letters', label: `Bản điện chữ (${filled('letters')}/${props.e.ans!.letters.length})` },
  { value: 'digits', label: `Bản điện số (${filled('digits')}/${props.e.ans!.digits.length})` },
])
</script>

<template>
  <Card>
    <CardHeader class="flex-row flex-wrap items-start justify-between gap-4">
      <div>
        <CardTitle>Nhập số liệu</CardTitle>
        <CardDescription>Gõ đủ 5 ký tự thì con trỏ tự sang ô kế tiếp. Có thể dán cả bản điện vào ô đầu tiên.</CardDescription>
      </div>
      <div class="flex flex-col items-end text-xs text-muted-foreground" aria-label="Đồng hồ">
        <span>Thời gian còn lại</span>
        <b class="font-mono text-3xl leading-tight" :class="e.left < 300 ? 'text-destructive' : 'text-foreground'" data-testid="clock">{{ fmtTime(e.left) }}</b>
      </div>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <Segmented :model-value="tab" :options="options" @update:model-value="tab = $event as 'letters' | 'digits'" />
      <ExamGroupGrid :key="tab" v-model="e.typed[tab]" :count="e.ans!.letters.length" :digits="tab === 'digits'" />
    </CardContent>
    <CardFooter>
      <Button v-if="!confirm" data-testid="submit" @click="confirm = true"><Check />Nộp bài</Button>
      <template v-else>
        <span class="text-sm">Còn {{ remaining }} nhóm chưa nhập. Nộp bài?</span>
        <Button data-testid="submit-confirm" @click="e.submit(false)">Nộp bài</Button>
        <Button variant="outline" @click="confirm = false">Quay lại</Button>
      </template>
      <MorseHotkeyHint :items="[['Ctrl+Enter', 'nộp bài']]" />
    </CardFooter>
  </Card>
</template>
