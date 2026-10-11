<script setup lang="ts">
import { Eye, RotateCcw, Square, Target, Volume2 } from 'lucide-vue-next'
import type { ExamState } from '~/composables/useExam'

/** Báo cáo sau khi thi: độ chính xác, đúng/sai/bỏ sót, ký tự yếu, điểm, xem lỗi, nghe đọc đáp án (chỉ khi tự kiểm tra). */
const props = defineProps<{ e: ExamState }>()
const speaker = useSpeaker()
const show = ref(false)
const readCpm = ref(60)

const R = computed(() => props.e.result!)
const stat = (g: { exact: number; groups: number; okChars: number; chars: number }) => `${g.exact}/${g.groups} nhóm đúng · ${Math.round((g.okChars / g.chars) * 100)}% ký tự`
const items = computed(() =>
  Object.entries(R.value.tot.per).filter(([, [n, ok]]) => ok < n).map(([c, [n, ok]]) => ({ c, acc: ok / n })).sort((a, b) => a.acc - b.acc).slice(0, 6))
const rows = computed(() => [
  ['Độ chính xác', (R.value.tot.acc * 100).toFixed(1) + '%'], ['Tốc độ', props.e.cpm + ' CPM'],
  ['Đúng', String(R.value.tot.correct)], ['Sai', String(R.value.tot.wrong)], ['Bỏ sót', String(R.value.tot.missed)],
])
const read = (k: 'letters' | 'digits') => speaker.speak(props.e.ans![k].join(' '), readCpm.value, props.e.aud.vol / 100)
const user = computed(() => props.e.user.name || 'Tự kiểm tra')
</script>

<template>
  <div class="flex flex-col gap-5">
    <Card class="border-t-[3px] border-t-primary">
      <CardHeader><CardTitle class="text-[15px] tracking-[0.14em]">KẾT QUẢ</CardTitle><CardDescription>{{ e.M.sheet }} · {{ user }}</CardDescription></CardHeader>
      <CardContent class="flex flex-col gap-4">
        <dl class="m-0 flex flex-col" data-testid="report">
          <div v-for="r in rows" :key="r[0]" class="flex justify-between gap-4 border-b border-dashed py-2.5">
            <dt class="text-sm text-muted-foreground">{{ r[0] }}</dt><dd class="m-0 text-right font-mono text-[15px] font-bold">{{ r[1] }}</dd>
          </div>
        </dl>
        <div v-if="items.length">
          <h4 class="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Ký tự yếu</h4>
          <MorseCharBars :items="items" />
        </div>
        <p v-else class="text-sm">Không sai ký tự nào. Rất tốt!</p>
        <div class="flex flex-wrap gap-2">
          <Button variant="outline" @click="show = !show"><Eye />{{ show ? 'ẨN LỖI' : 'XEM LỖI' }}</Button>
          <Button @click="e.start()"><RotateCcw />LUYỆN LẠI</Button>
          <Button v-if="items.length" variant="secondary" @click="navigateTo('/train/adaptive')"><Target />Luyện ký tự yếu</Button>
        </div>
      </CardContent>
    </Card>

    <div class="grid grid-cols-3 gap-4 max-sm:grid-cols-1">
      <Card><CardContent class="flex flex-col gap-1 pt-5"><span class="text-sm text-muted-foreground">Điểm thu chữ</span><b class="font-mono text-4xl leading-none" data-testid="score-letters">{{ R.gL.score.toFixed(1) }}</b><small class="text-xs text-muted-foreground">{{ stat(R.gL) }}</small></CardContent></Card>
      <Card><CardContent class="flex flex-col gap-1 pt-5"><span class="text-sm text-muted-foreground">Điểm thu số</span><b class="font-mono text-4xl leading-none" data-testid="score-digits">{{ R.gD.score.toFixed(1) }}</b><small class="text-xs text-muted-foreground">{{ stat(R.gD) }}</small></CardContent></Card>
      <Card class="border-primary bg-primary text-primary-foreground"><CardContent class="flex flex-col gap-1 pt-5"><span class="text-sm opacity-80">Điểm trung bình</span><b class="font-mono text-4xl leading-none" data-testid="score-avg">{{ R.avg.toFixed(2) }}</b><small class="text-xs opacity-80">Nhập bài {{ fmtTime(R.used) }}</small></CardContent></Card>
    </div>
    <p class="text-sm text-muted-foreground">Điểm mỗi phần = số nhóm đúng hoàn toàn ÷ tổng số nhóm × 10. Kết quả đã lưu vào mục Tiến bộ.</p>

    <Card v-if="show">
      <CardHeader>
        <CardTitle>Chi tiết lỗi</CardTitle>
        <CardDescription>{{ e.M.official ? 'Hiển thị ký tự bạn đã nhập; ký tự đỏ là sai. Bài thi không hiện đáp án.' : 'Ký tự đỏ là ký tự bạn nhập sai; đáp án hiện dưới nhóm sai.' }}</CardDescription>
      </CardHeader>
      <CardContent class="flex flex-col gap-5">
        <div><h4 class="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Bản điện chữ</h4><MorseGradeView :grade="R.gL" :show-answer="!e.M.official" /></div>
        <div><h4 class="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Bản điện số</h4><MorseGradeView :grade="R.gD" :show-answer="!e.M.official" /></div>
      </CardContent>
    </Card>

    <Card v-if="!e.M.official">
      <CardHeader><CardTitle>Nghe đọc đáp án</CardTitle><CardDescription>Đọc nhanh để soát lại, hoặc đọc chậm để đối chiếu từng ký tự.</CardDescription></CardHeader>
      <CardContent class="flex flex-col gap-4">
        <Field label="Tốc độ đọc" :right="readCpm + ' ký tự/phút'"><Slider v-model="readCpm" :min="20" :max="130" aria-label="Tốc độ đọc" /></Field>
        <div class="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" @click="readCpm = 120">Đọc nhanh</Button>
          <Button variant="outline" size="sm" @click="readCpm = 50">Đọc để kiểm tra</Button>
        </div>
        <div class="flex flex-wrap gap-2">
          <template v-if="!speaker.speaking.value">
            <Button variant="secondary" @click="read('letters')"><Volume2 />Đọc đáp án chữ</Button>
            <Button variant="secondary" @click="read('digits')"><Volume2 />Đọc đáp án số</Button>
          </template>
          <Button v-else variant="destructive" @click="speaker.stop()"><Square />Dừng đọc</Button>
        </div>
      </CardContent>
    </Card>
    <div class="flex gap-2"><Button variant="outline" @click="e.reset()">Kết thúc</Button></div>
  </div>
</template>
