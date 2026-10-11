<script setup lang="ts">
import { KINDS, kindOf } from '~/utils/messages'
import type { TrainingState } from '~/composables/useTraining'

/** Tham số bản điện: loại, số lượng, tốc độ (tuỳ phương pháp), khung đầu điện, tự phát tiếp. */
const props = defineProps<{ t: TrainingState }>()
const settings = useSettingsStore()

const kindOptions = KINDS.map(k => ({ value: k.id, label: k.label }))
const fixedKind = computed(() => props.t.variant === 'koch' || props.t.variant === 'adaptive')
const minCount = computed(() => (props.t.kindId === 'military' ? 5 : fixedKind.value ? 2 : 1))
const stepCount = computed(() => (props.t.kindId === 'military' ? 5 : 1))

const changeKind = (v: string) => props.t.makeMsg({ kind: v, count: kindOf(v).def })
const changeCount = (v: number) => { if (props.t.editing) props.t.setP({ count: v }); else props.t.makeMsg({ count: v }) }
const SPEED_PRESETS = [
  { label: 'Tốc độ thấp', gpm: 10, from: 5, to: 15 },
  { label: 'Chuẩn 75 ký tự/phút', gpm: 15, from: 10, to: 25 },
  { label: 'Tốc độ cao', gpm: 35, from: 25, to: 50 },
]
const applyPreset = (p: (typeof SPEED_PRESETS)[number]) => { settings.set({ gpm: p.gpm }); props.t.setP({ rampFrom: p.from, rampTo: p.to }) }
const SPACES = [8, 4, 2, 1]
</script>

<template>
  <Card>
    <CardHeader><CardTitle>Tham số bản điện</CardTitle></CardHeader>
    <CardContent class="flex flex-col gap-4">
      <Field v-if="!fixedKind" label="Loại bản điện">
        <Select :model-value="t.P.kind" :options="kindOptions" aria-label="Loại bản điện" @update:model-value="changeKind($event)" />
      </Field>
      <Field :label="'Số ' + t.K.unit" :right="t.P.count" :hint="(t.isGroup ? 'Mỗi nhóm gồm 5 ký tự. ' : '') + 'Đổi số lượng sẽ tạo bản điện mới.'">
        <Slider :model-value="Math.min(t.P.count, t.K.max)" :min="minCount" :max="t.K.max" :step="stepCount" :aria-label="'Số ' + t.K.unit" @update:model-value="changeCount($event)" />
      </Field>

      <template v-if="t.variant === 'speed'">
        <SettingsSpeedField />
        <div class="flex flex-wrap gap-2">
          <Button v-for="p in SPEED_PRESETS" :key="p.label" variant="outline" size="sm" @click="applyPreset(p)">{{ p.label }}</Button>
        </div>
        <SwitchRow label="Tăng tốc độ dần trong bản điện" hint="Bắt đầu ở tốc độ ban đầu, kết thúc ở tốc độ cuối." :model-value="t.P.ramp" @update:model-value="t.setP({ ramp: $event })" />
        <template v-if="t.P.ramp">
          <Field label="Tốc độ ban đầu" :right="t.P.rampFrom + ' nhóm/phút'">
            <Slider :model-value="t.P.rampFrom" :min="5" :max="50" aria-label="Tốc độ ban đầu" @update:model-value="t.setP({ rampFrom: $event, rampTo: Math.max($event, t.P.rampTo) })" />
          </Field>
          <Field label="Tốc độ cuối" :right="t.P.rampTo + ' nhóm/phút'">
            <Slider :model-value="t.P.rampTo" :min="5" :max="50" aria-label="Tốc độ cuối" @update:model-value="t.setP({ rampTo: Math.max($event, t.P.rampFrom) })" />
          </Field>
        </template>
      </template>
      <SettingsSpeedField v-else label="Tốc độ phát ký tự" hint="Chuẩn của trường: 75 ký tự/phút (15 nhóm/phút)." />

      <template v-if="t.variant === 'farnsworth'">
        <Field
          label="Hệ số giãn cách Farnsworth"
          :right="'× ' + settings.s.charSpace"
          :hint="`Nghỉ giữa ký tự ${settings.s.charSpace * 3} đơn vị, giữa nhóm ${Math.max(settings.s.wordSpace * 7, 1)} đơn vị (chuẩn là 3 và 7). Giảm dần về ×1.`"
        >
          <Slider :model-value="settings.s.charSpace" :min="1" :max="30" aria-label="Hệ số giãn cách" @update:model-value="settings.set({ charSpace: $event, wordSpace: $event })" />
        </Field>
        <div class="flex flex-wrap gap-2">
          <Button v-for="x in SPACES" :key="x" size="sm" :variant="settings.s.charSpace === x ? 'secondary' : 'outline'" @click="settings.set({ charSpace: x, wordSpace: x })">×{{ x }}</Button>
        </div>
      </template>
      <p v-else-if="settings.s.charSpace > 1 || settings.s.wordSpace > 1" class="rounded-md bg-accent/16 px-3 py-2 text-sm">
        Đang giãn cách ×{{ settings.s.charSpace }} / ×{{ settings.s.wordSpace }}.
        <button type="button" class="text-primary underline" @click="settings.set({ charSpace: 1, wordSpace: 1 })">Về chuẩn ×1</button>
      </p>

      <SwitchRow
        v-if="t.digitsOnly"
        label="Phát số tắt"
        hint="Chữ số được rút gọn (1 = ·–, 5 = ·, 0 = –). Dùng chung toàn ứng dụng."
        :model-value="settings.s.abbrev"
        @update:model-value="settings.set({ abbrev: $event })"
      />
      <SwitchRow label="Phát đầu bản điện" hint="Khung theo quy ước: mở đầu “=”, kết thúc “+” (= MSG … NR … = nội dung +)." :model-value="t.useHeader" @update:model-value="t.setP({ header: $event })" />
      <SwitchRow label="Tự động phát bản điện mới" hint="Phát xong sẽ tạo và phát tiếp bản điện khác." :model-value="t.P.autoNext" @update:model-value="t.setP({ autoNext: $event })" />
    </CardContent>
  </Card>
</template>
