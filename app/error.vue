<script setup lang="ts">
import { ArrowLeft, CloudOff, House, RefreshCw, SearchX, TriangleAlert } from '@lucide/vue'
import type { NuxtError } from '#app'

/**
 * Trang lỗi thân thiện (thay cho trang "500" mặc định):
 *  - mất mạng / thiếu mã trang chưa tải về máy → báo rõ, quay lại được, tự mở lại khi có mạng
 *  - vừa có phiên bản mới (mã cũ không còn) → tự tải lại một lần
 *  - 404 → không tìm thấy trang; lỗi khác → giải thích ngắn + thử lại
 */
const props = defineProps<{ error: NuxtError }>()
const online = ref(true)
const chunk = computed(() => /dynamically imported module|Importing a module script failed|Loading chunk|Failed to fetch/i.test(props.error?.message || ''))
const offline = computed(() => !online.value || chunk.value)
const notFound = computed(() => props.error?.statusCode === 404)

function back() {
  const canBack = window.history.length > 1
  void clearError().then(() => { if (canBack) window.history.back(); else void navigateTo('/') })
}
const home = () => clearError({ redirect: '/' })
const retry = () => { const t = sessionStorage.getItem('morse:chunk-target'); if (t && navigator.onLine) { sessionStorage.removeItem('morse:chunk-target'); window.location.assign(t) } else window.location.reload() }

let onOnline: (() => void) | null = null
onMounted(() => {
  online.value = navigator.onLine
  // Có mạng trở lại → mở ĐÚNG trang người dùng định vào (không phải trang cũ trên thanh địa chỉ)
  const reopen = () => { const t = sessionStorage.getItem('morse:chunk-target'); sessionStorage.removeItem('morse:chunk-target'); if (t) window.location.assign(t); else window.location.reload() }
  onOnline = () => { online.value = true; if (chunk.value) reopen() }
  window.addEventListener('online', onOnline)
  window.addEventListener('offline', () => { online.value = false })
  // Đang có mạng mà thiếu mã trang = vừa cập nhật phiên bản → tự tải lại 1 lần (tránh lặp vô hạn)
  if (chunk.value && navigator.onLine && !sessionStorage.getItem('morse:chunk-reload')) {
    sessionStorage.setItem('morse:chunk-reload', '1')
    reopen()
  }
})
onBeforeUnmount(() => { if (onOnline) window.removeEventListener('online', onOnline) })
useHead({ title: notFound.value ? 'Không tìm thấy trang' : offline.value ? 'Đang mất mạng' : 'Có lỗi xảy ra' })
</script>

<template>
  <div class="grid min-h-dvh place-items-center bg-background px-5 py-10 text-foreground">
    <div class="w-full max-w-md text-center">
      <div class="mx-auto mb-5 grid size-16 place-items-center rounded-2xl" :class="offline ? 'bg-amber-400/15 text-amber-700 dark:text-amber-300' : notFound ? 'bg-muted text-muted-foreground' : 'bg-destructive/10 text-destructive'">
        <CloudOff v-if="offline" class="size-8" />
        <SearchX v-else-if="notFound" class="size-8" />
        <TriangleAlert v-else class="size-8" />
      </div>

      <template v-if="offline">
        <h1 class="text-2xl font-semibold tracking-tight">Đang mất mạng</h1>
        <p class="mt-2 leading-6 text-muted-foreground">Trang này chưa có sẵn trên máy nên chưa mở được. Các trang đã mở trước đó vẫn dùng bình thường.
          <b class="text-foreground">Khi có mạng trở lại, trang sẽ tự mở.</b></p>
        <p class="mt-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs" :class="online ? 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300' : 'border-amber-500/40 text-amber-700 dark:text-amber-300'">
          <span class="size-2 rounded-full" :class="online ? 'bg-emerald-500' : 'animate-pulse bg-amber-500'" />{{ online ? 'Đã có mạng — đang mở lại…' : 'Đang chờ kết nối mạng' }}
        </p>
      </template>
      <template v-else-if="notFound">
        <h1 class="text-2xl font-semibold tracking-tight">Không tìm thấy trang</h1>
        <p class="mt-2 leading-6 text-muted-foreground">Đường dẫn không đúng hoặc trang đã được chuyển chỗ.</p>
      </template>
      <template v-else>
        <h1 class="text-2xl font-semibold tracking-tight">Có lỗi xảy ra</h1>
        <p class="mt-2 leading-6 text-muted-foreground">Ứng dụng gặp sự cố khi mở trang này. Thử tải lại; nếu vẫn lỗi, hãy báo cán bộ phụ trách.</p>
        <p v-if="error?.message" class="mx-auto mt-3 max-w-sm truncate rounded-md bg-muted px-3 py-1.5 font-mono text-xs text-muted-foreground" :title="error.message">{{ error.message }}</p>
      </template>

      <div class="mt-6 flex flex-wrap justify-center gap-2">
        <button type="button" class="inline-flex h-10 items-center gap-2 rounded-md border bg-card px-4 text-sm font-medium hover:bg-muted" @click="back"><ArrowLeft class="size-4" />Quay lại</button>
        <button v-if="!notFound" type="button" class="inline-flex h-10 items-center gap-2 rounded-md border bg-card px-4 text-sm font-medium hover:bg-muted" @click="retry"><RefreshCw class="size-4" />Thử lại</button>
        <button type="button" class="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90" @click="home"><House class="size-4" />Trang chủ</button>
      </div>
    </div>
  </div>
</template>
