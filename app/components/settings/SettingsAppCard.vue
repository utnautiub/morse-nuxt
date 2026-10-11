<script setup lang="ts">
import { RefreshCw, Smartphone } from 'lucide-vue-next'
import { isIOS } from '~/composables/usePwa'

/** Trạng thái ứng dụng: mạng, sẵn sàng offline, đã cài chưa, bộ nhớ lưu trữ. */
const pwa = usePwa()
const { push } = useToast()
const ios = ref(false)
onMounted(() => { ios.value = isIOS() })
const mb = (x: number | null) => (x == null ? '–' : (x / 1048576).toFixed(1) + ' MB')
const install = async () => { if (await pwa.install()) push('Đã cài ứng dụng.', 'ok') }
const rows = computed(() => [
  ['Kết nối', pwa.online.value ? 'Đang trực tuyến' : 'Ngoại tuyến'],
  ['Dùng khi mất mạng', pwa.offlineReady.value ? 'Đã sẵn sàng' : 'Đang chuẩn bị (hoặc chạy ở chế độ phát triển)'],
  ['Chế độ', pwa.installed.value ? 'Đã cài vào máy' : 'Chạy trong trình duyệt'],
  ['Bộ nhớ lưu trữ', `${mb(pwa.storage.value.usage)} / ${mb(pwa.storage.value.quota)}${pwa.storage.value.persisted ? ' · được giữ lại' : ''}`],
])
</script>

<template>
  <Card>
    <CardHeader><CardTitle>Ứng dụng và ngoại tuyến</CardTitle></CardHeader>
    <CardContent class="flex flex-col gap-3">
      <div v-for="r in rows" :key="r[0]" class="flex justify-between gap-4 border-b border-dashed py-1 text-sm"><span class="text-muted-foreground">{{ r[0] }}</span><b class="text-right">{{ r[1] }}</b></div>
      <div class="flex flex-wrap gap-2 pt-1">
        <Button v-if="pwa.canInstall.value" @click="install"><Smartphone />Cài ứng dụng</Button>
        <Button v-if="!pwa.storage.value.persisted" variant="outline" size="sm" @click="pwa.askPersist()">Xin giữ dữ liệu lâu dài</Button>
        <Button v-if="pwa.needRefresh.value" variant="secondary" @click="pwa.updateApp()"><RefreshCw />Có bản mới, tải lại</Button>
      </div>
      <p v-if="!pwa.installed.value && !pwa.canInstall.value" class="text-xs text-muted-foreground">
        {{ ios ? 'iPhone/iPad: mở bằng Safari, nhấn nút Chia sẻ rồi chọn “Thêm vào Màn hình chính”.' : 'Cài ứng dụng: dùng menu trình duyệt → “Cài đặt ứng dụng” / “Thêm vào màn hình chính”.' }}
      </p>
    </CardContent>
  </Card>
</template>
