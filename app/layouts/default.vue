<script setup lang="ts">
import { RESUMABLE } from '~/config/navigation'

const route = useRoute()
const drawer = ref(false)
const pwa = usePwa()
const lastPage = useSyncedRecord<{ page: string; t: number } | null>('last-page', 'pref', null)

// Nhớ mục đang học để "Học tiếp"; đổi trang thì đóng ngăn kéo và cuộn lên đầu.
watch(() => route.path, (p) => {
  drawer.value = false
  if (RESUMABLE.includes(p) && lastPage.value?.page !== p) lastPage.value = { page: p, t: Date.now() }
  if (import.meta.client) window.scrollTo({ top: 0 })
}, { immediate: true })

// Ứng dụng đã cài: mở lại đúng mục đang học (ví dụ Koch mức 7) thay vì trang giới thiệu.
onMounted(() => {
  const last = lastPage.value
  if (route.path === '/' && pwa.installed.value && last && RESUMABLE.includes(last.page)) navigateTo(last.page)
})
</script>

<template>
  <div class="grid min-h-screen lg:grid-cols-[260px_1fr]">
    <LayoutSidebar class="max-lg:hidden" />
    <div class="min-w-0">
      <LayoutTopbar class="lg:hidden" />
      <LayoutBanners />
      <main class="mx-auto max-w-295 px-8 pb-16 pt-8 max-lg:px-4 max-lg:pb-28 max-lg:pt-4">
        <slot />
      </main>
    </div>
    <LayoutBottomNav class="lg:hidden" @more="drawer = true" />
    <LayoutDrawer v-model:open="drawer" />
  </div>
  <SettingsDialog />
  <Toaster />
</template>
