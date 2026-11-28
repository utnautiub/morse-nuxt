<script setup lang="ts">
import { ClipboardCheck } from '@lucide/vue'
import type { RealtimeChannel } from '@supabase/supabase-js'

/**
 * Chạy nền khi đã đăng nhập:
 *  - bắt đổi mật khẩu ở lần đăng nhập đầu,
 *  - học viên: báo trạng thái trực tuyến, nhận bài kiểm tra được giao, gửi lại bài nộp lúc mất mạng.
 */
const auth = useAuth()
const route = useRoute()
const presence = usePresence()
const assignments = useExamAssignments()
const { push } = useToast()
const open = ref(false)
const seen = new Set<string>()
let channel: RealtimeChannel | null = null
let poll: ReturnType<typeof setInterval> | undefined

const isStudent = computed(() => auth.profile.value?.role === 'student' && !auth.profile.value.disabled)
const next = computed(() => assignments.pending.value.find(a => a.id !== assignments.activeAssignment.value) ?? null)

watch(() => [auth.profile.value?.must_change_password, route.path] as const, ([must, path]) => {
  if (must && path !== '/account') void navigateTo('/account?force=1')
}, { immediate: true })

// Tài khoản cán bộ chỉ dùng để quản lý: các trang luyện tập/học chuyển về trang quản lý.
// Cán bộ muốn tự luyện thì dùng một tài khoản người dùng riêng (không lẫn số liệu quản lý và học tập).
const MANAGER_PAGES = ['/manage', '/account', '/help']
let warned = false
watch(() => [auth.loggedIn.value && auth.isManager.value, route.path] as const, ([manager, path]) => {
  if (!manager || auth.profile.value?.must_change_password) return
  if (MANAGER_PAGES.some(p => path === p || path.startsWith(p + '/'))) return
  if (path !== '/' && !warned) {
    warned = true
    push('Muốn tự luyện, hãy đăng nhập bằng tài khoản người dùng riêng.', 'info', { title: 'Tài khoản cán bộ chỉ dùng để quản lý' })
  }
  void navigateTo(path === '/leaderboard' ? '/manage/leaderboard' : MANAGER_HOME, { replace: true })
}, { immediate: true })

async function check() {
  await assignments.refresh()
  const fresh = assignments.pending.value.find(a => !seen.has(a.id) && a.id !== assignments.activeAssignment.value)
  if (fresh && !route.query.assignment) { seen.add(fresh.id); open.value = true }
}
async function flush() {
  const n = await assignments.flushQueue()
  if (n) push(`Đã gửi ${n} bài kiểm tra làm lúc mất mạng.`, 'ok')
}
const onOnline = () => { void flush(); void check() }

function stop() {
  presence.stopPresence()
  if (poll) clearInterval(poll)
  poll = undefined
  if (channel) { void useSupabase()?.removeChannel(channel); channel = null }
  window.removeEventListener('online', onOnline)
}
function startStudent() {
  stop()
  const sb = useSupabase()
  const uid = auth.profile.value?.id
  if (!sb || !uid) return
  presence.startPresence()
  void flush()
  void check()
  channel = sb.channel(`assign-${uid}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'exam_assignments', filter: `user_id=eq.${uid}` }, () => { void check() })
    .subscribe()
  // Dự phòng khi kết nối realtime bị chặn: hỏi lại mỗi 30 giây khi đang mở app.
  poll = setInterval(() => { if (document.visibilityState === 'visible') void check() }, 30_000)
  window.addEventListener('online', onOnline)
}
watch(isStudent, (v) => { if (v) startStudent(); else stop() }, { immediate: true })
onBeforeUnmount(stop)

function doItNow() {
  const a = next.value
  open.value = false
  if (!a?.exam) return
  void navigateTo({ path: `/exam/${a.exam.mode}`, query: { assignment: a.id } })
}
</script>

<template>
  <Dialog v-model:open="open" title="Bạn được giao bài kiểm tra">
    <div v-if="next?.exam" class="flex flex-col gap-4">
      <div class="flex items-start gap-3 rounded-lg border bg-muted/40 p-4">
        <ClipboardCheck class="mt-0.5 size-5 shrink-0 text-primary" />
        <div class="min-w-0">
          <div class="font-semibold">{{ next.exam.title }}</div>
          <div class="mt-1 text-sm text-muted-foreground">
            {{ next.exam.mode === 'basic' ? 'Thi cơ bản' : 'Thi nâng cao' }} · {{ next.exam.speed }} chữ/phút ·
            {{ next.exam.per_stage }} chữ cái + {{ next.exam.per_stage }} chữ số
          </div>
        </div>
      </div>
      <p class="text-sm text-muted-foreground">Kết quả được gửi thẳng cho cán bộ trung đội. Hãy đeo tai nghe và chuẩn bị trước khi bắt đầu.</p>
      <div class="flex flex-wrap justify-end gap-2">
        <Button variant="outline" @click="open = false">Để sau</Button>
        <Button @click="doItNow">Làm bài ngay</Button>
      </div>
    </div>
  </Dialog>
</template>
