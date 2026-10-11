<script setup lang="ts">
import { Check, Play, Square } from 'lucide-vue-next'
import { alignStats, buildTimeline, gradeGroups } from '~/utils/morse'
import { generate } from '~/utils/messages'
import { toPlayOpts, toTimingOpts } from '~/utils/audio'

/** Bài tập thu bản điện: nghe một bản điện ngẫu nhiên, gõ lại, chấm từng nhóm. */
const settings = useSettingsStore()
const sessions = useSessionsStore()
const { push } = useToast()
const player = useMorsePlayer()

const kind = useLocalRef('practice-kind', 'letters')
const groups = useLocalRef('practice-groups', 10)
const msg = ref<string[]>([])
const typed = ref('')
const grade = ref<ReturnType<typeof gradeGroups> | null>(null)

const timing = computed(() => toTimingOpts(settings.s, { abbrev: settings.s.abbrev && kind.value === 'digits' }))
const playMsg = () => { if (msg.value.length) void player.play(buildTimeline(msg.value.join(' '), timing.value), toPlayOpts(settings.s)) }
function start() {
  msg.value = generate(kind.value, groups.value).split(' ')
  typed.value = ''; grade.value = null
  playMsg()
}
function submit() {
  if (!msg.value.length || !typed.value.trim()) return
  player.stop()
  grade.value = gradeGroups(msg.value, typed.value.toUpperCase().split(/\s+/).filter(Boolean))
  const st = alignStats(msg.value.join(' '), typed.value)
  sessions.record({ mode: 'practice', kind: kind.value, cpm: timing.value.cpm, groups: msg.value.length, sec: Math.round(player.elapsed.value || player.total.value), profile: settings.s.profile, ...st })
  push('Đã chấm và lưu vào lịch sử.', 'ok')
}
useHotkeys(() => ({
  space: () => (player.playing.value ? player.stop() : msg.value.length ? playMsg() : start()),
  r: playMsg, enter: start, esc: () => player.stop(), 'ctrl+enter': submit,
}))
</script>

<template>
  <div class="flex flex-col gap-6">
    <LayoutPageHead title="Bài tập thu bản điện" desc="Thu một bản điện ngẫu nhiên, gõ lại, chương trình chấm từng nhóm cho bạn." />
    <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div class="flex min-w-0 flex-col gap-5">
        <Card>
          <CardHeader class="flex-row flex-wrap items-start justify-between gap-4 max-sm:flex-col">
            <div>
              <CardTitle>Làm bài</CardTitle>
              <CardDescription>{{ msg.length ? `${msg.length} nhóm · ${settings.s.gpm * 5} ký tự/phút` : 'Thiết lập rồi nhấn “Bắt đầu bài tập”.' }}</CardDescription>
            </div>
            <Button v-if="!player.playing.value" data-testid="practice-start" @click="start"><Play />{{ msg.length ? 'Bài tập mới' : 'Bắt đầu bài tập' }}</Button>
            <Button v-else variant="destructive" @click="player.stop()"><Square />Dừng</Button>
          </CardHeader>
          <CardContent class="flex flex-col gap-4">
            <MorseLamp :on="player.lamp.value" />
            <MorsePlayProgress :elapsed="player.elapsed.value" :total="player.total.value" />
            <Textarea v-model="typed" rows="7" class="font-mono" :disabled="!msg.length" placeholder="Gõ bản điện thu được, các nhóm cách nhau dấu cách…" autocapitalize="characters" />
            <div><Button :disabled="!msg.length || !typed.trim()" data-testid="practice-submit" @click="submit"><Check />Chấm bài</Button></div>
            <MorseHotkeyHint :items="[['Space', 'phát/dừng'], ['R', 'phát lại'], ['Enter', 'bài mới'], ['Esc', 'dừng'], ['Ctrl+Enter', 'chấm bài']]" />
          </CardContent>
        </Card>
        <Card v-if="grade">
          <CardHeader class="flex-row flex-wrap items-start justify-between gap-4 max-sm:flex-col">
            <div><CardTitle>Kết quả</CardTitle><CardDescription>Nhóm đỏ là nhóm sai; đáp án nằm bên dưới.</CardDescription></div>
            <div class="flex flex-wrap gap-2">
              <Badge variant="success">Điểm {{ grade.score.toFixed(1) }}</Badge>
              <Badge variant="secondary">{{ grade.exact }}/{{ grade.groups }} nhóm đúng</Badge>
              <Badge variant="outline">{{ Math.round((grade.okChars / grade.chars) * 100) }}% ký tự</Badge>
            </div>
          </CardHeader>
          <CardContent><MorseGradeView :grade="grade" /></CardContent>
        </Card>
      </div>
      <div class="flex min-w-0 flex-col gap-5">
        <Card>
          <CardHeader><CardTitle>Thiết lập bài tập</CardTitle></CardHeader>
          <CardContent class="flex flex-col gap-4">
            <Field label="Loại bản điện">
              <Segmented v-model="kind" :options="[{ value: 'letters', label: 'Chữ' }, { value: 'digits', label: 'Số' }, { value: 'mixed5', label: 'Chữ + số' }]" />
            </Field>
            <Field label="Số nhóm" :right="groups"><Slider v-model="groups" :min="2" :max="100" aria-label="Số nhóm" /></Field>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Tốc độ, âm thanh và nhiễu</CardTitle></CardHeader>
          <CardContent><SettingsAudioPanel /></CardContent>
        </Card>
      </div>
    </div>
  </div>
</template>
