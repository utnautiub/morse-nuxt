<script setup lang="ts">
import type { Unit } from '~/types/account'
import { hasTarget } from '~/utils/target'

/** Đặt chỉ tiêu luyện tập cho một trung đội: phút mỗi ngày + độ chính xác tối thiểu + lời nhắn. */
const props = defineProps<{ unit: Unit | null }>()
const open = defineModel<boolean>('open', { default: false })
const auth = useAuth()
const { push } = useToast()

const MIN_PRESETS = [15, 20, 30, 45, 60]
const ACC_OPTIONS = [{ value: '', label: 'Không yêu cầu' }, { value: '0.8', label: '≥ 80%' }, { value: '0.85', label: '≥ 85%' }, { value: '0.9', label: '≥ 90%' }, { value: '0.95', label: '≥ 95%' }]
const min = ref(20)
const acc = ref('0.9')
const note = ref('')
const busy = ref(false)
watch(open, (v) => {
  if (!v) return
  const t = props.unit?.target
  min.value = hasTarget(t) ? t.min : 20
  acc.value = hasTarget(t) ? (t.acc ? String(t.acc) : '') : '0.9'
  note.value = t?.note ?? ''
})

async function save(clear = false) {
  if (!props.unit) return
  busy.value = true
  try {
    await authFetch('/api/manage/units', { action: 'target', id: props.unit.id, target: clear ? null : { min: min.value, acc: acc.value ? Number(acc.value) : null, note: note.value } })
    await auth.reloadProfile()
    push(clear ? 'Đã bỏ chỉ tiêu.' : `Đã đặt chỉ tiêu cho ${props.unit.name}. Học viên thấy ngay trên trang của mình.`, 'ok')
    open.value = false
  } catch (e) { push((e as Error).message, 'error') } finally { busy.value = false }
}
</script>

<template>
  <Dialog v-model:open="open" :title="`Chỉ tiêu luyện tập · ${unit?.name ?? ''}`" description="Mỗi học viên cần đạt mỗi ngày. Bảng theo dõi đánh dấu ai đạt / chưa đạt; học viên thấy tiến độ của mình so với chỉ tiêu.">
    <form class="flex flex-col gap-4" @submit.prevent="save()">
      <Field label="Thời gian luyện mỗi ngày" :right="`${min} phút`">
        <div class="flex flex-wrap items-center gap-2">
          <button v-for="p in MIN_PRESETS" :key="p" type="button" class="h-9 rounded-md border px-3 font-mono text-sm transition-colors" :class="min === p ? 'border-primary bg-primary/10 font-semibold text-primary' : 'hover:bg-muted'" @click="min = p">{{ p }}</button>
          <Input v-model.number="min" type="number" min="5" max="240" step="5" class="w-24" aria-label="Số phút tùy chọn" />
        </div>
      </Field>
      <Field label="Độ chính xác tối thiểu" hint="Tính trên các buổi luyện trong ngày. Chọn &quot;Không yêu cầu&quot; nếu chỉ cần đủ thời gian.">
        <Segmented v-model="acc" :options="ACC_OPTIONS" />
      </Field>
      <Field label="Lời nhắn cho học viên (tùy chọn)"><Input v-model="note" maxlength="200" placeholder="VD: Tập trung nhóm chữ số trước kỳ kiểm tra thứ Sáu" /></Field>
      <div class="flex flex-wrap justify-between gap-2">
        <Button v-if="hasTarget(unit?.target)" type="button" variant="ghost" class="text-destructive hover:bg-destructive/10" :disabled="busy" @click="save(true)">Bỏ chỉ tiêu</Button>
        <span v-else />
        <div class="flex gap-2"><Button type="button" variant="outline" @click="open = false">Hủy</Button><Button type="submit" :disabled="busy || !(min > 0)">Lưu chỉ tiêu</Button></div>
      </div>
    </form>
  </Dialog>
</template>
