<script setup lang="ts">
import { RefreshCw, Smartphone } from '@lucide/vue'
import { isIOS } from '~/composables/usePwa'

/** Cài ứng dụng vào máy và cập nhật phiên bản mới. Ứng dụng cần mạng (tài khoản, bài kiểm tra, lưu kết quả). */
const pwa = usePwa()
const { push } = useToast()
const ios = ref(false)
onMounted(() => { ios.value = isIOS() })
const install = async () => { if (await pwa.install()) push('Đã cài ứng dụng.', 'ok') }
const rows = computed(() => [
  ['Kết nối mạng', pwa.online.value ? 'Đang có mạng' : 'Mất mạng'],
  ['Chế độ', pwa.installed.value ? 'Đã cài vào máy' : 'Chạy trong trình duyệt'],
])
</script>

<template>
  <Card>
    <CardHeader><CardTitle>Ứng dụng</CardTitle><CardDescription>Cài vào máy để mở nhanh từ màn hình chính. Cần kết nối mạng để học và lưu kết quả.</CardDescription></CardHeader>
    <CardContent class="flex flex-col gap-3">
      <div v-for="r in rows" :key="r[0]" class="flex justify-between gap-4 border-b border-dashed py-1 text-sm"><span class="text-muted-foreground">{{ r[0] }}</span><b class="text-right">{{ r[1] }}</b></div>
      <div v-if="pwa.canInstall.value || pwa.needRefresh.value" class="flex flex-wrap gap-2 pt-1">
        <Button v-if="pwa.canInstall.value" @click="install"><Smartphone />Cài ứng dụng</Button>
        <Button v-if="pwa.needRefresh.value" variant="secondary" @click="pwa.updateApp()"><RefreshCw />Có bản mới, tải lại</Button>
      </div>
      <p v-if="!pwa.installed.value && !pwa.canInstall.value" class="m-0 text-xs leading-5 text-muted-foreground">
        {{ ios ? 'iPhone/iPad: mở bằng Safari, nhấn Chia sẻ rồi chọn “Thêm vào Màn hình chính”.' : 'Cài ứng dụng từ menu trình duyệt (biểu tượng cài đặt trên thanh địa chỉ) nếu được hỗ trợ.' }}
      </p>
    </CardContent>
  </Card>
</template>
