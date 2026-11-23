<script setup lang="ts">
import { Target } from '@lucide/vue'
import { confusions } from '~/utils/stats'

/** Thống kê lỗi theo ký tự (ví dụ S 92%, H 61%, Q 48%) và các cặp hay nhầm. */
const sessions = useSessionsStore()
const weak = computed(() => Object.entries(sessions.table).filter(([, e]) => e.raw >= 2).map(([c, e]) => ({ c, acc: e.acc })).sort((a, b) => a.acc - b.acc).slice(0, 12))
const conf = computed(() => confusions(sessions.all))
const weakText = computed(() => weak.value.map(w => `${w.c} ${Math.round(w.acc * 100)}%`).join(', '))
const confText = computed(() => conf.value.slice(0, 6).map(c => `${c[0]} ×${c[1]}`).join(', '))
const weakAiPrompt = computed(() => `Độ chính xác theo ký tự của mình: ${weakText.value}${confText.value ? `; hay nhầm: ${confText.value}` : ''}. Hãy chỉ ra ký tự cần ưu tiên, vì sao mình hay nhầm và lập kế hoạch ôn ngắn.`)
useAiPageContext(() => ({ data: weak.value.length ? { weakCharacters: weakText.value, confusions: confText.value } : null }))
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
      <div class="flex flex-wrap gap-2">
        <Button @click="navigateTo('/train/adaptive')"><Target />Luyện thông minh</Button>
        <AiAskButton v-if="weak.length" :prompt="weakAiPrompt" label="Hỏi AI cách ôn" size="default" />
      </div>
    </CardContent>
  </Card>
</template>
