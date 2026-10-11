<script setup lang="ts">
import { Target } from 'lucide-vue-next'
import { confusions } from '~/utils/stats'

/** Thống kê lỗi theo ký tự (ví dụ S 92%, H 61%, Q 48%) và các cặp hay nhầm. */
const sessions = useSessionsStore()
const weak = computed(() => Object.entries(sessions.table).filter(([, e]) => e.raw >= 2).map(([c, e]) => ({ c, acc: e.acc })).sort((a, b) => a.acc - b.acc).slice(0, 12))
const conf = computed(() => confusions(sessions.all))
</script>

<template>
  <Card>
    <CardHeader><CardTitle>Thống kê lỗi theo ký tự</CardTitle><CardDescription>Ưu tiên các bài gần đây.</CardDescription></CardHeader>
    <CardContent class="flex flex-col gap-4">
      <MorseCharBars v-if="weak.length" :items="weak" />
      <p v-else class="px-2 py-6 text-center text-muted-foreground">Chưa đủ dữ liệu.</p>
      <div v-if="conf.length">
        <h4 class="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Hay nhầm</h4>
        <div class="flex flex-wrap gap-2"><Badge v-for="c in conf" :key="c[0]" variant="outline" class="font-mono">{{ c[0] }} ×{{ c[1] }}</Badge></div>
      </div>
      <Button @click="navigateTo('/train/adaptive')"><Target />Luyện thông minh</Button>
    </CardContent>
  </Card>
</template>
