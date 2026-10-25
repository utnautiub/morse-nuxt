<script setup lang="ts">
import { Download, WifiOff } from '@lucide/vue'
import { isIOS } from '~/composables/usePwa'

/** Thanh thông báo: ngoại tuyến, có bản mới, gợi ý cài ứng dụng. */
const pwa = usePwa()
const sync = useSyncStatus()
const KEY = 'morse:dismiss-install'
const dismissed = ref(true)
const ios = ref(false)
onMounted(() => { dismissed.value = localStorage.getItem(KEY) === '1'; ios.value = isIOS() })
const dismiss = () => { dismissed.value = true; localStorage.setItem(KEY, '1') }
</script>

<template>
  <div class="site-banners sticky top-0 z-25 max-lg:top-11">
    <div v-if="!pwa.online.value" class="flex flex-wrap items-center gap-2.5 border-b border-accent/50 bg-accent/20 px-4 py-2 text-sm">
      <WifiOff class="size-4" />
      <span class="min-w-48 flex-1">Bạn đang ngoại tuyến. Bài học và trò chơi vẫn dùng được; AI và đồng bộ cần mạng{{ sync.state !== 'off' ? '. Dữ liệu sẽ tự đồng bộ khi có mạng' : '' }}.</span>
    </div>
    <div v-if="pwa.needRefresh.value" class="flex flex-wrap items-center gap-2.5 border-b border-primary/25 bg-primary/10 px-4 py-2 text-sm">
      <span class="min-w-48 flex-1">Đã có phiên bản mới.</span>
      <Button size="sm" @click="pwa.updateApp()">Tải lại</Button>
    </div>
    <div v-if="!dismissed && !pwa.installed.value && pwa.canInstall.value" class="flex flex-wrap items-center gap-2.5 border-b border-primary/25 bg-primary/10 px-4 py-2 text-sm">
      <Download class="size-4" />
      <span class="min-w-48 flex-1">Cài ứng dụng vào máy để mở nhanh và dùng khi không có mạng.</span>
      <Button size="sm" @click="pwa.install()">Cài đặt</Button>
      <Button size="sm" variant="ghost" @click="dismiss">Để sau</Button>
    </div>
    <div v-if="!dismissed && !pwa.installed.value && !pwa.canInstall.value && ios" class="flex flex-wrap items-center gap-2.5 border-b border-primary/25 bg-primary/10 px-4 py-2 text-sm">
      <Download class="size-4" />
      <span class="min-w-48 flex-1">iPhone/iPad: nhấn nút Chia sẻ trong Safari rồi chọn “Thêm vào Màn hình chính”.</span>
      <Button size="sm" variant="ghost" @click="dismiss">Đã hiểu</Button>
    </div>
  </div>
</template>
