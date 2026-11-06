<script setup lang="ts">
import { AudioLines, FileAudio, LoaderCircle, RefreshCw, ScanSearch, Upload, Waves } from '@lucide/vue'
import { getCtx } from '~/utils/audio/context'
import { analyzeKeying, unitMsOfGpm, type KeyingAnalysis } from '~/utils/morse'
import { AUDIO_KEYING_LIMITS, extractKeyMarks, type AudioKeyingResult } from '~/utils/morse/audio-keying'
import { issueTone } from '~/utils/morse/timeline-layout'

useHead({
  title: 'Chấm tệp âm thanh Morse',
  meta: [{ name: 'description', content: 'Tải tệp mp3/wav tín hiệu Morse để xem dạng sóng, đọc nội dung và chấm lỗi nhịp phát ngay trên thiết bị.' }],
})

const MAX_MB = 100
const MAX_SECONDS = AUDIO_KEYING_LIMITS.defaultMaxSeconds // 30 phút
/**
 * Tần số lấy mẫu khi giải mã. decodeAudioData giải mã cả tệp vào RAM, nên cho trình duyệt giải mã thẳng ở mức thấp:
 * âm Morse nằm dưới 3 kHz nên 11,025 kHz là đủ, và tiết kiệm bộ nhớ khoảng 4 lần so với 48 kHz (30 phút stereo: ~160 MB thay vì ~700 MB).
 */
const DECODE_RATE = 11025
const LARGE_FILE_MB = 30

const dragging = ref(false)
const busy = ref(false)
const step = ref('')
const error = ref('')
const fileName = ref('')
const fileSize = ref(0)
const audioUrl = ref('')
const player = ref<{ seek: (ms: number, lead?: number) => void } | null>(null)
const extracted = shallowRef<AudioKeyingResult | null>(null)
const analysis = shallowRef<KeyingAnalysis | null>(null)
const cursorMs = ref<number | null>(null)

const toneInput = ref('')
const expectedText = ref('')
const speedInput = ref('')
const tolerance = ref(0.35)
const gapMode = ref<'auto' | 'standard'>('auto')
const levels = [{ label: 'Dễ', value: 0.5 }, { label: 'Chuẩn', value: 0.35 }, { label: 'Nghiêm', value: 0.2 }]
const gapModes = [{ label: 'Tự động', value: 'auto' as const, hint: 'Gom nhóm các khoảng nghỉ để tách chữ. Khuyên dùng.' }, { label: 'Theo nhịp chuẩn', value: 'standard' as const, hint: 'Luôn dùng tỷ lệ 1-3-7 so với độ dài tích.' }]

// Mẫu âm thanh giữ ngoài trạng thái phản ứng (tệp lớn) để đổi tần số có thể phân tích lại mà không giải mã lần nữa.
let pcm: { data: Float32Array; sampleRate: number; totalSec: number } | null = null

const targetGpm = computed(() => { const n = Number(speedInput.value); return Number.isFinite(n) && n >= 3 && n <= 60 ? n : null })
const toneHz = computed(() => { const n = Number(toneInput.value); return Number.isFinite(n) && n >= 200 && n <= 3000 ? n : undefined })
const qualityLabel: Record<AudioKeyingResult['quality'], string> = { tot: 'Tốt', trung_binh: 'Trung bình', kem: 'Kém', khong_co_tin_hieu: 'Không thấy tín hiệu' }
const qualityVariant = (q: AudioKeyingResult['quality']) => (q === 'tot' ? 'success' : q === 'trung_binh' ? 'secondary' : 'destructive')
const markers = computed(() => (analysis.value?.issues ?? []).map(i => ({ ms: i.startMs, tone: issueTone(i.kind) })))
const sizeLabel = computed(() => (fileSize.value >= 1048576 ? `${(fileSize.value / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.round(fileSize.value / 1024)} KB`))
const minutes = (sec: number): string => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`
const ms1 = (x: number | null | undefined): string => (x === null || x === undefined ? '—' : `${Math.round(x)} ms`)
const ratio2 = (x: number | null | undefined): string => (x === null || x === undefined ? '—' : x.toFixed(2).replace('.', ','))

const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))

function grade() {
  const ex = extracted.value
  analysis.value = ex && ex.marks.length >= 2
    ? analyzeKeying(ex.marks, { targetUnitMs: targetGpm.value ? unitMsOfGpm(targetGpm.value) : undefined, expectedText: expectedText.value.trim() || undefined, tolerance: tolerance.value, gapMode: gapMode.value })
    : null
}

/** Mix về đơn kênh, chỉ lấy tối đa MAX_SECONDS giây đầu để giữ bộ nhớ và thời gian xử lý hợp lý. */
function toMono(buf: AudioBuffer): Float32Array {
  const n = Math.min(buf.length, Math.floor(buf.sampleRate * MAX_SECONDS))
  const out = new Float32Array(n)
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const ch = buf.getChannelData(c)
    for (let i = 0; i < n; i++) out[i] = out[i]! + ch[i]! / buf.numberOfChannels
  }
  return out
}

async function extract() {
  if (!pcm) return
  step.value = 'Đang dò tần số và tách tín hiệu…'
  await frame()
  const res = extractKeyMarks(pcm.data, pcm.sampleRate, { toneHz: toneHz.value, maxSeconds: MAX_SECONDS })
  // Mẫu đã được cắt ở MAX_SECONDS khi nạp, nên báo thời lượng thật và cảnh báo tại đây.
  extracted.value = pcm.totalSec > MAX_SECONDS + 0.5
    ? { ...res, durationSec: pcm.totalSec, warnings: [`Tệp dài ${(pcm.totalSec / 60).toFixed(1).replace('.', ',')} phút; chỉ phân tích ${MAX_SECONDS / 60} phút đầu.`, ...res.warnings] }
    : res
  grade()
}

async function loadFile(file: File) {
  error.value = ''
  if (!/^audio\//.test(file.type) && !/\.(mp3|wav|ogg|oga|m4a|aac|flac|webm)$/i.test(file.name)) { error.value = 'Hãy chọn tệp âm thanh (mp3, wav, ogg, m4a…).'; return }
  if (file.size > MAX_MB * 1024 * 1024) { error.value = `Tệp lớn hơn ${MAX_MB} MB. Hãy cắt ngắn trước khi tải.`; return }
  busy.value = true
  cursorMs.value = null
  extracted.value = null
  analysis.value = null
  pcm = null
  try {
    step.value = file.size > LARGE_FILE_MB * 1024 * 1024 ? 'Đang giải mã tệp lớn, có thể mất vài chục giây…' : 'Đang giải mã âm thanh…'
    await frame()
    const bytes = await file.arrayBuffer()
    let ctx: BaseAudioContext
    try { ctx = new OfflineAudioContext(1, 1, DECODE_RATE) } catch { ctx = await getCtx() } // trình duyệt không hỗ trợ mức thấp thì dùng ngữ cảnh chung
    const buffer = await ctx.decodeAudioData(bytes)
    pcm = { data: toMono(buffer), sampleRate: buffer.sampleRate, totalSec: buffer.duration }
    if (audioUrl.value) URL.revokeObjectURL(audioUrl.value)
    audioUrl.value = URL.createObjectURL(file)
    fileName.value = file.name
    fileSize.value = file.size
    await extract()
  } catch {
    error.value = file.size > LARGE_FILE_MB * 1024 * 1024
      ? 'Không đọc được tệp này, có thể do tệp quá lớn so với bộ nhớ của thiết bị hoặc tệp bị hỏng. Hãy cắt ngắn tệp (vài phút là đủ để chấm) hoặc thử trên máy tính.'
      : 'Không đọc được tệp này. Hãy thử định dạng khác (mp3 hoặc wav) hoặc kiểm tra tệp có bị hỏng không.'
    pcm = null
  } finally {
    busy.value = false
    step.value = ''
  }
}

function onPick(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) void loadFile(file)
  input.value = ''
}
function onDrop(e: DragEvent) {
  dragging.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file) void loadFile(file)
}
async function retone() { busy.value = true; try { await extract() } finally { busy.value = false; step.value = '' } }
function seek(ms: number) { player.value?.seek(ms) }

// Chấm lại ngay khi đổi văn bản mẫu, độ nghiêm ngặt, tốc độ hoặc cách tách chữ; không cần giải mã lại.
watch([expectedText, tolerance, speedInput, gapMode], () => { if (extracted.value && !busy.value) grade() })
onBeforeUnmount(() => { if (audioUrl.value) URL.revokeObjectURL(audioUrl.value); pcm = null })
</script>

<template>
  <div class="flex flex-col gap-6">
    <div data-guide="audio-intro">
      <LayoutPageHead title="Chấm tệp âm thanh" desc="Tải tệp mp3 hoặc wav chứa tín hiệu Morse. Hệ thống dò tần số âm, vẽ dạng sóng, đọc nội dung và chỉ ra đoạn nào dính, rời hoặc méo. Âm thanh được xử lý ngay trên thiết bị, không tải lên máy chủ." />
    </div>

    <section class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div class="flex min-w-0 flex-col gap-5">
        <!-- ========== 1. Chọn tệp ========== -->
        <label
          class="group relative flex cursor-pointer overflow-hidden rounded-xl border-2 border-dashed transition-colors"
          :class="[dragging ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-foreground/40', audioUrl && !busy ? 'items-center gap-4 px-4 py-3' : 'flex-col items-center justify-center gap-3 px-6 py-10 text-center']"
          data-guide="audio-drop"
          @dragover.prevent="dragging = true"
          @dragleave.prevent="dragging = false"
          @drop.prevent="onDrop"
        >
          <input type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac" class="sr-only" :disabled="busy" @change="onPick">
          <template v-if="busy">
            <LoaderCircle class="size-8 animate-spin text-muted-foreground" />
            <span class="text-base font-semibold">{{ step || 'Đang xử lý…' }}</span>
            <span class="text-xs text-muted-foreground">Mọi thao tác diễn ra trên thiết bị của bạn.</span>
          </template>
          <template v-else-if="audioUrl">
            <span class="grid size-10 shrink-0 place-items-center rounded-lg bg-muted"><FileAudio class="size-5" /></span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-semibold">{{ fileName }}</span>
              <span class="block font-mono text-[11px] text-muted-foreground">{{ sizeLabel }}{{ extracted ? ` · ${minutes(extracted.durationSec)}` : '' }}</span>
            </span>
            <span class="shrink-0 rounded-md border px-3 py-1.5 text-xs font-medium transition group-hover:bg-muted">Đổi tệp</span>
          </template>
          <template v-else>
            <span class="grid size-14 place-items-center rounded-2xl border bg-muted/60 transition group-hover:scale-105"><Upload class="size-6" /></span>
            <span class="text-lg font-semibold">Kéo thả tệp âm thanh vào đây</span>
            <span class="text-sm text-muted-foreground">hoặc bấm để chọn tệp từ thiết bị</span>
            <span class="font-mono text-[11px] text-muted-foreground">MP3 · WAV · OGG · M4A · TỐI ĐA {{ MAX_MB }} MB · {{ MAX_SECONDS / 60 }} PHÚT ĐẦU</span>
          </template>
        </label>

        <ul v-if="!audioUrl && !busy" class="grid gap-3 sm:grid-cols-3">
          <li class="flex gap-3 rounded-xl border bg-card p-4"><ScanSearch class="mt-0.5 size-5 shrink-0 text-muted-foreground" /><span class="text-sm leading-6"><b>Tự dò tần số</b><br><span class="text-muted-foreground">Tìm âm Morse trong tệp và tách từng tín hiệu.</span></span></li>
          <li class="flex gap-3 rounded-xl border bg-card p-4"><AudioLines class="mt-0.5 size-5 shrink-0 text-muted-foreground" /><span class="text-sm leading-6"><b>Đọc nội dung</b><br><span class="text-muted-foreground">Tự tách chữ theo nhịp nghỉ, kể cả khi tích ngắn, nghỉ dài.</span></span></li>
          <li class="flex gap-3 rounded-xl border bg-card p-4"><Waves class="mt-0.5 size-5 shrink-0 text-muted-foreground" /><span class="text-sm leading-6"><b>Nghe lại đoạn lỗi</b><br><span class="text-muted-foreground">Chỉ ra dính, rời, méo và cho nghe đúng chỗ đó.</span></span></li>
        </ul>
        <p v-if="error" class="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm leading-6" role="alert">{{ error }}</p>

        <!-- ========== 2. Nghe ========== -->
        <MorseAudioPlayer v-if="audioUrl" ref="player" :src="audioUrl" :markers="markers" @cursor="cursorMs = $event" />

        <!-- ========== 3. Chất lượng tín hiệu ========== -->
        <div v-if="extracted" class="rounded-xl border bg-card p-4" data-guide="audio-detect">
          <div class="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <Badge :variant="qualityVariant(extracted.quality)">Chất lượng tín hiệu: {{ qualityLabel[extracted.quality] }}</Badge>
            <span v-if="extracted.toneHz"><span class="text-muted-foreground">Tần số âm</span> <b class="font-mono">{{ Math.round(extracted.toneHz) }} Hz</b></span>
            <span v-if="extracted.snrDb"><span class="text-muted-foreground">Tín hiệu so với nền</span> <b class="font-mono">{{ extracted.snrDb.toFixed(0) }} dB</b></span>
            <span v-if="extracted.marks.length"><span class="text-muted-foreground">Số tín hiệu</span> <b class="font-mono">{{ extracted.marks.length }}</b></span>
          </div>
          <ul v-if="extracted.warnings.length" class="mt-3 space-y-1 text-xs leading-5 text-muted-foreground">
            <li v-for="(w, k) in extracted.warnings" :key="k">• {{ w }}</li>
          </ul>
          <details v-if="analysis" class="mt-3 text-xs">
            <summary class="cursor-pointer font-medium text-muted-foreground hover:text-foreground">Chi tiết kỹ thuật</summary>
            <dl class="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 font-mono sm:grid-cols-3">
              <div><dt class="text-muted-foreground">Tích (trung vị)</dt><dd>{{ ms1(analysis.metrics.unitMs) }}</dd></div>
              <div><dt class="text-muted-foreground">Tà (trung vị)</dt><dd>{{ ms1(analysis.metrics.taTichRatio !== null && analysis.metrics.unitMs !== null ? analysis.metrics.taTichRatio * analysis.metrics.unitMs : null) }}</dd></div>
              <div><dt class="text-muted-foreground">Nghỉ trong chữ</dt><dd>{{ ms1(analysis.metrics.gapUnitMs) }}</dd></div>
              <div><dt class="text-muted-foreground">Tà ÷ tích</dt><dd>{{ ratio2(analysis.metrics.taTichRatio) }}</dd></div>
              <div><dt class="text-muted-foreground">Tích ÷ nghỉ trong chữ</dt><dd>{{ ratio2(analysis.metrics.weighting) }}</dd></div>
              <div><dt class="text-muted-foreground">Cách tách chữ</dt><dd>{{ analysis.metrics.gapModel === 'cluster' ? 'Theo nhóm nghỉ' : 'Theo tỷ lệ chuẩn' }}</dd></div>
            </dl>
          </details>
        </div>

        <p v-if="extracted && !analysis && !busy" class="rounded-xl border bg-card p-4 text-sm leading-6">
          Chưa tách được tín hiệu Morse từ tệp này. Nếu biết tần số âm (thường 500–800 Hz), hãy nhập vào ô “Tần số âm” rồi bấm phân tích lại. Tệp có nhiễu quá lớn hoặc không phải tín hiệu Morse thì không thể chấm.
        </p>

        <!-- ========== 4. Dạng sóng ========== -->
        <div v-if="analysis && extracted" class="overflow-hidden rounded-xl border bg-card" data-guide="audio-timeline">
          <div class="flex items-center justify-between gap-3 border-b px-4 py-3">
            <h2 class="text-sm font-semibold">Dạng sóng của tệp</h2>
            <span class="font-mono text-[10px] text-muted-foreground">BẤM VÀO SÓNG ĐỂ NGHE TỪ ĐÓ</span>
          </div>
          <div class="p-3">
            <MorseKeyTimeline :marks="extracted.marks" :analysis="analysis" :cursor-ms="cursorMs" @seek="seek" />
          </div>
        </div>

        <!-- ========== 5. Nội dung và kết quả ========== -->
        <MorseDecodedText v-if="analysis" :analysis="analysis" seekable @seek="seek" />
        <div v-if="analysis" data-guide="audio-result">
          <MorseKeyingResultPanel :analysis="analysis" source="audio" :target-gpm="targetGpm" seekable :show-decoded="false" @seek="seek" />
        </div>

        <MorseKeyingHistoryCard />
      </div>

      <!-- ========== Thiết lập ========== -->
      <aside class="flex flex-col gap-5 rounded-xl border bg-card p-4 lg:sticky lg:top-24" data-guide="audio-setup">
        <h2 class="text-sm font-semibold">Thiết lập phân tích</h2>

        <div>
          <label for="audio-tone" class="mb-2 block text-xs font-medium text-muted-foreground">Tần số âm (Hz), để trống = tự dò</label>
          <div class="flex gap-2">
            <input id="audio-tone" v-model="toneInput" type="number" inputmode="numeric" min="200" max="3000" step="10" placeholder="Tự động" class="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 font-mono text-sm outline-none transition-colors focus:border-ring">
            <Button variant="outline" size="icon" :disabled="busy || !extracted" aria-label="Phân tích lại với tần số này" title="Phân tích lại với tần số này" @click="retone"><RefreshCw /></Button>
          </div>
          <p class="mt-2 text-xs leading-5 text-muted-foreground">Chỉ cần nhập khi tự dò sai, ví dụ tệp có nhiều nhiễu hoặc có hai âm.</p>
        </div>

        <div>
          <label for="audio-expected" class="mb-2 block text-xs font-medium text-muted-foreground">Văn bản mẫu (không bắt buộc)</label>
          <input id="audio-expected" v-model="expectedText" type="text" autocomplete="off" spellcheck="false" maxlength="120" class="h-10 w-full rounded-md border bg-background px-3 font-mono text-sm uppercase outline-none transition-colors focus:border-ring" placeholder="VD: CQ DE VN1ABC">
          <p class="mt-2 text-xs leading-5 text-muted-foreground">Có văn bản mẫu thì phân biệt chắc chắn lỗi <b>dính</b>, <b>rời</b> và nhầm tích/tà, đồng thời kiểm tra nội dung đọc được có đúng không.</p>
        </div>

        <div>
          <div class="mb-2 text-xs font-medium text-muted-foreground">Độ nghiêm ngặt</div>
          <div class="flex gap-1.5" role="group" aria-label="Độ nghiêm ngặt">
            <button v-for="l in levels" :key="l.value" type="button" class="flex-1 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors" :class="tolerance === l.value ? 'border-foreground/50 bg-muted text-foreground' : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground'" :aria-pressed="tolerance === l.value" @click="tolerance = l.value">{{ l.label }}</button>
          </div>
          <p class="mt-2 text-xs leading-5 text-muted-foreground">Cho phép lệch ±{{ Math.round(tolerance * 100) }}% so với chuẩn: tà = 3 tích, nghỉ giữa chữ = 3, giữa từ = 7.</p>
        </div>

        <div>
          <div class="mb-2 text-xs font-medium text-muted-foreground">Cách tách chữ</div>
          <div class="flex gap-1.5" role="group" aria-label="Cách tách chữ">
            <button v-for="m in gapModes" :key="m.value" type="button" class="flex-1 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors" :class="gapMode === m.value ? 'border-foreground/50 bg-muted text-foreground' : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground'" :aria-pressed="gapMode === m.value" @click="gapMode = m.value">{{ m.label }}</button>
          </div>
          <p class="mt-2 text-xs leading-5 text-muted-foreground">{{ gapModes.find(m => m.value === gapMode)?.hint }} Nếu nội dung đọc ra lộn xộn, thử đổi sang cách còn lại.</p>
        </div>

        <details class="text-xs">
          <summary class="cursor-pointer font-medium text-muted-foreground hover:text-foreground">Tùy chọn nâng cao</summary>
          <label for="audio-speed" class="mb-2 mt-3 block font-medium text-muted-foreground">Tốc độ ước tính (nhóm/phút)</label>
          <input id="audio-speed" v-model="speedInput" type="number" inputmode="numeric" min="3" max="60" placeholder="Tự động" class="h-10 w-full rounded-md border bg-background px-3 font-mono text-sm outline-none transition-colors focus:border-ring">
          <p class="mt-2 leading-5 text-muted-foreground">Chỉ giúp phân loại tích/tà khi tệp gần như chỉ có một loại tín hiệu. Bình thường để trống.</p>
        </details>
      </aside>
    </section>
  </div>
</template>
