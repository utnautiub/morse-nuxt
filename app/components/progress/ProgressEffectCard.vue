<script setup lang="ts">
import { Download, Target, ArrowDown, ArrowUp } from '@lucide/vue'
import { buildEffectReport, sessionsToCsv, type EffectVerdict } from '~/utils/stats'
import { saveFile } from '~/utils/files'

/** Vòng khép kín: ký tự yếu lúc đầu → luyện → đo lại, so với nhóm ký tự đối chứng. Số liệu quan sát trên máy này. */
const sessions = useSessionsStore()
const report = computed(() => buildEffectReport(sessions.all))
const anonId = useLocalRef<string>('research-id', '')
const pct = (x: number) => `${Math.round(x * 100)}%`
const signed = (x: number | undefined) => (x == null || !Number.isFinite(x) ? '–' : `${x > 0 ? '+' : ''}${Math.round(x)} điểm %`)
const verdictText: Record<EffectVerdict, string> = {
  improved: 'Có tiến bộ rõ ở các ký tự yếu', declined: 'Các ký tự yếu đang kém đi', no_change: 'Chưa thấy khác biệt', unclear: 'Chưa đủ dữ liệu để kết luận',
}
const focusLink = computed(() => `/train/adaptive?chars=${encodeURIComponent(report.value.weak.map(w => w.ch).join(''))}`)
function exportCsv() {
  const id = (anonId.value || 'HV').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24) || 'HV'
  saveFile(`morse-nghien-cuu-${id}-${new Date().toISOString().slice(0, 10)}.csv`, new Blob([sessionsToCsv(sessions.all, id)], { type: 'text/csv;charset=utf-8' }))
}
</script>

<template>
  <Card>
    <CardHeader>
      <div class="flex items-center justify-between gap-2"><CardTitle>Hiệu quả luyện tập</CardTitle><Badge v-if="report.ready" :variant="report.verdict === 'improved' ? 'success' : report.verdict === 'declined' ? 'destructive' : 'secondary'">{{ verdictText[report.verdict] }}</Badge></div>
      <CardDescription>So sánh các ký tự yếu lúc đầu với các ký tự còn lại, trước và sau.</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <p v-if="!report.ready" class="text-sm text-muted-foreground">{{ report.reason }}</p>
      <template v-else>
        <div class="grid grid-cols-2 gap-2 text-sm">
          <div class="rounded-lg border p-3"><span class="text-xs text-muted-foreground">Ký tự yếu</span>
            <div class="mt-1 font-mono text-lg font-semibold">{{ pct(report.weakBefore!.acc) }} → {{ pct(report.weakAfter!.acc) }}</div></div>
          <div class="rounded-lg border p-3"><span class="text-xs text-muted-foreground">Hiệu quả ròng</span>
            <div class="mt-1 flex items-center gap-1 font-mono text-lg font-semibold"><component :is="(report.didPp ?? 0) >= 0 ? ArrowUp : ArrowDown" class="size-4" />{{ signed(report.didPp) }}</div></div>
        </div>
        <ul class="flex flex-col gap-1 text-sm">
          <li v-for="w in report.weak" :key="w.ch" class="flex items-center justify-between gap-2 rounded-md border px-3 py-1.5">
            <b class="font-mono">{{ w.ch }}</b><span class="font-mono text-muted-foreground">{{ pct(w.before.acc) }} → {{ w.after.n ? pct(w.after.acc) : '–' }}</span>
          </li>
        </ul>
        <p class="text-xs leading-5 text-muted-foreground">
          Hiệu quả ròng = mức khá lên của ký tự yếu trừ mức khá lên của {{ report.hasControl ? 'các ký tự đối chứng' : 'chung (chưa có nhóm đối chứng nên chưa trừ được)' }}.
          p = {{ report.pValue?.toFixed(3) }}. Đây là số liệu quan sát trên máy này, chưa phải thử nghiệm đối chứng.
        </p>
      </template>
      <div class="flex flex-wrap items-center gap-2">
        <Button v-if="report.weak.length" size="sm" @click="navigateTo(focusLink)"><Target class="size-4" />Luyện lại các ký tự yếu</Button>
        <input v-model="anonId" maxlength="24" placeholder="Mã ẩn danh (ví dụ HV01)" aria-label="Mã ẩn danh cho thử nghiệm" class="h-9 w-44 rounded-md border bg-background px-2 text-xs">
        <Button variant="outline" size="sm" :disabled="!sessions.all.length" @click="exportCsv"><Download class="size-4" />Xuất CSV nghiên cứu</Button>
      </div>
    </CardContent>
  </Card>
</template>
