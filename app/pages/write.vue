<script setup lang="ts">
import { Check, Trash2, Play, RotateCw, Info, Sparkles, Square, RotateCcw, X } from '@lucide/vue'
import { buildTimeline, DIGITS, LETTERS, randomGroups } from '~/utils/morse'
import { toPlayOpts, toTimingOpts } from '~/utils/audio'
import { gradeHandwriting, requestHandwritingRead, UNREADABLE, type HandwritingPool } from '~/utils/handwriting'

useHead({ title: 'Luyện thu viết chữ (Beta)' })
interface InkApi { undo(): void; redo(): void; clear(): void; toPng(size?: number): string; isEmpty(): boolean }

const settings = useSettingsStore()
const sessions = useSessionsStore()
const player = useMorsePlayer()
const consent = useAiConsent()
const aiSettings = useAiChatSettings()
const { push } = useToast()

const pool = ref<HandwritingPool>('letters')
const len = ref(8)
const chars = ref<string[]>([])
const active = ref(0)
const phase = ref<'write' | 'review'>('write')
const autoAdvance = ref(true)
const penOnly = ref(false)
const hintMorse = useLocalRef('write-hint-morse', false)
const hintChar = useLocalRef('write-hint-char', false)
const hintCh = computed(() => (phase.value === 'write' ? chars.value[active.value] : undefined))
const empties = ref<boolean[]>([])
const marks = ref<(boolean | null)[]>([])
const reads = ref<(string | undefined)[]>([])
const aiBusy = ref(false)
const aiError = ref('')
const startedAt = ref(0)
const msgId = ref(0)
let saved = false
let advanceTimer: ReturnType<typeof setTimeout> | undefined
const cellApis: (InkApi | null)[] = []

const poolOptions = [{ value: 'letters', label: 'Chữ cái' }, { value: 'digits', label: 'Chữ số' }, { value: 'both', label: 'Cả hai' }]
const alphabet = computed(() => pool.value === 'letters' ? LETTERS : pool.value === 'digits' ? DIGITS : [...LETTERS, ...DIGITS])
const aiReady = computed(() => consent.enabled.value && !!aiSettings.value.apiKey.trim())
const grade = computed(() => phase.value === 'review' ? gradeHandwriting(chars.value, reads.value, marks.value, empties.value.map(e => !e)) : null)
const pending = computed(() => chars.value.filter((_, i) => !empties.value[i] && marks.value[i] == null && reads.value[i] == null).length)
const writtenCount = computed(() => empties.value.filter(e => !e).length)

function newMessage() {
  player.stop(); clearTimeout(advanceTimer)
  chars.value = randomGroups(1, alphabet.value, len.value)[0]!.split('')
  active.value = 0; phase.value = 'write'; saved = false; aiError.value = ''; startedAt.value = performance.now()
  empties.value = chars.value.map(() => true); marks.value = chars.value.map(() => null); reads.value = chars.value.map(() => undefined)
  msgId.value++
}
async function play() {
  if (!chars.value.length) newMessage()
  const tl = buildTimeline(chars.value.join(''), toTimingOpts(settings.s, { abbrev: false }))
  await player.play(tl, toPlayOpts({ ...settings.s, profile: 'clean', noiseVol: 0, randomize: false, pitchJitter: 0, distortion: 0 }))
}
// Vue gọi ref hàm với null rồi với phần tử mới mỗi lần render; bỏ qua null để không xóa tham chiếu vừa gán.
const setApi = (i: number, el: unknown) => { if (el) cellApis[i] = el as InkApi }
const setPool = (v: string | undefined) => { pool.value = (v ?? 'letters') as HandwritingPool; newMessage() }
function onChange(i: number, info: { empty: boolean }) { empties.value[i] = info.empty }
function onStrokeEnd(i: number) {
  clearTimeout(advanceTimer)
  if (!autoAdvance.value || i >= chars.value.length - 1 || phase.value !== 'write') return
  advanceTimer = setTimeout(() => { if (active.value === i && !empties.value[i]) active.value = i + 1 }, 900)
}
function undoActive() { cellApis[active.value]?.undo() }
function redoActive() { cellApis[active.value]?.redo() }
function clearActive() { cellApis[active.value]?.clear() }
function check() { player.stop(); clearTimeout(advanceTimer); phase.value = 'review' }
function mark(i: number, ok: boolean) { marks.value[i] = marks.value[i] === ok ? null : ok }

async function askAi() {
  aiError.value = ''
  const idx = chars.value.map((_, i) => i).filter(i => !empties.value[i])
  if (!idx.length) { aiError.value = 'Chưa có ô nào được viết.'; return }
  aiBusy.value = true
  try {
    const out = await requestHandwritingRead({ apiKey: aiSettings.value.apiKey, model: aiSettings.value.model, images: idx.map(i => cellApis[i]!.toPng(96)), pool: pool.value })
    idx.forEach((cell, k) => { reads.value[cell] = out[k] ?? UNREADABLE })
  } catch (error) { aiError.value = error instanceof Error ? error.message : 'Không gọi được AI.' }
  finally { aiBusy.value = false }
}
function save() {
  if (!grade.value || saved || !writtenCount.value) return
  sessions.record({
    mode: 'write', name: `Chép tay (Beta) · ${chars.value.length} ký tự`, kind: `write-${pool.value}`, cpm: settings.s.gpm * 5,
    groups: 1, sec: Math.max(1, Math.round((performance.now() - startedAt.value) / 1000)), profile: 'clean', ...grade.value.align,
  })
  saved = true; push('Đã lưu kết quả luyện chép tay.', 'ok')
}
onMounted(newMessage)
onBeforeUnmount(() => { player.stop(); clearTimeout(advanceTimer) })
</script>

<template>
  <div class="flex flex-col gap-5" data-guide="page-root">
    <div class="flex flex-wrap items-center gap-3">
      <LayoutPageHead title="Luyện thu viết chữ" desc="Nghe tín hiệu Morse và viết tay từng ký tự vào ô, như chép bản điện ra giấy." />
      <Badge variant="secondary" class="uppercase tracking-wide">Beta</Badge>
    </div>
    <div class="flex items-start gap-2 rounded-lg border border-dashed bg-muted/40 px-3 py-2 text-xs leading-5 text-muted-foreground" role="note">
      <Info class="mt-0.5 size-3.5 shrink-0" />
      <p>Bản thử nghiệm. Nhận dạng chữ viết tay bằng AI có thể đọc sai (nhất là O/0, I/1, S/5); bạn luôn có thể tự chấm từng ô. Ảnh chữ viết chỉ được gửi tới Google khi bạn bật chia sẻ AI và bấm "Nhờ AI đọc".</p>
    </div>

    <Card>
      <CardHeader class="gap-3">
        <div class="flex flex-wrap items-end gap-4">
          <div class="flex flex-col gap-1.5"><span class="text-xs font-medium text-muted-foreground">Ký tự</span><Segmented :model-value="pool" :options="poolOptions" @update:model-value="setPool" /></div>
          <label class="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">Số ký tự: <b class="font-mono text-foreground">{{ len }}</b>
            <input v-model.number="len" type="range" min="3" max="16" class="w-40" :disabled="phase === 'review'" @change="newMessage">
          </label>
          <div class="flex flex-wrap gap-2">
            <Button @click="play"><Play class="size-4" />Phát</Button>
            <Button variant="outline" @click="player.stop()"><Square class="size-4" />Dừng</Button>
            <Button variant="outline" @click="newMessage">Bản điện mới</Button>
          </div>
        </div>
        <MorseLamp :on="player.lamp.value" />
        <div class="grid gap-2 sm:grid-cols-2">
          <SwitchRow label="Gợi ý mã Morse" hint="Hiện chấm và gạch của ô đang viết." :model-value="hintMorse" @update:model-value="hintMorse = $event" />
          <SwitchRow label="Hiện ký tự cần viết" hint="Hiện luôn ký tự của ô đang viết để tập viết." :model-value="hintChar" @update:model-value="hintChar = $event" />
        </div>
        <div v-if="hintCh && (hintMorse || hintChar)" class="flex flex-wrap items-center gap-4 rounded-lg border border-dashed bg-muted/30 px-3 py-2" aria-live="polite">
          <span class="text-xs text-muted-foreground">Ô {{ active + 1 }}</span>
          <b v-if="hintChar" class="font-mono text-3xl leading-none">{{ hintCh }}</b>
          <MorsePattern v-if="hintMorse" :ch="hintCh" preview label="Gợi ý mã Morse của ô đang viết" />
        </div>
      </CardHeader>
      <CardContent class="flex flex-col gap-4">
        <div class="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8" role="group" aria-label="Các ô viết tay">
          <div v-for="(ch, i) in chars" :key="`${msgId}-${i}`" class="flex flex-col gap-1">
            <div class="rounded-lg ring-offset-2 transition-shadow" :class="[active === i && phase === 'write' ? 'ring-2 ring-primary' : '', phase === 'review' ? (grade?.verdicts[i] === 'ok' ? 'ring-2 ring-success' : grade?.verdicts[i] === 'bad' ? 'ring-2 ring-destructive' : '') : '']" @pointerdown="active = i">
              <InkCanvas :ref="(el) => setApi(i, el)" :disabled="phase === 'review'" :pen-only="penOnly" :label="`Ô ${i + 1}`" @change="onChange(i, $event)" @stroke-end="onStrokeEnd(i)" @focus-cell="active = i" />
            </div>
            <div class="flex min-h-7 items-center justify-between gap-1 text-xs">
              <span class="text-muted-foreground">{{ i + 1 }}</span>
              <template v-if="phase === 'review'">
                <b class="font-mono text-base">{{ ch }}</b>
                <span v-if="reads[i] !== undefined" class="font-mono text-muted-foreground" :title="'AI đọc'">AI:{{ reads[i] }}</span>
                <span class="flex gap-0.5">
                  <button type="button" class="grid size-6 place-items-center rounded border" :class="marks[i] === true ? 'border-success bg-success/15 text-success' : ''" :aria-label="`Ô ${i + 1}: đánh dấu đúng`" @click="mark(i, true)"><Check class="size-3.5" /></button>
                  <button type="button" class="grid size-6 place-items-center rounded border" :class="marks[i] === false ? 'border-destructive bg-destructive/15 text-destructive' : ''" :aria-label="`Ô ${i + 1}: đánh dấu sai`" @click="mark(i, false)"><X class="size-3.5" /></button>
                </span>
              </template>
            </div>
          </div>
        </div>

        <div v-if="phase === 'write'" class="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" @click="undoActive"><RotateCcw class="size-4" />Hoàn tác</Button>
          <Button variant="outline" size="sm" @click="redoActive"><RotateCw class="size-4" />Làm lại</Button>
          <Button variant="outline" size="sm" @click="clearActive"><Trash2 class="size-4" />Xóa ô</Button>
          <label class="ml-2 flex items-center gap-2 text-xs"><input v-model="autoAdvance" type="checkbox">Tự sang ô kế tiếp</label>
          <label class="flex items-center gap-2 text-xs"><input v-model="penOnly" type="checkbox">Chỉ nhận bút (chống chạm nhầm)</label>
          <Button class="ml-auto" :disabled="!writtenCount" @click="check"><Check class="size-4" />Kiểm tra ({{ writtenCount }}/{{ chars.length }} ô)</Button>
        </div>

        <div v-else class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <Button :disabled="!aiReady || aiBusy" @click="askAi"><Sparkles class="size-4" />{{ aiBusy ? 'Đang đọc…' : 'Nhờ AI đọc chữ' }}</Button>
            <span v-if="!aiReady" class="text-xs text-muted-foreground">Cần bật chia sẻ AI và nhập API key cá nhân trong <NuxtLink to="/settings">Cài đặt</NuxtLink>. Có thể tự chấm bằng nút ✓ / ✗.</span>
            <span v-if="aiError" class="text-xs text-destructive" role="alert">{{ aiError }}</span>
          </div>
          <div v-if="grade" class="grid gap-3 sm:grid-cols-4">
            <div class="rounded-lg border p-3"><span class="text-xs text-muted-foreground">Đúng</span><div class="font-mono text-2xl font-semibold">{{ grade.align.correct }}/{{ grade.align.n }}</div></div>
            <div class="rounded-lg border p-3"><span class="text-xs text-muted-foreground">Sai</span><div class="font-mono text-2xl font-semibold">{{ grade.align.wrong }}</div></div>
            <div class="rounded-lg border p-3"><span class="text-xs text-muted-foreground">Bỏ trống</span><div class="font-mono text-2xl font-semibold">{{ grade.align.missed }}</div></div>
            <div class="rounded-lg border p-3"><span class="text-xs text-muted-foreground">Chưa chấm</span><div class="font-mono text-2xl font-semibold">{{ pending }}</div></div>
          </div>
          <div class="flex flex-wrap gap-2">
            <Button :disabled="pending > 0 || !writtenCount || saved" @click="save">{{ saved ? 'Đã lưu' : 'Lưu kết quả' }}</Button>
            <Button variant="outline" @click="newMessage">Bản điện mới</Button>
          </div>
          <p v-if="pending > 0" class="text-xs text-muted-foreground">Chấm hết các ô đã viết (✓ / ✗ hoặc nhờ AI đọc) để lưu kết quả vào thống kê.</p>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
