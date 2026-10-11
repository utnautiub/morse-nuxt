<script setup lang="ts">
import { Dices, Eye, Repeat, Save } from 'lucide-vue-next'
import { ALL_CHARS, buildTimeline, DIGITS, GROUPS, groupById, groupChars, LETTERS } from '~/utils/morse'
import { toPlayOpts, toTimingOpts } from '~/utils/audio'
import { weakChars } from '~/utils/stats'
import type { PerChar, Confusions } from '~/types'

/** Luyện nghe nhận ký tự: chọn nhóm, nghe rồi gõ hoặc xem mã rồi gõ. Kết quả được ghi vào lịch sử. */
const props = defineProps<{ pool: string }>()
const emit = defineEmits<{ (e: 'update:pool', v: string): void }>()

const settings = useSettingsStore()
const sessions = useSessionsStore()
const { push } = useToast()
const player = useMorsePlayer()

const mode = ref<'listen' | 'look'>('listen')
const cur = ref<string | null>(null)
const val = ref('')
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
  if (p === 'weak') return { chars: weakChars(sessions.table, { minN: 2, below: 0.85, limit: 8 }), abbrev: null }
  const g = groupById(p.slice(2))
  return g ? { chars: groupChars(g), abbrev: !!g.abbrev } : { chars: LETTERS, abbrev: null }
})
const abbrev = computed(() => poolInfo.value.abbrev ?? settings.s.abbrev)
const options = computed(() => [
  { value: 'letters', label: 'Tất cả chữ cái' }, { value: 'digits', label: 'Tất cả chữ số' }, { value: 'both', label: 'Chữ cái và chữ số' },
  ...GROUPS.filter(g => !['az', 'digits'].includes(g.id)).map(g => ({ value: 'g:' + g.id, label: 'Nhóm: ' + g.title })),
  { value: 'weak', label: 'Ký tự hay sai của tôi' },
])
const useAbbrev = (c: string) => abbrev.value && /[0-9]/.test(c)

const say = (c: string) => player.play(buildTimeline(c, toTimingOpts(settings.s, { abbrev: useAbbrev(c), charSpace: 1, wordSpace: 1 })), toPlayOpts(settings.s))
function next() {
  const chars = poolInfo.value.chars
  if (!chars.length) { push('Chưa có ký tự hay sai. Hãy luyện thêm vài lượt ở các nhóm khác.'); return }
  let c: string
  do { c = chars[Math.floor(Math.random() * chars.length)]! } while (chars.length > 1 && c === cur.value)
  cur.value = c; val.value = ''; reveal.value = false; last.value = null
  if (mode.value === 'listen') say(c)
}
function answer(e: Event) {
  const el = e.target as HTMLInputElement
  const c = el.value.toUpperCase().slice(-1)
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
  else { reveal.value = true; if (mode.value === 'look') say(cur.value) }
}
function changePool(v: string) { flush(); emit('update:pool', v); cur.value = null; reveal.value = false }
function changeMode(v: string) { mode.value = v as 'listen' | 'look'; cur.value = null; reveal.value = false }
const finish = () => { flush(); push('Đã lưu lượt luyện.', 'ok') }

useHotkeys(() => ({ r: () => { if (cur.value) say(cur.value) }, enter: next, esc: () => player.stop() }))
</script>

<template>
  <Card>
    <CardHeader class="flex-row flex-wrap items-start justify-between gap-4 max-sm:flex-col">
      <div>
        <CardTitle>Luyện nghe nhận ký tự</CardTitle>
        <CardDescription>{{ poolInfo.chars.length ? `${poolInfo.chars.length} ký tự: ${poolInfo.chars.join(' ')}` : 'Chưa có ký tự nào trong nhóm này.' }}</CardDescription>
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
      <div class="flex flex-wrap items-center gap-2">
        <Button @click="next"><Dices />{{ cur ? 'Ký tự khác' : 'Bắt đầu' }}</Button>
        <Button variant="outline" :disabled="!cur" @click="cur && say(cur)"><Repeat />Nghe lại</Button>
        <Button variant="ghost" :disabled="!cur" @click="reveal = true"><Eye />Xem đáp án</Button>
        <MorseLamp :on="player.lamp.value" />
      </div>
      <div v-if="mode === 'look' && cur" class="flex justify-center py-2"><MorseGlyph :ch="cur" :abbrev="useAbbrev(cur)" big :mask="!reveal" /></div>
      <input
        :value="val"
        :disabled="!cur"
        maxlength="2"
        class="h-14 w-full rounded-md border border-input bg-card px-3 text-center font-mono text-2xl tracking-widest focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/20 disabled:opacity-50"
        :placeholder="cur ? '?' : 'Nhấn “Bắt đầu”'" autocomplete="off" autocapitalize="characters" aria-label="Ký tự nghe được"
        @input="answer"
      />
      <div v-if="reveal && cur" class="flex items-center gap-4 rounded-lg bg-muted p-3">
        <MorseGlyph v-if="mode === 'listen'" :ch="cur" :abbrev="useAbbrev(cur)" big />
        <p class="text-sm">
          <template v-if="last && !last.ok">Bạn gõ <b>{{ last.c }}</b>, đáp án đúng là <b>{{ cur }}</b>.</template>
          <template v-else>Đáp án: <b>{{ cur }}</b>.</template>
          <Button variant="link" size="sm" @click="next">Ký tự tiếp theo</Button>
        </p>
      </div>
      <MorseHotkeyHint :items="[['R', 'nghe lại'], ['Enter', 'ký tự khác'], ['Esc', 'dừng']]" />
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-xs text-muted-foreground">Kết quả được lưu vào “Tiến bộ” để gợi ý các ký tự bạn hay nhầm.</p>
        <Button variant="outline" size="sm" :disabled="pending < 3" @click="finish"><Save />Kết thúc lượt</Button>
      </div>
    </CardContent>
  </Card>
</template>
