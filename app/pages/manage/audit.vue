<script setup lang="ts">
import { ChevronRight, Search } from '@lucide/vue'
import { ROLE_LABEL, type AppRole } from '~/types/account'

useHead({ title: 'Nhật ký thao tác' })
const { push } = useToast()
interface Entry { id: number; action: string; target: string | null; detail: Record<string, unknown>; at: string; actor: { username: string; full_name: string } | null }

const LABEL: Record<string, string> = {
  register: 'Tự đăng ký', 'password.change': 'Đổi mật khẩu', 'user.create': 'Tạo tài khoản', 'user.import': 'Nhập tài khoản từ Excel',
  'user.update': 'Sửa tài khoản', 'user.reset-password': 'Đặt lại mật khẩu', 'unit.create': 'Tạo đơn vị', 'unit.rename': 'Đổi tên đơn vị',
  'unit.delete': 'Xóa đơn vị', 'user.reissue': 'Cấp lại mật khẩu hàng loạt', 'exam.create': 'Giao bài kiểm tra', 'exam.close': 'Đóng bài kiểm tra',
  'exam.reopen': 'Mở lại bài kiểm tra', 'exam.add': 'Giao thêm bài kiểm tra', 'exam.retake': 'Cho làm lại bài kiểm tra', 'exam.delete': 'Xóa bài kiểm tra',
  'unit.target': 'Đặt chỉ tiêu luyện tập',
}
const TONE: Record<string, string> = {
  user: 'bg-sky-500/10 text-sky-700 dark:text-sky-300', unit: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  exam: 'bg-amber-400/15 text-amber-700 dark:text-amber-300', password: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  register: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
}
const tone = (a: string) => TONE[a.split('.')[0]!] || 'bg-muted'
/** Tên tiếng Việt cho các trường trong chi tiết. */
const FIELD: Record<string, string> = {
  kind: 'Loại đơn vị', role: 'Vai trò', unit: 'Đơn vị', unit_id: 'Mã đơn vị', to: 'Tên mới', created: 'Số tài khoản đã tạo', failed: 'Số dòng lỗi',
  students: 'Số học viên được giao', mode: 'Hình thức', speed: 'Tốc độ (chữ/phút)', disabled: 'Khóa tài khoản', full_name: 'Họ và tên',
  rank: 'Cấp bậc', username: 'Tên đăng nhập', count: 'Số tài khoản',
  graded: 'Số bài thu và chấm', skipped: 'Số người không làm', submitted: 'Số bài đã nộp', student: 'Học viên', old_score: 'Điểm cũ',
  min: 'Phút mỗi ngày', acc: 'Chính xác tối thiểu', note: 'Ghi chú',
}
function fieldValue(k: string, v: unknown): string {
  if (v == null || v === '') return '—'
  if (typeof v === 'boolean') return v ? 'Có' : 'Không'
  if (k === 'role') return ROLE_LABEL[v as AppRole] ?? String(v)
  if (k === 'kind') return ({ company: 'Đại đội', platoon: 'Trung đội', battalion: 'Tiểu đoàn' } as Record<string, string>)[String(v)] ?? String(v)
  if (k === 'acc' && typeof v === 'number') return `${Math.round(v * 100)}%`
  if (k === 'mode') return v === 'basic' ? 'Thi cơ bản' : v === 'advanced' ? 'Thi nâng cao' : String(v)
  return typeof v === 'object' ? JSON.stringify(v, null, 2) : String(v)
}
const fields = (d: Record<string, unknown>) => Object.entries(d || {}).filter(([k]) => k !== 'updated_at').map(([k, v]) => ({ k, label: FIELD[k] || k, value: fieldValue(k, v) }))
const summary = (d: Record<string, unknown>) => fields(d).map(f => `${f.label}: ${f.value}`).join(' · ')

const auth = useAuth()
const { data, pending, error } = useCached(() => auth.isManager.value ? `audit:${auth.profile.value?.id}` : '', () => authFetch<Entry[]>('/api/manage/audit'))
watch(error, (e) => { if (e) push(e, 'error') })

// Lọc
const q = ref('')
const kind = ref('')
const kindOptions = [{ value: '', label: 'Mọi thao tác' }, { value: 'user', label: 'Tài khoản' }, { value: 'unit', label: 'Đơn vị' }, { value: 'exam', label: 'Kiểm tra' }, { value: 'password', label: 'Mật khẩu' }]
const rows = computed<Entry[]>(() => {
  const needle = q.value.trim().toLowerCase()
  return (data.value ?? []).filter(r => (!kind.value || r.action.startsWith(kind.value))
    && (!needle || [r.actor?.full_name, r.actor?.username, r.target, LABEL[r.action], summary(r.detail)].some(x => x?.toLowerCase().includes(needle))))
})

// Phân trang bảng (dùng chung TablePager)
const { rows: pageRows, page, size: pageSize, total: pageTotal, pageCount } = usePaged(rows, { key: 'audit' })
watch([q, kind], () => { page.value = 1 })
// Chi tiết
const open = ref(false)
const current = ref<Entry | null>(null)
function show(r: Entry) { current.value = r; open.value = true }
const fmt = (iso: string) => new Date(iso).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'medium' })
</script>

<template>
  <ManageShell title="Nhật ký thao tác" desc="300 thao tác quản trị gần nhất. Bấm vào một dòng để xem chi tiết.">
    <div class="filter-bar">
      <div class="filter-search relative w-72 max-w-full">
        <Search class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input v-model="q" placeholder="Tìm người, đối tượng, nội dung…" class="pl-9" />
      </div>
      <Segmented v-model="kind" :options="kindOptions" />
      <span class="ml-auto text-xs text-muted-foreground">{{ pending ? 'Đang tải…' : `${rows.length} thao tác` }}</span>
    </div>

    <Card class="table-card">
      <div class="table-scroll">
        <table class="data-table min-w-[760px]">
          <thead><tr><th>Thời gian</th><th>Người thực hiện</th><th>Thao tác</th><th>Đối tượng</th><th>Tóm tắt</th><th class="w-8" /></tr></thead>
          <tbody>
            <TableSkeleton v-if="pending" :cols="6" :rows="8" />
            <template v-else>
              <tr v-for="r in pageRows" :key="r.id" class="cursor-pointer" tabindex="0" @click="show(r)" @keydown.enter="show(r)">
                <td class="whitespace-nowrap font-mono text-xs text-muted-foreground">{{ new Date(r.at).toLocaleString('vi-VN') }}</td>
                <td class="font-medium">{{ r.actor?.full_name || r.actor?.username || '—' }}</td>
                <td><span class="inline-flex whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium" :class="tone(r.action)">{{ LABEL[r.action] || r.action }}</span></td>
                <td class="font-mono text-xs">{{ r.target || '—' }}</td>
                <td class="max-w-[300px] truncate text-xs text-muted-foreground">{{ summary(r.detail) || '—' }}</td>
                <td><ChevronRight class="size-4 text-muted-foreground" /></td>
              </tr>
              <tr v-if="!rows.length" class="empty"><td colspan="6">{{ q || kind ? 'Không có thao tác nào khớp bộ lọc.' : 'Chưa có thao tác nào.' }}</td></tr>
            </template>
          </tbody>
        </table>
      </div>
      <TablePager v-model:page="page" v-model:size="pageSize" :total="pageTotal" :page-count="pageCount" unit="thao tác" />
    </Card>

    <Dialog v-model:open="open" title="Chi tiết thao tác" :description="current ? fmt(current.at) : ''">
      <div v-if="current" class="flex flex-col gap-4 text-sm">
        <span class="inline-flex w-fit rounded-md px-2.5 py-1 text-sm font-semibold" :class="tone(current.action)">{{ LABEL[current.action] || current.action }}</span>
        <dl class="m-0 grid grid-cols-[150px_1fr] gap-x-4 gap-y-2.5 max-sm:grid-cols-1 max-sm:gap-y-1">
          <dt class="text-muted-foreground">Người thực hiện</dt>
          <dd class="m-0 font-medium">{{ current.actor?.full_name || '—' }} <span v-if="current.actor?.username" class="font-mono text-xs text-muted-foreground">@{{ current.actor.username }}</span></dd>
          <dt class="text-muted-foreground">Đối tượng</dt>
          <dd class="m-0 font-mono">{{ current.target || '—' }}</dd>
          <dt class="text-muted-foreground">Thời gian</dt>
          <dd class="m-0">{{ fmt(current.at) }}</dd>
          <dt class="text-muted-foreground">Mã nhật ký</dt>
          <dd class="m-0 font-mono text-xs">#{{ current.id }}</dd>
        </dl>
        <div v-if="fields(current.detail).length" class="rounded-lg border">
          <div class="border-b bg-muted/50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Nội dung thay đổi</div>
          <dl class="m-0 grid grid-cols-[150px_1fr] gap-x-4 gap-y-2 p-3 max-sm:grid-cols-1">
            <template v-for="f in fields(current.detail)" :key="f.k">
              <dt class="text-muted-foreground">{{ f.label }}</dt>
              <dd class="m-0 whitespace-pre-wrap break-words font-medium">{{ f.value }}</dd>
            </template>
          </dl>
        </div>
        <p v-else class="m-0 text-xs text-muted-foreground">Thao tác này không có thêm chi tiết.</p>
      </div>
    </Dialog>
  </ManageShell>
</template>
