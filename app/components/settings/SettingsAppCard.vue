<script setup lang="ts">
import { Download, RefreshCw, Smartphone } from '@lucide/vue'
import { isIOS } from '~/composables/usePwa'

/** Trạng thái ứng dụng: mạng, sẵn sàng offline, cài đặt, bộ nhớ và thao tác chuẩn bị offline. */
const pwa = usePwa()
const { push } = useToast()
const ios = ref(false)
onMounted(() => { ios.value = isIOS() })
const mb = (x: number | null) => (x == null ? '–' : (x / 1048576).toFixed(1) + ' MB')
const install = async () => { if (await pwa.install()) push('Đã cài ứng dụng.', 'ok') }
async function prepareOffline() {
  const ready = await pwa.prepareOffline()
  if (ready) push('Đã kiểm tra tài nguyên ngoại tuyến.', 'ok')
}
const rows = computed(() => [
  ['Dùng khi mất mạng', pwa.offlineReady.value ? 'Đã sẵn sàng' : 'Cần kiểm tra tài nguyên'],
  ['Chế độ', pwa.installed.value ? 'Đã cài vào máy' : 'Chạy trong trình duyệt'],
  ['Bộ nhớ lưu trữ', `${mb(pwa.storage.value.usage)} / ${mb(pwa.storage.value.quota)}${pwa.storage.value.persisted ? ' · được giữ lại' : ''}`],
])
</script>

<template>
  <Card>
    <CardHeader><CardTitle>Ứng dụng và ngoại tuyến</CardTitle><CardDescription>Chuẩn bị tài nguyên để học, chơi và xem tiến bộ khi mất mạng.</CardDescription></CardHeader>
    <CardContent class="flex flex-col gap-3">
      <div v-for="r in rows" :key="r[0]" class="flex justify-between gap-4 border-b border-dashed py-1 text-sm"><span class="text-muted-foreground">{{ r[0] }}</span><b class="text-right">{{ r[1] }}</b></div>
      <div class="flex flex-wrap gap-2 pt-1">
        <Button :disabled="pwa.offlinePreparing.value" @click="prepareOffline"><Download class="size-4" :class="{ 'animate-bounce': pwa.offlinePreparing.value }" />{{ pwa.offlinePreparing.value ? 'Đang kiểm tra…' : 'Chuẩn bị dùng ngoại tuyến' }}</Button>
        <Button v-if="pwa.canInstall.value" variant="outline" @click="install"><Smartphone />Cài ứng dụng</Button>
        <Button v-if="!pwa.storage.value.persisted" variant="outline" size="sm" @click="pwa.askPersist()">Xin giữ dữ liệu lâu dài</Button>
        <Button v-if="pwa.needRefresh.value" variant="secondary" @click="pwa.updateApp()"><RefreshCw />Có bản mới, tải lại</Button>
      </div>
      <p v-if="pwa.offlinePrepareMessage.value" class="rounded-lg border bg-muted/30 px-3 py-2 text-xs leading-5" role="status" aria-live="polite">{{ pwa.offlinePrepareMessage.value }}</p>
      <p v-if="!pwa.installed.value && !pwa.canInstall.value" class="text-xs text-muted-foreground">
        {{ ios ? 'iPhone/iPad: mở bằng Safari, nhấn Chia sẻ rồi chọn “Thêm vào Màn hình chính”. Sau khi mở ứng dụng một lần khi có mạng, hãy bấm “Chuẩn bị dùng ngoại tuyến”.' : 'Cài ứng dụng từ menu trình duyệt nếu được hỗ trợ. Sau lần mở đầu tiên có mạng, bấm “Chuẩn bị dùng ngoại tuyến” để kiểm tra bộ tài nguyên đã lưu.' }}
      </p>
    </CardContent>
  </Card>
</template>
