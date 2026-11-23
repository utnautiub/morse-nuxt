<script setup lang="ts">
import { Check, Save } from '@lucide/vue'
import type { KeyingSource } from '~/utils/keying-coach'
import { ISSUE_LABEL, gradeOfKeyingScore, type KeyingAnalysis } from '~/utils/morse'

/** Kết quả chấm nhịp phát: điểm, chỉ số, danh sách lỗi, gợi ý/AI và nút lưu lịch sử. Dùng cho cả phím Space và tệp âm thanh. */
const props = withDefaults(defineProps<{ analysis: KeyingAnalysis; source: KeyingSource; targetGpm?: number | null; seekable?: boolean; showDecoded?: boolean }>(), { targetGpm: null, seekable: false, showDecoded: true })
const emit = defineEmits<{ seek: [ms: number] }>()

const history = useKeyingHistoryStore()
const saved = ref(false)
watch(() => props.analysis, () => { saved.value = false })
function save() { if (history.record(props.analysis, props.source)) saved.value = true }

const fmt = (x: number | null | undefined, digits = 1): string => (x === null || x === undefined ? '—' : x.toFixed(digits).replace('.', ','))
const pct = (x: number | null | undefined): string => (x === null || x === undefined ? '—' : `${Math.round(x * 100)}%`)
const tiles = computed(() => {
  const m = props.analysis.metrics
  return [
    { label: 'Tốc độ ước lượng', value: m.groupsPerMinute === null ? '—' : `${fmt(m.groupsPerMinute, 1)} nhóm/phút`, hint: props.targetGpm ? `Mục tiêu ${props.targetGpm}` : 'Theo nhịp thật của bài' },
    { label: 'Tà ÷ tích', value: fmt(m.taTichRatio, 2), hint: 'Chuẩn 3,00' },
    { label: 'Độ lệch của tích', value: pct(m.tichCv), hint: 'Càng thấp càng đều' },
    { label: 'Độ lệch của tà', value: pct(m.taCv), hint: 'Càng thấp càng đều' },
    { label: 'Nghỉ giữa chữ', value: m.gapRatio.giua_chu === null ? '—' : `${fmt(m.gapRatio.giua_chu)} đơn vị`, hint: 'Chuẩn 3' },
    { label: 'Nhịp thay đổi', value: m.driftPct === null ? '—' : `${m.driftPct > 0 ? '+' : ''}${fmt(m.driftPct, 0)}%`, hint: 'Dương: nhanh dần · âm: chậm dần' },
  ]
})
const scoreTone = computed(() => {
  const s = props.analysis.score
  return s === null ? 'text-muted-foreground' : s >= 75 ? 'text-success' : s < 60 ? 'text-destructive' : 'text-foreground'
})
const shownIssues = computed(() => props.analysis.issues.slice(0, 12))
const hiddenIssues = computed(() => Math.max(0, props.analysis.issues.length - shownIssues.value.length))
const sameText = computed(() => !!props.analysis.expected && props.analysis.expected.align.acc === 1 && props.analysis.expected.align.extra === 0)
const keyingAiPrompt = computed(() => {
  const a = props.analysis
  const counts = a.issues.reduce<Record<string, number>>((acc, issue) => { const k = ISSUE_LABEL[issue.kind]; acc[k] = (acc[k] || 0) + 1; return acc }, {})
  const issueText = Object.entries(counts).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, n]) => `${k} ×${n}`).join(', ')
  return `Phân tích nhịp phát vừa rồi của mình (${props.source === 'audio' ? 'từ tệp âm thanh' : 'bằng phím'}): điểm ${a.score ?? 'chưa đủ dữ liệu'}; ${tiles.value.map(t => `${t.label} ${t.value}`).join('; ')}${issueText ? `; lỗi: ${issueText}` : '; không có lỗi'}${a.expected ? `; văn bản mẫu "${a.expected.text}", người nhận đọc được "${a.decoded}"` : ''}. Mình nên sửa thế nào?`
})
const clock = (ms: number): string => `${Math.floor(ms / 60000)}:${(ms / 1000 % 60).toFixed(2).padStart(5, '0')}`
</script>

<template>
  <div class="flex flex-col gap-5">
    <div class="grid gap-4 rounded-lg border bg-card p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
      <div class="text-center sm:text-left">
        <div class="font-mono text-[10px] text-muted-foreground">ĐIỂM NHỊP PHÁT</div>
        <div class="text-5xl font-semibold tracking-tight" :class="scoreTone">{{ analysis.score ?? '—' }}</div>
        <div class="mt-1 text-sm font-medium">{{ gradeOfKeyingScore(analysis.score) }}</div>
      </div>
      <div class="min-w-0 space-y-2 text-sm">
        <p v-if="showDecoded"><span class="text-muted-foreground">Người nhận đọc được:</span> <span class="break-all font-mono font-semibold">{{ analysis.decoded || '(không có)' }}</span></p>
        <p v-if="analysis.expected">
          <span class="text-muted-foreground">Văn bản mẫu:</span> <span class="break-all font-mono">{{ analysis.expected.text }}</span>
          <Badge :variant="sameText ? 'success' : 'destructive'" class="ml-2">{{ sameText ? 'Đọc đúng' : 'Đọc lệch' }}</Badge>
        </p>
        <p v-if="analysis.expected && !analysis.expected.matched" class="rounded-md border border-accent/50 bg-accent/10 p-2 text-xs leading-5">
          Bài phát có {{ analysis.metrics.markCount }} tín hiệu nhưng văn bản mẫu cần {{ analysis.expected.markCount }}. Vì vậy chưa thể kết luận chính xác lỗi dính/rời; kết quả chỉ dựa vào nhịp.
        </p>
        <p v-if="!analysis.reliable" class="text-xs text-muted-foreground">Mới có {{ analysis.metrics.markCount }} tín hiệu nên đây chỉ là nhận xét sơ bộ. Cần từ 10 trở lên.</p>
        <p v-if="analysis.dropped" class="text-xs text-muted-foreground">Đã bỏ qua {{ analysis.dropped }} tín hiệu quá ngắn hoặc nảy.</p>
        <div class="pt-1">
          <Button size="sm" variant="outline" :disabled="saved || analysis.score === null" @click="save"><component :is="saved ? Check : Save" /> {{ saved ? 'Đã lưu vào lịch sử' : 'Lưu vào lịch sử' }}</Button>
          <AiAskButton class="ml-2" :prompt="keyingAiPrompt" label="Hỏi AI về nhịp phát" />
        </div>
      </div>
    </div>

    <div v-if="analysis.notes.length" class="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-6" role="note">
      <div class="mb-1.5 font-mono text-[10px] text-muted-foreground">NHẬN XÉT KỸ THUẬT</div>
      <ul class="space-y-1.5"><li v-for="(n, k) in analysis.notes" :key="k" class="flex gap-2"><span class="mt-2 size-1.5 shrink-0 rounded-full bg-amber-600" aria-hidden="true" /><span>{{ n }}</span></li></ul>
    </div>

    <div class="grid grid-cols-2 gap-3 md:grid-cols-3">
      <div v-for="t in tiles" :key="t.label" class="rounded-lg border bg-card p-3">
        <div class="text-[11px] text-muted-foreground">{{ t.label }}</div>
        <div class="mt-1 text-lg font-semibold">{{ t.value }}</div>
        <div class="mt-0.5 text-[11px] text-muted-foreground">{{ t.hint }}</div>
      </div>
    </div>

    <div class="rounded-lg border bg-card">
      <div class="flex items-center justify-between border-b px-4 py-3">
        <h2 class="text-sm font-semibold">Lỗi phát hiện được</h2>
        <span class="font-mono text-[10px] text-muted-foreground">{{ analysis.issues.length }} LỖI</span>
      </div>
      <p v-if="!analysis.issues.length" class="p-4 text-sm text-muted-foreground">Không có lỗi ở mức nghiêm ngặt đang chọn. Thử đổi sang “Nghiêm” để kiểm tra kỹ hơn.</p>
      <ul v-else class="divide-y">
        <li v-for="(issue, k) in shownIssues" :key="k" class="flex items-start gap-3 px-4 py-3 text-sm">
          <Badge variant="destructive" class="mt-0.5 shrink-0">{{ ISSUE_LABEL[issue.kind] }}</Badge>
          <span class="min-w-0 flex-1 leading-6">{{ issue.message }}</span>
          <button v-if="seekable" type="button" class="shrink-0 rounded-md border px-2 py-1 font-mono text-[11px] hover:bg-muted" :aria-label="`Nghe lại tại ${clock(issue.startMs)}`" @click="emit('seek', issue.startMs)">▶ {{ clock(issue.startMs) }}</button>
          <span v-else class="shrink-0 font-mono text-[11px] text-muted-foreground">{{ (issue.startMs / 1000).toFixed(2) }} s</span>
        </li>
      </ul>
      <p v-if="hiddenIssues" class="border-t px-4 py-2 text-xs text-muted-foreground">Và {{ hiddenIssues }} lỗi khác ở phần sau của bài.</p>
    </div>

    <MorseKeyingCoachCard :analysis="analysis" :source="source" />
  </div>
</template>
