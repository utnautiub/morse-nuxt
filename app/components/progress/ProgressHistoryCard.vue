<script setup lang="ts">
import { ChevronDown, ChevronLeft, ChevronRight, Trash2 } from '@lucide/vue'
import type { Session } from '~/types'
import { modeLabel } from '~/utils/stats'
import { profileLabel } from '~/utils/audio'

/** Lịch sử luyện/thi có phân trang và lựa chọn số bản ghi mỗi trang. */
const props = defineProps<{ sessions: Session[] }>()
const sessionsStore = useSessionsStore()
const systemDialog = useSystemDialog()

const filter = ref('all')
const open = ref<string | null>(null)
const page = ref(1)
const pageSize = ref('5')
const pageSizeOptions = [5, 10, 15, 25, 50].map(value => ({ value: String(value), label: `${value} bản ghi` }))

const list = computed(() => props.sessions.filter(s => filter.value === 'all' || (filter.value === 'exam' ? s.mode.startsWith('exam') : !s.mode.startsWith('exam'))))
const perPage = computed(() => Math.max(1, Number(pageSize.value) || 5))
const pageCount = computed(() => Math.max(1, Math.ceil(list.value.length / perPage.value)))
const pageRows = computed(() => list.value.slice((page.value - 1) * perPage.value, page.value * perPage.value))
const pageStart = computed(() => list.value.length ? (page.value - 1) * perPage.value + 1 : 0)
const pageEnd = computed(() => Math.min(page.value * perPage.value, list.value.length))
const pageNumbers = computed(() => {
  const start = Math.max(1, Math.min(pageCount.value - 4, page.value - 2))
  return Array.from({ length: Math.min(5, pageCount.value) }, (_, i) => start + i)
})

watch([filter, pageSize], () => { page.value = 1; open.value = null })
watch(pageCount, count => { if (page.value > count) page.value = count })

const bad = (s: Session) => Object.entries(s.per || {}).filter(([, [n, ok]]) => ok < n).sort((a, b) => a[1][1] / a[1][0] - b[1][1] / b[1][0]).slice(0, 6).map(([c, [n, ok]]) => ({ c, acc: ok / n }))
const confText = (s: Session) => Object.entries(s.conf || {}).flatMap(([c, o]) => Object.entries(o).map(([g, k]) => `${c}→${g} (${k})`)).slice(0, 8).join(', ')
const detail = (s: Session) => [s.cpm ? s.cpm + ' chữ/phút' : '', s.groups ? s.groups + (s.mode.startsWith('exam') || s.mode === 'quiz' ? ' ký tự' : ' nhóm') : '', s.sec ? Math.max(1, Math.round(s.sec / 60)) + ' phút' : ''].filter(Boolean).join(' · ')
const variant = (acc: number) => (acc >= 0.9 ? 'success' : acc >= 0.7 ? 'outline' : 'destructive')
const dateOf = (s: Session) => new Date(s.ts).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
const timeOf = (s: Session) => new Date(s.ts).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
const filterOptions = [{ value: 'all', label: 'Tất cả' }, { value: 'practice', label: 'Luyện' }, { value: 'exam', label: 'Thi' }]
const emptyMessage = computed(() => filter.value === 'exam' ? 'Chưa có bài thi nào. Hoàn thành bài thi cơ bản hoặc nâng cao để xem thống kê ở đây.' : filter.value === 'practice' ? 'Chưa có lượt luyện tập nào trong lịch sử.' : 'Chưa có lượt luyện nào. Hãy bắt đầu một bài luyện hoặc bài thi để lưu kết quả.')

function changeFilter(value: string) { filter.value = value }
function changePageSize(value: string) { pageSize.value = value }
async function confirmDelete(session: Session) {
  const approved = await systemDialog.confirm({
    title: 'Xóa lần luyện này?',
    description: 'Thao tác này cũng xóa dữ liệu ký tự của lần luyện đó khỏi lịch sử trên thiết bị.',
    confirmText: 'Xóa lần luyện',
    cancelText: 'Giữ lại',
    destructive: true,
  })
  if (!approved || !session.id) return
  sessionsStore.remove(session.id)
  open.value = null
}
</script>

<template>
  <Card>
    <CardHeader class="flex-row flex-wrap items-start justify-between gap-4 max-sm:flex-col">
      <div><CardTitle>Lịch sử luyện tập</CardTitle><CardDescription>{{ list.length }} lần trong mục đang chọn · {{ sessions.length }} lần đã lưu</CardDescription></div>
      <Segmented :model-value="filter" :options="filterOptions" @update:model-value="changeFilter" />
    </CardHeader>
    <CardContent>
      <p v-if="!list.length" class="px-2 py-8 text-center text-sm text-muted-foreground">{{ emptyMessage }}</p>
      <ul v-else class="m-0 flex list-none flex-col p-0" data-testid="history">
        <li v-for="s in pageRows" :key="s.id" class="border-b last:border-b-0">
          <button type="button" class="grid w-full grid-cols-[3.6rem_1fr_auto_1.2rem] items-center gap-3 py-3 text-left max-sm:grid-cols-[3rem_1fr_auto_1rem] max-sm:gap-2" :aria-expanded="open === s.id" @click="open = open === s.id ? null : (s.id ?? null)">
            <span class="flex flex-col"><b>{{ dateOf(s) }}</b><small class="text-xs text-muted-foreground">{{ timeOf(s) }}</small></span>
            <span class="flex min-w-0 flex-col"><b class="text-sm">{{ modeLabel(s.mode) }}</b><small class="text-xs text-muted-foreground">{{ detail(s) }}</small></span>
            <Badge :variant="variant(s.acc)">{{ Math.round(s.acc * 100) }}%</Badge>
            <ChevronDown class="size-4 text-muted-foreground transition-transform" :class="{ 'rotate-180': open === s.id }" />
          </button>
          <div v-if="open === s.id" class="flex flex-col gap-3 pb-4">
            <div class="flex flex-wrap gap-2">
              <Badge variant="success">Đúng {{ s.correct || 0 }}</Badge>
              <Badge variant="destructive">Sai {{ s.wrong || 0 }}</Badge>
              <Badge variant="outline">Bỏ sót {{ s.missed || 0 }}</Badge>
              <Badge v-if="s.profile && s.profile !== 'clean'" variant="secondary">{{ profileLabel(s.profile) }}</Badge>
              <Badge v-if="s.name" variant="secondary">{{ s.name }}</Badge>
            </div>
            <div v-if="bad(s).length">
              <h4 class="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Lỗi theo ký tự</h4>
              <MorseCharBars :items="bad(s)" />
            </div>
            <p v-if="confText(s)" class="text-sm text-muted-foreground">Nhầm: {{ confText(s) }}</p>
            <Button variant="ghost" size="sm" class="self-start" @click.stop="confirmDelete(s)"><Trash2 />Xóa lần này</Button>
          </div>
        </li>
      </ul>

      <div v-if="list.length" class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p class="text-xs text-muted-foreground">Đang xem {{ pageStart }}–{{ pageEnd }} / {{ list.length }}</p>
        <div class="flex flex-wrap items-center gap-2">
          <label class="flex items-center gap-2 text-xs text-muted-foreground"><span>Mỗi trang</span><Select :model-value="pageSize" :options="pageSizeOptions" class="min-w-[132px]" aria-label="Số bản ghi trên mỗi trang" @update:model-value="changePageSize" /></label>
          <div class="flex items-center gap-1">
            <Button variant="outline" size="icon" aria-label="Trang trước" :disabled="page <= 1" @click="page--"><ChevronLeft class="size-4" /></Button>
            <button v-for="number in pageNumbers" :key="number" type="button" class="history-page-number" :class="{ 'is-current': number === page }" :aria-current="number === page ? 'page' : undefined" @click="page = number">{{ number }}</button>
            <Button variant="outline" size="icon" aria-label="Trang sau" :disabled="page >= pageCount" @click="page++"><ChevronRight class="size-4" /></Button>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
