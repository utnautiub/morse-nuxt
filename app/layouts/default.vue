<script setup lang="ts">
import { RESUMABLE } from '~/config/navigation'

const route = useRoute()
const isChatPage = computed(() => route.path === '/chat')
// Cán bộ không luyện tập → không có thanh điều hướng các mục học ở đáy màn hình.
const authState = useAuth()
const isAdmin = computed(() => authState.loggedIn.value && authState.isManager.value)
const drawer = ref(false)
const lastPage = useSyncedRecord<{ page: string; t: number } | null>('last-page', 'pref', null)

/** Esc thoát chế độ tập trung trên mọi phương pháp, nhưng không đóng đè modal đang mở. */
function onFocusEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('[data-dialog-open], [role="listbox"], [aria-expanded="true"]')) return
  const body = document.body
  const mode = body.classList.contains('training-focus-active') ? 'training' : body.classList.contains('reflex-focus-active') ? 'reflex' : body.classList.contains('exam-focus-active') ? 'exam' : ''
  if (!mode) return
  event.preventDefault()
  event.stopImmediatePropagation()
  window.dispatchEvent(new CustomEvent('morse:exit-focus', { detail: { mode } }))
}
onMounted(() => document.addEventListener('keydown', onFocusEscape, true))
onBeforeUnmount(() => document.removeEventListener('keydown', onFocusEscape, true))

// Nhớ mục đang học để "Học tiếp"; đổi trang thì đóng ngăn kéo và cuộn lên đầu.
watch(() => route.path, (p) => {
  drawer.value = false
  if (RESUMABLE.includes(p) && lastPage.value?.page !== p) lastPage.value = { page: p, t: Date.now() }
  // Khi điều hướng đến cài đặt có focus, để chính trang Cài đặt cuộn tới mục đích thay vì kéo ngược lên đầu.
  if (import.meta.client && !route.query.focus) window.scrollTo({ top: 0 })
}, { immediate: true })

</script>

<template>
  <div class="flex flex-col" :class="isChatPage ? 'h-dvh overflow-hidden' : 'min-h-screen'">
    <LayoutTopbar />
    <LayoutBanners />
    <main
      class="app-main mx-auto flex w-full flex-col"
      :class="isChatPage
        ? 'min-h-0 max-w-none flex-1 overflow-hidden px-0 pb-0 pt-0 max-lg:px-0 max-lg:pt-0 max-sm:pb-0 max-sm:pt-0'
        : 'max-w-[1240px] flex-1 px-7 pb-20 pt-9 max-lg:px-5 max-lg:pt-7 max-sm:px-4 max-sm:pb-28 max-sm:pt-5'"
    >
      <slot />
      <footer v-if="!isChatPage" class="mt-16 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-[11px] text-muted-foreground">
        <span class="font-mono uppercase tracking-[0.15em]">Morse</span>
        <span>Huấn luyện thu tín hiệu báo Morse</span>
      </footer>
    </main>
    <LayoutBottomNav v-if="!isChatPage && !isAdmin" class="md:hidden" @more="drawer = true" />
    <LayoutDrawer v-model:open="drawer" />
    <!-- Cán bộ: khu quản lý gọn, không có nút nổi che bảng (trợ giúp đã có nút ? trên thanh trên cùng) -->
    <template v-if="!isAdmin">
      <PageGuide />
      <ChatLauncher />
      <AiSelectionAsk />
      <FloatingAssistTab />
    </template>
  </div>
  <SettingsDialog />
  <AccountWatcher />
  <SystemDialogHost />
  <LayoutNavOrderDialog />
  <ManageCredentialNotice />
  <Toaster />
</template>
