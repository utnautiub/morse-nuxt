<script setup lang="ts">
import { Check, Download, RefreshCw, Upload } from '@lucide/vue'
import { deviceId, exportJSON, getSyncCfg, importJSON, setSyncCfg, syncNow } from '~/utils/db'
import { saveFile } from '~/utils/files'

/** Đồng bộ nhiều thiết bị qua máy chủ (backend/sync-server) và sao lưu/nhập tệp JSON. */
const { push } = useToast()
const status = useSyncStatus()
const cfg = ref({ url: '', code: '' })
const device = ref('')
onMounted(() => { cfg.value = getSyncCfg(); device.value = deviceId() })

const label = computed(() => {
  const s = status.value
  const m: Record<string, string> = {
    off: 'Chưa cấu hình máy chủ', idle: 'Sẵn sàng', offline: 'Đang ngoại tuyến, sẽ đồng bộ khi có mạng', syncing: 'Đang đồng bộ…',
    ok: 'Đã đồng bộ' + (s.last ? ' lúc ' + new Date(s.last).toLocaleTimeString('vi-VN') : ''), error: 'Lỗi: ' + s.error,
  }
  return m[s.state] || ''
})
const badge = computed(() => (status.value.state === 'ok' ? 'success' : status.value.state === 'error' ? 'destructive' : 'outline'))

function save() {
  setSyncCfg({ url: cfg.value.url.trim(), code: cfg.value.code.trim() })
  push(cfg.value.url && cfg.value.code ? 'Đã lưu. Đang đồng bộ…' : 'Đã tắt đồng bộ.', 'ok')
}
function generate() {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
  cfg.value.code = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => alphabet[b % alphabet.length]).join('')
}
async function sync() { if (!(await syncNow())) push('Chưa đồng bộ được (xem trạng thái).', 'warn') }
const exportFile = () => saveFile('morse-sao-luu-' + new Date().toISOString().slice(0, 10) + '.json', new Blob([exportJSON()], { type: 'application/json' }))
async function importFile(e: Event) {
  const el = e.target as HTMLInputElement
  const f = el.files?.[0]
  el.value = ''
  if (!f) return
  try { push(`Đã nhập ${importJSON(await f.text())} bản ghi mới từ tệp.`, 'ok') } catch (err) { push((err as Error).message, 'error') }
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Đồng bộ và sao lưu</CardTitle>
      <CardDescription>Dữ liệu luôn lưu trước trên thiết bị này. Khi có mạng và có máy chủ, tự đồng bộ giữa các thiết bị.</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center gap-2">
        <Badge :variant="badge" data-testid="sync-state">{{ label }}</Badge>
        <Badge v-if="status.pending > 0" variant="secondary">{{ status.pending }} thay đổi chờ gửi</Badge>
      </div>
      <Field label="Địa chỉ máy chủ đồng bộ" hint="Ví dụ https://morse.example.com (xem thư mục backend/sync-server).">
        <Input v-model="cfg.url" placeholder="https://…" inputmode="url" autocapitalize="none" />
      </Field>
      <Field label="Mã đồng bộ" hint="Nhập cùng một mã trên các thiết bị. Tối thiểu 8 ký tự; giữ kín như mật khẩu.">
        <div class="flex gap-2"><Input v-model="cfg.code" autocapitalize="none" /><Button variant="outline" @click="generate">Tạo mã</Button></div>
      </Field>
      <div class="flex flex-wrap gap-2">
        <Button @click="save"><Check />Lưu cấu hình</Button>
        <Button variant="secondary" @click="sync"><RefreshCw />Đồng bộ ngay</Button>
      </div>
      <Separator />
      <div class="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" @click="exportFile"><Download />Xuất sao lưu (.json)</Button>
        <label class="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md border border-input bg-card px-3 text-xs font-medium hover:bg-muted">
          <Upload class="size-4" />Nhập sao lưu<input type="file" hidden accept=".json,application/json" @change="importFile" />
        </label>
      </div>
      <p class="text-xs text-muted-foreground">Mã thiết bị: <span class="font-mono">{{ device }}</span></p>
    </CardContent>
  </Card>
</template>
