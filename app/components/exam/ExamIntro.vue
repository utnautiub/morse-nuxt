<script setup lang="ts">
import { Play } from 'lucide-vue-next'
import { EXAM_COUNTS, EXAM_STEPS } from '~/config/exam'
import { profileLabel } from '~/utils/audio'
import type { ExamState } from '~/composables/useExam'

/** Bảng thông tin trước khi thi và điều kiện (tốc độ, số nhóm, giờ, nhiễu, phát lại). */
const props = defineProps<{ e: ExamState }>()
const settings = useSettingsStore()
const noise = computed(() => (props.e.M.official ? (props.e.mode === 'advanced' ? 'Ngẫu nhiên (nhẹ → mạnh, fading, QRM, QRN…)' : 'Không') : profileLabel(settings.s.profile)))
const level = computed(() => Math.max(props.e.M.minGpm, settings.s.gpm))
</script>

<template>
  <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
    <div class="flex min-w-0 flex-col gap-5">
      <Card class="border-t-[3px] border-t-primary">
        <CardHeader><CardTitle class="text-[15px] tracking-[0.14em]">{{ e.M.sheet }}</CardTitle></CardHeader>
        <CardContent class="flex flex-col gap-4">
          <dl class="m-0 flex flex-col">
            <div v-for="row in [['Tốc độ', `${e.cpm} ký tự/phút`], ['Số nhóm', `${e.count} chữ + ${e.count} số`], ['Thời gian nhập', fmtTime(e.limit)], ['Nhiễu', noise], ['Phát lại', e.M.official ? 'Không (chỉ phần mẫu)' : 'Có']]" :key="row[0]" class="flex justify-between gap-4 border-b border-dashed py-2.5">
              <dt class="text-sm text-muted-foreground">{{ row[0] }}</dt>
              <dd class="m-0 text-right font-mono text-[15px] font-bold">{{ row[1] }}</dd>
            </div>
            <div v-if="e.M.official" class="flex justify-between gap-4 border-b border-dashed py-2.5">
              <dt class="text-sm text-muted-foreground">Thí sinh</dt><dd class="m-0 text-right font-mono text-[15px] font-bold">{{ e.user.name }}</dd>
            </div>
          </dl>
          <div class="flex flex-wrap items-center gap-2">
            <Button size="lg" data-testid="exam-start" @click="e.start()"><Play />BẮT ĐẦU</Button>
            <Badge :variant="e.bank ? 'success' : 'outline'">{{ e.bank ? `Bản điện giáo viên nạp (${e.bank.letters.length} nhóm)` : 'Bản điện ngẫu nhiên' }}</Badge>
          </div>
          <MorseHotkeyHint :items="[['Enter', 'bắt đầu'], ['Space', 'phát/dừng bước'], ['Ctrl+Enter', 'nộp bài']]" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Quy trình</CardTitle><CardDescription>Gồm 5 bước, làm lần lượt từ trên xuống.</CardDescription></CardHeader>
        <CardContent>
          <ol class="m-0 flex list-none flex-col gap-4 p-0">
            <li v-for="(s, i) in EXAM_STEPS" :key="s.key" class="flex gap-3.5">
              <span class="grid size-6 flex-none place-items-center rounded-full bg-secondary text-xs font-bold">{{ i + 1 }}</span>
              <div><b>{{ s.title.split(' · ')[1] }}</b><p class="text-sm text-muted-foreground">{{ s.text }}</p></div>
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
    <Card>
      <CardHeader><CardTitle>Điều kiện bài {{ e.M.official ? 'thi' : 'kiểm tra' }}</CardTitle></CardHeader>
      <CardContent class="flex flex-col gap-4">
        <SettingsSpeedField :min="e.M.minGpm" label="Tốc độ phát" :hint="e.mode === 'advanced' ? 'Mức nâng cao không cho phép phát chậm hơn 60 ký tự/phút (12 nhóm/phút).' : 'Tốc độ này cũng là tốc độ chung của các mục khác.'" />
        <div class="flex flex-wrap gap-2">
          <Button v-for="g in e.M.chips" :key="g" size="sm" :variant="level === g ? 'secondary' : 'outline'" @click="settings.set({ gpm: g })">{{ g * 5 }} ký tự/phút</Button>
        </div>
        <p v-if="e.raised" class="rounded-md bg-accent/16 px-3 py-2 text-sm">Tốc độ chung của bạn thấp hơn mức tối thiểu của bài này, nên bài thi dùng {{ e.cpm }} ký tự/phút.</p>
        <Field v-if="!e.bank" label="Số nhóm mỗi bản điện" :right="e.count">
          <Segmented :model-value="String(e.pick)" :options="EXAM_COUNTS.map(c => ({ value: String(c), label: String(c) }))" @update:model-value="e.pick = Number($event)" />
        </Field>
        <Field label="Tần số tone" :right="settings.s.tone + ' Hz'">
          <Slider :model-value="settings.s.tone" :min="300" :max="1200" :step="10" aria-label="Tần số tone" @update:model-value="settings.set({ tone: $event })" />
        </Field>
        <Field label="Âm lượng" :right="settings.s.vol + '%'">
          <Slider :model-value="settings.s.vol" aria-label="Âm lượng" @update:model-value="settings.set({ vol: $event })" />
        </Field>
        <p class="text-xs text-muted-foreground">Bài {{ e.M.official ? 'thi' : 'kiểm tra' }} luôn dùng giãn cách chuẩn.{{ e.M.official ? '' : ' Hoàn cảnh nhiễu lấy theo cài đặt chung.' }}</p>
      </CardContent>
    </Card>
  </div>
</template>
