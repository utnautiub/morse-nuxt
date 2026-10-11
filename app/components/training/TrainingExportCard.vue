<script setup lang="ts">
import { Download } from 'lucide-vue-next'
import type { TrainingState } from '~/composables/useTraining'

/** Ghi bản điện ra tệp .zip (MP3 + đáp án) để nghe trên máy nghe nhạc, điện thoại… */
const props = defineProps<{ t: TrainingState }>()
const onName = (v: string | number | undefined) => { props.t.exp.name = String(v ?? '').replace(/[^\w-]/g, '_') || 'ban_dien' }
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Ghi bản điện ra tệp</CardTitle>
      <CardDescription>Tạo tệp MP3 để nghe trên máy nghe nhạc, điện thoại, đầu CD… (đóng gói trong tệp .zip).</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <Field label="Số bản điện" :right="t.exp.count"><Slider v-model="t.exp.count" :min="1" :max="10" aria-label="Số bản điện" /></Field>
      <Field label="Tên tập tin"><Input :model-value="t.exp.name" @update:model-value="onName" /></Field>
      <SwitchRow v-model="t.exp.answers" label="Ghi đáp án kèm theo" />
      <Button :disabled="t.busy" @click="t.exportFiles()"><Download />{{ t.busy ? 'Đang ghi…' : 'Ghi bản điện' }}</Button>
    </CardContent>
  </Card>
</template>
