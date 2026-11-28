<script setup lang="ts">
import type { Profile } from '~/types/account'

/** Hộp thoại giao bài kiểm tra cho các học viên đã chọn trong một trung đội. */
const props = defineProps<{ unitId: string; students: Profile[]; selected: string[]; online?: string[] }>()
const emit = defineEmits<{ created: [examId: string] }>()
const open = defineModel<boolean>('open', { default: false })
const { push } = useToast()

const mode = ref<'basic' | 'advanced'>('basic')
const speed = ref(15)
const title = ref('')
const picked = ref<string[]>([])
const busy = ref(false)
const range = computed(() => mode.value === 'basic' ? { min: 15, max: 45 } : { min: 45, max: 250 })
watch(mode, (m) => { speed.value = m === 'basic' ? 15 : 65 })
watch(open, (v) => { if (v) { picked.value = props.selected.length ? [...props.selected] : props.students.map(s => s.id); title.value = '' } })

const pickAll = () => { picked.value = props.students.map(s => s.id) }
const pickOnline = () => { picked.value = props.students.filter(s => props.online?.includes(s.id)).map(s => s.id) }
const toggle = (id: string) => { picked.value = picked.value.includes(id) ? picked.value.filter(x => x !== id) : [...picked.value, id] }

async function send() {
  if (!picked.value.length) return push('Chọn ít nhất một học viên.', 'warn')
  busy.value = true
  try {
    const out = await authFetch<{ exam: { id: string }; assigned: number }>('/api/manage/exams', {
      unit_id: props.unitId, mode: mode.value, speed: speed.value, title: title.value, user_ids: picked.value,
    })
    push(`Đã giao bài cho ${out.assigned} học viên.`, 'ok')
    open.value = false
    emit('created', out.exam.id)
  } catch (e) { push((e as Error).message, 'error') } finally { busy.value = false }
}
</script>

<template>
  <Dialog v-model:open="open" title="Giao bài kiểm tra" description="Học viên đang mở ứng dụng sẽ nhận thông báo ngay; người chưa mở sẽ thấy khi vào ứng dụng.">
    <div class="flex flex-col gap-4">
      <Segmented v-model="mode" :options="[{ value: 'basic', label: 'Thi cơ bản' }, { value: 'advanced', label: 'Thi nâng cao' }]" />
      <Field :label="`Tốc độ (${range.min}–${range.max} chữ/phút)`">
        <Input v-model.number="speed" type="number" :min="range.min" :max="range.max" />
      </Field>
      <Field label="Tên bài (không bắt buộc)" hint="Mỗi bài gồm 30 chữ cái và 30 chữ số; cả trung đội làm cùng một đề.">
        <Input v-model="title" maxlength="120" :placeholder="`Kiểm tra ${mode === 'basic' ? 'cơ bản' : 'nâng cao'} ${speed} chữ/phút`" />
      </Field>
      <div>
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
          <b>Người nhận: {{ picked.length }}/{{ students.length }}</b>
          <span class="flex gap-1"><Button size="sm" variant="ghost" @click="pickAll">Tất cả</Button><Button size="sm" variant="ghost" @click="pickOnline">Đang online</Button><Button size="sm" variant="ghost" @click="picked = []">Bỏ chọn</Button></span>
        </div>
        <div class="grid max-h-56 gap-1 overflow-y-auto rounded-lg border p-2 sm:grid-cols-2">
          <div v-for="s in students" :key="s.id" role="button" tabindex="-1" class="flex cursor-pointer select-none items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted" :class="picked.includes(s.id) ? 'bg-primary/5' : ''" @click="toggle(s.id)">
            <Checkbox :checked="picked.includes(s.id)" :label="s.full_name || s.username" @update:checked="toggle(s.id)" />
            <span class="truncate">{{ s.full_name || s.username }}</span>
            <span v-if="online?.includes(s.id)" class="ml-auto size-2 shrink-0 rounded-full bg-emerald-500" title="Đang online" />
          </div>
        </div>
      </div>
      <div class="flex justify-end gap-2">
        <Button variant="outline" @click="open = false">Hủy</Button>
        <Button :disabled="busy || !picked.length" @click="send">{{ busy ? 'Đang giao…' : `Giao cho ${picked.length} người` }}</Button>
      </div>
    </div>
  </Dialog>
</template>
