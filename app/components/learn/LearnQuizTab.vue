<script setup lang="ts">
import { Dices, Eye, Repeat, Save } from '@lucide/vue'
import { ALL_CHARS, buildTimeline, DIGITS, GROUPS, groupById, groupChars, LETTERS } from '~/utils/morse'
import { toPlayOpts, toTimingOpts } from '~/utils/audio'
import { weakFocusChars } from '~/utils/stats'
import type { PerChar, Confusions } from '~/types'

/** Luyện nhận diện Morse: nghe rồi gõ hoặc xem riêng mã chấm-gạch rồi nhập ký tự. */
const props = defineProps<{ pool: string }>()
const emit = defineEmits<{ (e: 'update:pool', v: string): void }>()

const settings = useSettingsStore()
const sessions = useSessionsStore()
const { push } = useToast()
const player = useMorsePlayer()

const mode = ref<'listen' | 'look'>('listen')
const cur = ref<string | null>(null)
const val = ref('')
const answerInput = ref<HTMLInputElement | null>(null)
const stat = ref({ ok: 0, n: 0 })
const reveal = ref(false)
const last = ref<{ ok: boolean; c: string } | null>(null)

// Gom kết quả thành một session, ghi sau 20 lượt hoặc khi đổi nhóm/rời trang.
interface Acc { per: PerChar; conf: Confusions; correct: number; wrong: number; n: number; t0: number }
const fresh = (): Acc => ({ per: {}, conf: {}, correct: 0, wrong: 0, n: 0, t0: 0 })
let acc = fresh()
const pending = ref(0)
function flush() {
  if (acc.n >= 3) {
    sessions.record({ mode: 'quiz', cpm: settings.s.gpm * 5, groups: acc.n, sec: Math.round((Date.now() - acc.t0) / 1000), per: acc.per, conf: acc.conf, correct: acc.correct, wrong: acc.wrong, missed: 0, extra: 0, n: acc.n, profile: settings.s.profile })
  }
  acc = fresh(); pending.value = 0
}
onBeforeUnmount(flush)

const poolInfo = computed(() => {
  const p = props.pool
  if (p === 'letters') return { chars: LETTERS, abbrev: null as boolean | null }
  if (p === 'digits') return { chars: DIGITS, abbrev: null }
  if (p === 'both') return { chars: [...LETTERS, ...DIGITS], abbrev: null }
  if (p === 'weak') return { chars: weakFocusChars(sessions.table, { below: 0.9, limit: 8 }), abbrev: null }
  const g = groupById(p.slice(2))
  return g ? { chars: groupChars(g), abbrev: g.abbrev ? true : null } : { chars: LETTERS, abbrev: null }
})
const abbrev = computed(() => poolInfo.value.abbrev ?? settings.s.abbrev)
const poolHasDigits = computed(() => poolInfo.value.abbrev !== true && poolInfo.value.chars.some(char => /^\d$/.test(char)))
const options = computed(() => [
  { value: 'letters', label: 'Tất cả chữ cái' }, { value: 'digits', label: 'Tất cả chữ số' }, { value: 'both', label: 'Chữ cái và chữ số' },
  ...GROUPS.filter(g => !['az', 'digits'].includes(g.id)).map(g => ({ value: 'g:' + g.id, label: 'Nhóm: ' + g.title })),
  { value: 'weak', label: 'Ký tự cần ôn / kiểm tra thêm' },
])
const useAbbrev = (c: string) => abbrev.value && /[0-9]/.test(c)

const say = (c: string) => player.play(buildTimeline(c, toTimingOpts(settings.s, { abbrev: useAbbrev(c), charSpace: 1, wordSpace: 1 })), toPlayOpts(settings.s))
async function focusAnswerInput() {
  await nextTick()
  answerInput.value?.focus({ preventScroll: true })
  answerInput.value?.select()
}

function next() {
  const chars = poolInfo.value.chars
  if (!chars.length) { push('Chưa có ký tự hay sai. Hãy luyện thêm vài lượt ở các nhóm khác.'); return }
  let c: string
  do { c = chars[Math.floor(Math.random() * chars.length)]! } while (chars.length > 1 && c === cur.value)
  cur.value = c; val.value = ''; reveal.value = false; last.value = null
  if (mode.value === 'listen') say(c)
  void focusAnswerInput()
}
function answer(e: Event) {
  if (last.value) return
  const el = e.target as HTMLInputElement
  const c = el.value.toUpperCase().replace(/[^A-Z0-9.,?/=+()@]/g, '').slice(-1)
  val.value = c; el.value = c
  if (!cur.value || !c) return
  const ok = c === cur.value
  if (!acc.t0) acc.t0 = Date.now()
  const e1 = (acc.per[cur.value] ||= [0, 0]); e1[0]++; acc.n++
  if (ok) { e1[1]++; acc.correct++ } else { acc.wrong++; const q = (acc.conf[cur.value] ||= {}); q[c] = (q[c] || 0) + 1 }
  pending.value = acc.n
  if (acc.n >= 20) flush()
  stat.value = { ok: stat.value.ok + (ok ? 1 : 0), n: stat.value.n + 1 }
  last.value = { ok, c }
  if (ok) setTimeout(next, 600)
  else { reveal.value = true }
}
function changePool(v: string) { flush(); emit('update:pool', v); cur.value = null; val.value = ''; reveal.value = false; last.value = null }
function changeMode(v: string) { mode.value = v as 'listen' | 'look'; cur.value = null; val.value = ''; reveal.value = false; last.value = null }
const finish = () => { flush(); push('Đã lưu lượt luyện.', 'ok') }

useHotkeys(() => ({ r: () => { if (mode.value === 'listen' && cur.value) say(cur.value) }, enter: next, esc: () => player.stop() }))
</script>

<template>
  <Card>
    <CardHeader class="flex-row flex-wrap items-start justify-between gap-4 max-sm:flex-col">
      <div>
        <CardTitle>Luyện nghe nhận ký tự</CardTitle>
        <CardDescription>{{ poolInfo.chars.length ? `${poolInfo.chars.length} ký tự trong nhóm luyện` : 'Chưa có ký tự nào trong nhóm này.' }}</CardDescription>
      </div>
      <div class="flex items-center gap-2">
        <Badge variant="secondary">Đúng {{ stat.ok }}/{{ stat.n }}</Badge>
        <Badge v-if="stat.n > 0" :variant="stat.ok / stat.n >= 0.9 ? 'success' : 'outline'">{{ Math.round((stat.ok / stat.n) * 100) }}%</Badge>
      </div>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <Field label="Luyện nhóm nào?"><Select :model-value="props.pool" :options="options" aria-label="Nhóm luyện" @update:model-value="changePool($event)" /></Field>
      <Field label="Kiểu luyện">
        <Segmented :model-value="mode" :options="[{ value: 'listen', label: 'Nghe rồi gõ' }, { value: 'look', label: 'Xem mã rồi gõ' }]" @update:model-value="changeMode($event)" />
      </Field>
      <SwitchRow v-if="poolHasDigits" label="Phát số tắt" hint="Chỉ rút gọn mã khi ký tự đang luyện là chữ số." :model-value="settings.s.abbrev" @update:model-value="settings.set({ abbrev: $event })" />
      <p class="text-xs leading-5 text-muted-foreground">{{ mode === 'listen' ? 'Bắt đầu nghe, nhận diện âm thanh rồi gõ ký tự trên bàn phím. Con trỏ sẽ tự sẵn sàng — không cần chạm vào ô nhập.' : 'Mã chấm-gạch sẽ hiện ra, không hiện chữ cái. Hãy tự nhận diện mã rồi gõ ký tự tương ứng.' }}</p>
      <div class="quiz-start-row flex flex-wrap items-center gap-2">
        <Button @click="next"><Dices />{{ cur ? 'Ký tự tiếp theo' : (mode === 'listen' ? 'Bắt đầu nghe và gõ' : 'Bắt đầu xem mã rồi gõ') }}</Button>
        <Button v-if="mode === 'listen'" variant="outline" :disabled="!cur" @click="cur && say(cur)"><Repeat />Nghe lại</Button>
        <Button variant="ghost" :disabled="!cur" @click="reveal = true"><Eye />Xem đáp án</Button>
        <MorseLamp v-if="mode === 'listen'" :on="player.lamp.value" />
      </div>
      <div v-if="mode === 'look' && cur" class="quiz-code-prompt" role="group" aria-label="Mã Morse cần nhận diện">
        <span class="eyebrow">NHẬN DIỆN MÃ CHẤM — GẠCH</span>
        <MorsePattern :ch="cur" :abbrev="useAbbrev(cur)" big :preview="mode === 'look'" :preview-character="mode !== 'look' || reveal" label="Mã Morse cần nhận diện, chưa hiện đáp án" />
      </div>
      <div v-if="cur && mode === 'listen'" class="quiz-typing-hint" aria-live="polite">
        <span class="quiz-typing-hint-mark" aria-hidden="true">⌨</span>
        <span><b>Gõ trực tiếp trên bàn phím</b><small>Ô nhập đã tự sẵn sàng — không cần bấm chuột vào ô.</small></span>
      </div>
      <input
        ref="answerInput"
        :value="val"
        :disabled="!cur"
        :readonly="!!last"
        maxlength="2"
        class="quiz-answer-input h-14 w-full rounded-md border border-input bg-card px-3 text-center font-mono text-2xl tracking-widest focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/20 disabled:opacity-50"
        :class="{ 'is-correct': last?.ok, 'is-wrong': last && !last.ok }"
        :placeholder="cur ? (mode === 'listen' ? 'Gõ ký tự bạn vừa nghe' : 'Gõ ký tự tương ứng với mã') : (mode === 'listen' ? 'Bấm “Bắt đầu nghe và gõ” để bắt đầu' : 'Bấm “Bắt đầu xem mã rồi gõ” để bắt đầu')" autocomplete="off" autocapitalize="characters" spellcheck="false" :aria-label="mode === 'listen' ? 'Gõ ký tự nghe được' : 'Nhập ký tự theo mã Morse đang hiển thị'"
        @input="answer"
      />
      <div v-if="reveal && cur && !last" class="quiz-answer-feedback quiz-reveal-answer" role="status" aria-live="polite">
        <div class="min-w-0 flex-1">
          <b>Đáp án: {{ cur }}</b>
          <p>Mã Morse tương ứng với ký tự này:</p>
          <div class="mt-2 flex flex-col items-start gap-2"><MorseGlyph :ch="cur" :abbrev="useAbbrev(cur)" big /></div>
        </div>
        <Button size="sm" variant="outline" @click="next">Ký tự tiếp theo</Button>
      </div>
      <div v-if="last && cur" class="quiz-answer-feedback" :class="last.ok ? 'is-correct' : 'is-wrong'" role="status" aria-live="polite">
        <span class="quiz-feedback-icon" aria-hidden="true">{{ last.ok ? '✓' : '×' }}</span>
        <div class="min-w-0 flex-1">
          <b>{{ last.ok ? 'Chính xác!' : 'Chưa đúng' }}</b>
          <p v-if="last.ok">Tốt lắm. Ký tự tiếp theo sẽ tự phát sau một chút.</p>
          <p v-else>Bạn gõ <strong>{{ last.c }}</strong>, tín hiệu đúng là <strong>{{ cur }}</strong>. Hãy nghe lại hoặc chuyển sang ký tự tiếp theo.</p>
          <div v-if="reveal" class="mt-2"><MorseGlyph :ch="cur" :abbrev="useAbbrev(cur)" big /></div>
        </div>
        <Button v-if="!last.ok" size="sm" variant="outline" @click="next">Ký tự tiếp theo</Button>
      </div>
      <MorseHotkeyHint :items="[['R', 'nghe lại'], ['Enter', 'ký tự tiếp theo'], ['Esc', 'dừng']]" />
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-xs text-muted-foreground">Kết quả được lưu vào “Tiến bộ” để gợi ý các ký tự bạn hay nhầm.</p>
        <Button variant="outline" size="sm" :disabled="pending < 3" @click="finish"><Save />Kết thúc lượt</Button>
      </div>
    </CardContent>
  </Card>
</template>
