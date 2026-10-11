<script setup lang="ts">
import { ArrowUp, Check } from 'lucide-vue-next'
import { KOCH } from '~/utils/morse'
import type { TrainingState } from '~/composables/useTraining'

/** Gõ lại bản điện thu được rồi kiểm tra; kết quả được ghi vào lịch sử. */
defineProps<{ t: TrainingState }>()
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Bản thu của bạn</CardTitle>
      <CardDescription>Gõ lại những gì thu được, rồi kiểm tra. Kết quả được lưu vào lịch sử và thống kê ký tự.</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <Textarea v-model="t.typed" rows="4" class="font-mono" placeholder="Nhập bản điện thu được…" autocapitalize="characters" />
      <div class="flex flex-wrap items-center gap-3">
        <Button :disabled="!t.typed.trim()" data-testid="check" @click="t.check()"><Check />Kiểm tra</Button>
        <Badge v-if="t.res" :variant="t.res.acc >= 0.9 ? 'success' : 'destructive'">Chính xác {{ Math.round(t.res.acc * 100) }}%</Badge>
        <Button v-if="t.variant === 'koch' && t.res && t.res.acc >= 0.9 && t.P.level < KOCH.length - 1" variant="secondary" @click="t.nextLevel()">
          <ArrowUp />Lên mức {{ t.P.level + 1 }}
        </Button>
      </div>
      <TrainingResultLine v-if="t.res" :r="t.res" />
    </CardContent>
  </Card>
</template>
