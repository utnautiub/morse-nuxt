// Thiếu mã của một trang (chưa tải về máy / vừa có phiên bản mới):
//  - đang mất mạng → KHÔNG tải lại (sẽ ra trang lỗi mạng của trình duyệt) mà hiện trang "Đang mất mạng" của ứng dụng;
//    trang đó tự mở lại ĐÚNG trang định vào khi có mạng (xem app/error.vue)
//  - đang có mạng → vừa cập nhật phiên bản: tải lại một lần để lấy mã mới
interface ChunkApp {
  hook: (name: string, cb: (arg: { error?: unknown }) => void) => void
  $router: { beforeEach: (guard: (to: { fullPath: string }) => void) => void }
}
import { showPageError } from '~/utils/page-error'

const CHUNK_TARGET = 'morse:chunk-target'   // trang định mở — app/error.vue đọc để mở lại khi có mạng

export default defineNuxtPlugin({
  name: 'morse-chunk-error',
  setup(): void {
  const nuxtApp = { hook: useNuxtApp().hook as unknown as ChunkApp['hook'], $router: useRouter() as unknown as ChunkApp['$router'] }
  // Trang đang định mở (khi lỗi, địa chỉ trên thanh vẫn là trang cũ)
  let pending = ''
  nuxtApp.$router.beforeEach((to) => { pending = to.fullPath })

  nuxtApp.hook('app:chunkError', ({ error }) => {
    const message = (error as Error | undefined)?.message || 'Failed to fetch dynamically imported module'
    const target = pending || location.pathname + location.search
    if (!navigator.onLine) {
      sessionStorage.setItem(CHUNK_TARGET, target)
      showPageError(503, 'Đang mất mạng', message)
      return
    }
    if (!sessionStorage.getItem('morse:chunk-reload')) {
      sessionStorage.setItem('morse:chunk-reload', '1')
      window.location.assign(target)
      return
    }
    showPageError(500, 'Không tải được trang', message)
  })
  // Mở ổn định một lúc → cho phép lần cập nhật phiên bản sau lại tự tải lại
  nuxtApp.hook('app:mounted', () => { setTimeout(() => sessionStorage.removeItem('morse:chunk-reload'), 15_000) })
  },
})
