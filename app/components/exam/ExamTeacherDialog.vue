<script setup lang="ts">
import { Check, Download, FileUp, Trash2 } from 'lucide-vue-next'
import { DIGITS, LETTERS, parseGroups, randomGroups } from '~/utils/morse'
import { saveFile } from '~/utils/files'
import type { ExamState } from '~/composables/useExam'

/** Giáo viên soạn/nạp bản điện cố định để cả lớp thi cùng một đề. */
const props = defineProps<{ e: ExamState }>()
const open = defineModel<boolean>('open', { default: false })
const { push } = useToast()

const L = ref('')
const D = ref('')
const rowsOf = (g: string[]) => { let s = ''; for (let i = 0; i < g.length; i += 5) s += g.slice(i, i + 5).join(' ') + '\n'; return s.trim() }

watch(open, (v) => {
  if (!v) return
  const b = props.e.bank || { letters: randomGroups(20, LETTERS), digits: randomGroups(20, DIGITS) }
  L.value = rowsOf(b.letters); D.value = rowsOf(b.digits)
})

function apply() {
  const l = parseGroups(L.value), d = parseGroups(D.value)
  if (!l.length || l.length !== d.length) { push('Bản điện chữ và bản điện số phải có cùng số nhóm (ít nhất 1 nhóm).'); return }
  if (l.some(g => !/^[A-Z]+$/.test(g)) || d.some(g => !/^[0-9]+$/.test(g))) { push('Bản điện chữ chỉ gồm A–Z, bản điện số chỉ gồm 0–9.'); return }
  props.e.bank = { letters: l, digits: d }
  push('Đã cập nhật đáp án cho các bài thi.', 'ok'); open.value = false
}
async function fromFile(ev: Event) {
  const el = ev.target as HTMLInputElement
  const f = el.files?.[0]
  if (!f) return
  const g = parseGroups(await f.text())
  el.value = ''
  if (g.length < 2 || g.length % 2) { push('Tệp cần có số nhóm chẵn: nửa đầu là nhóm chữ, nửa sau là nhóm số.'); return }
  const h = g.length / 2
  L.value = rowsOf(g.slice(0, h)); D.value = rowsOf(g.slice(h))
  push(`Đã đọc ${g.length} nhóm từ tệp. Nhấn “Cập nhật đáp án” để áp dụng.`, 'ok')
}
const random = () => { L.value = rowsOf(randomGroups(20, LETTERS)); D.value = rowsOf(randomGroups(20, DIGITS)) }
const clear = () => { props.e.bank = null; push('Đã trở về bản điện ngẫu nhiên.', 'ok'); open.value = false }
const download = () => saveFile('bang_dap_an.txt', new Blob([`BẢN ĐIỆN CHỮ\n${L.value}\n\nBẢN ĐIỆN SỐ\n${D.value}\n`], { type: 'text/plain' }))
</script>

<template>
  <Dialog v-model:open="open" title="Bản điện của giáo viên" description="Soạn hoặc nạp bản điện cố định để cả lớp thi cùng một đề. Mặc định mỗi lần thi dùng bản điện ngẫu nhiên.">
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" @click="random">Tạo bảng đáp án ngẫu nhiên</Button>
        <label class="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md bg-secondary px-3 text-xs font-medium text-secondary-foreground hover:bg-secondary/70">
          <FileUp class="size-4" />Đọc từ tập tin<input type="file" accept=".txt,text/plain" hidden @change="fromFile" />
        </label>
        <Button variant="secondary" size="sm" @click="download"><Download />Lưu bảng đáp án</Button>
      </div>
      <Field label="Đáp án bản điện chữ" hint="Các nhóm cách nhau dấu cách hoặc xuống dòng."><Textarea v-model="L" rows="6" class="font-mono" /></Field>
      <Field label="Đáp án bản điện số"><Textarea v-model="D" rows="6" class="font-mono" /></Field>
      <Badge v-if="e.bank" variant="success">Đang dùng bản điện đã nạp ({{ e.bank.letters.length }} nhóm mỗi phần)</Badge>
    </div>
    <template #footer>
      <Button variant="outline" @click="clear"><Trash2 />Dùng ngẫu nhiên</Button>
      <Button @click="apply"><Check />Cập nhật đáp án</Button>
    </template>
  </Dialog>
</template>
