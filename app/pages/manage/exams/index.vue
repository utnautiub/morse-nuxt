<script setup lang="ts">
import { Plus } from '@lucide/vue'
import type { Exam, Profile } from '~/types/account'

useHead({ title: 'Bài kiểm tra' })
const m = useManage()
const auth = useAuth()

interface ExamRow extends Exam { assignments: { status: string; score: number | null }[] }
const platoonKey = computed(() => m.platoons.value.map(u => u.id).join(','))
const { data: examData, pending } = useCached(
  () => platoonKey.value ? `exams:${platoonKey.value}` : '',
  async () => {
    const sb = useSupabase()
    if (!sb) return [] as ExamRow[]
    const { data, error } = await sb.from('exams').select('*, assignments:exam_assignments(status, score)').in('unit_id', m.platoons.value.map(u => u.id)).order('created_at', { ascending: false }).limit(100)
    if (error) throw new Error(error.message)
    return (data || []) as ExamRow[]
  },
)
const exams = computed<ExamRow[]>(() => examData.value ?? [])

const stat = (e: ExamRow) => {
  const done = e.assignments.filter(a => a.status === 'submitted')
  const avg = done.length ? done.reduce((t, a) => t + Number(a.score || 0), 0) / done.length : null
  return { total: e.assignments.length, done: done.length, avg }
}

// Tạo bài mới
const createOpen = ref(false)
// Phân trang bảng (dùng chung TablePager)
const { rows: pageRows, page, size: pageSize, total: pageTotal, pageCount } = usePaged(exams, { key: 'exams' })
const unitId = ref('')
const students = ref<Profile[]>([])
const online = ref<string[]>([])
watch(() => m.platoons.value, (ps) => { if (!ps.some(u => u.id === unitId.value)) unitId.value = ps[0]?.id ?? '' }, { immediate: true })
async function openCreate() {
  students.value = (await m.members([unitId.value])).filter(s => !s.disabled)
  const pres = await m.presence(students.value.map(s => s.id))
  online.value = Object.values(pres).filter(p => liveState(p) !== 'offline').map(p => p.user_id)
  createOpen.value = true
}
const fmt = (iso: string) => new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
</script>

<template>
  <ManageShell title="Bài kiểm tra">
    <template #actions>
      <template v-if="m.canAssign.value && m.platoons.value.length">
        <Select v-if="m.platoons.value.length > 1" v-model="unitId" :options="m.platoons.value.map(u => ({ value: u.id, label: m.platoonLabel(u.id) }))" class="w-56" />
        <Button size="sm" @click="openCreate"><Plus />Giao bài mới</Button>
      </template>
    </template>

    <Card class="table-card">
      <div class="table-scroll">
        <table class="data-table min-w-[760px]">
          <thead><tr><th>Bài kiểm tra</th><th>Trung đội</th><th>Giao lúc</th><th>Tiến độ nộp</th><th class="num">Điểm TB</th><th>Trạng thái</th></tr></thead>
          <tbody>
            <TableSkeleton v-if="pending" :cols="6" />
            <template v-else>
              <tr v-for="e in pageRows" :key="e.id" class="cursor-pointer" @click="navigateTo(`/manage/exams/${e.id}`)">
                <td><NuxtLink :to="`/manage/exams/${e.id}`" class="font-semibold text-foreground no-underline hover:text-primary">{{ e.title }}</NuxtLink><div class="mt-0.5 text-xs text-muted-foreground">{{ e.mode === 'basic' ? 'Cơ bản' : 'Nâng cao' }} · {{ e.speed }} chữ/phút</div></td>
                <td>{{ m.platoonLabel(e.unit_id) }}</td>
                <td class="whitespace-nowrap text-muted-foreground">{{ fmt(e.created_at) }}</td>
                <td>
                  <div class="flex items-center gap-2">
                    <div class="h-1.5 w-24 overflow-hidden rounded-full bg-muted"><div class="h-full rounded-full bg-primary" :style="{ width: `${stat(e).total ? (stat(e).done / stat(e).total) * 100 : 0}%` }" /></div>
                    <span class="font-mono text-xs">{{ stat(e).done }}/{{ stat(e).total }}</span>
                  </div>
                </td>
                <td class="num font-semibold">{{ stat(e).avg == null ? '—' : stat(e).avg!.toFixed(1) }}</td>
                <td><Badge :variant="e.status === 'open' ? 'success' : 'outline'">{{ e.status === 'open' ? 'Đang mở' : 'Đã đóng' }}</Badge></td>
              </tr>
              <tr v-if="!exams.length" class="empty"><td colspan="6">Chưa có bài kiểm tra nào.</td></tr>
            </template>
          </tbody>
        </table>
      </div>
      <TablePager v-model:page="page" v-model:size="pageSize" :total="pageTotal" :page-count="pageCount" unit="bài" />
    </Card>

    <ManageExamCreate v-if="unitId" v-model:open="createOpen" :unit-id="unitId" :students="students" :selected="[]" :online="online" @created="(id) => navigateTo(`/manage/exams/${id}`)" />
  </ManageShell>
</template>
