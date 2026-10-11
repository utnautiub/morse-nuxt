<script setup lang="ts">
import { ChevronDown, Trash2 } from 'lucide-vue-next'
import type { Session } from '~/types'
import { modeLabel } from '~/utils/stats'
import { profileLabel } from '~/utils/audio'

/** Lịch sử từng lần luyện: ngày giờ, tốc độ, số nhóm, đúng %, lỗi theo ký tự; xóa từng lần. */
const props = defineProps<{ sessions: Session[] }>()
const sessionsStore = useSessionsStore()

const filter = ref('all')
const open = ref<string | null>(null)
const limit = ref(15)
const del = ref<Session | null>(null)
const delOpen = computed({ get: () => !!del.value, set: (v: boolean) => { if (!v) del.value = null } })

const list = computed(() => props.sessions.filter(s => filter.value === 'all' || (filter.value === 'exam' ? s.mode.startsWith('exam') : !s.mode.startsWith('exam'))))
const bad = (s: Session) => Object.entries(s.per || {}).filter(([, [n, ok]]) => ok < n).sort((a, b) => a[1][1] / a[1][0] - b[1][1] / b[1][0]).slice(0, 6).map(([c, [n, ok]]) => ({ c, acc: ok / n }))
const confText = (s: Session) => Object.entries(s.conf || {}).flatMap(([c, o]) => Object.entries(o).map(([g, k]) => `${c}→${g} (${k})`)).slice(0, 8).join(', ')
const detail = (s: Session) => [s.cpm ? s.cpm + ' ký tự/phút' : '', s.groups ? s.groups + (s.mode === 'quiz' ? ' ký tự' : ' nhóm') : '', s.sec ? Math.max(1, Math.round(s.sec / 60)) + ' phút' : ''].filter(Boolean).join(' · ')
const variant = (acc: number) => (acc >= 0.9 ? 'success' : acc >= 0.7 ? 'outline' : 'destructive')
const dateOf = (s: Session) => new Date(s.ts).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
const timeOf = (s: Session) => new Date(s.ts).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
function confirmDelete() { if (del.value?.id) sessionsStore.remove(del.value.id); del.value = null; open.value = null }
</script>

<template>
  <Card>
    <CardHeader class="flex-row flex-wrap items-start justify-between gap-4 max-sm:flex-col">
      <div><CardTitle>Lịch sử luyện tập</CardTitle><CardDescription>{{ sessions.length }} lần đã lưu</CardDescription></div>
      <Segmented :model-value="filter" :options="[{ value: 'all', label: 'Tất cả' }, { value: 'practice', label: 'Luyện' }, { value: 'exam', label: 'Thi' }]" @update:model-value="filter = $event; limit = 15" />
    </CardHeader>
    <CardContent>
      <p v-if="!list.length" class="px-2 py-6 text-center text-muted-foreground">Chưa có lần luyện nào. Hãy thu một bản điện và bấm “Kiểm tra”.</p>
      <ul v-else class="m-0 flex list-none flex-col p-0" data-testid="history">
        <li v-for="s in list.slice(0, limit)" :key="s.id" class="border-b last:border-b-0">
          <button type="button" class="grid w-full grid-cols-[3.6rem_1fr_auto_1.2rem] items-center gap-3 py-2.5 text-left max-sm:grid-cols-[3rem_1fr_auto_1rem] max-sm:gap-2" :aria-expanded="open === s.id" @click="open = open === s.id ? null : (s.id ?? null)">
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
            <Button variant="ghost" size="sm" class="self-start" @click="del = s"><Trash2 />Xóa lần này</Button>
          </div>
        </li>
      </ul>
      <Button v-if="list.length > limit" variant="outline" class="mt-4" @click="limit += 15">Xem thêm</Button>
    </CardContent>
    <Dialog v-model:open="delOpen" title="Xóa lần luyện này?" description="Thao tác này cũng xóa dữ liệu ký tự của lần luyện đó.">
      <template #footer>
        <Button variant="outline" @click="del = null">Giữ lại</Button>
        <Button variant="destructive" @click="confirmDelete">Xóa</Button>
      </template>
    </Dialog>
  </Card>
</template>
