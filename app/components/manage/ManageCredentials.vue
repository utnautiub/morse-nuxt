<script setup lang="ts">
import { Copy, Download, KeyRound, Printer, RefreshCw } from '@lucide/vue'
import { saveFile } from '~/utils/files'
import { writeTable } from '~/utils/xlsx'
import { copyToClipboard } from '~/utils/clipboard'

/**
 * Danh sách tài khoản CHƯA đổi mật khẩu kèm mật khẩu tạm (máy chủ lưu mã hóa tới khi học viên tự đổi).
 * Cán bộ tải Excel / in phiếu phát tay; tài khoản không còn mật khẩu lưu thì cấp lại.
 */
const props = defineProps<{ unitOptions: { value: string; label: string }[]; defaultUnit?: string }>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ changed: [] }>()
const dialog = useSystemDialog()
const { push } = useToast()

interface Cred { id: string; username: string; full_name: string; unit: string; password: string | null; created_at: string | null }
const unit = ref('')
const rows = ref<Cred[]>([])
const loading = ref(false)
const busy = ref(false)

async function load(action = 'list', ids?: string[]) {
  loading.value = true
  try { rows.value = await authFetch<Cred[]>('/api/manage/users/credentials', { action, unit_id: unit.value.replace(/^c:/, ''), ids }) } catch (e) { push((e as Error).message, 'error') } finally { loading.value = false }
}
// Phân trang bảng (dùng chung TablePager)
const { rows: pageRows, page, size: pageSize, total: pageTotal, pageCount } = usePaged(rows, { key: 'creds' })
watch(open, (v) => { if (v) { unit.value = props.defaultUnit ?? ''; void load() } })
watch(unit, () => { if (open.value) void load() })

const missing = computed(() => rows.value.filter(r => !r.password))
async function reissue(ids?: string[]) {
  const n = ids?.length ?? missing.value.length
  if (!(await dialog.confirm({
    title: `Cấp mật khẩu mới cho ${n} tài khoản?`,
    description: 'Mật khẩu cũ (nếu có người đã biết) sẽ không dùng được nữa. Phát lại mật khẩu mới cho học viên; lần đầu đăng nhập vẫn phải đổi mật khẩu.',
    confirmText: 'Cấp mật khẩu mới',
  }))) return
  busy.value = true
  try { await load('reissue', ids); push(`Đã cấp mật khẩu mới cho ${n} tài khoản.`, 'ok'); emit('changed') } finally { busy.value = false }
}

const withPw = computed(() => rows.value.filter(r => r.password))
async function exportXlsx() {
  const blob = await writeTable('Mật khẩu tạm', [
    { header: 'STT', key: 'stt', width: 6 }, { header: 'Họ và tên', key: 'full_name', width: 28 }, { header: 'Đơn vị', key: 'unit', width: 26 },
    { header: 'Tên đăng nhập', key: 'username', width: 18 }, { header: 'Mật khẩu tạm', key: 'password', width: 16 },
  ], withPw.value.map((r, i) => ({ ...r, stt: i + 1 })), `Tài khoản Morse chưa đổi mật khẩu — ${new Date().toLocaleDateString('vi-VN')} — GIỮ KÍN`)
  saveFile(`mat-khau-tam-${new Date().toISOString().slice(0, 10)}.xlsx`, blob)
}

/** In phiếu cắt rời: mỗi học viên một phiếu (tên, tài khoản, mật khẩu, địa chỉ web). */
function printSlips() {
  const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
  const site = location.origin
  const cards = withPw.value.map(r => `
    <div class="card">
      <div class="brand">MORSE · LUYỆN TÍN HIỆU</div>
      <div class="name">${esc(r.full_name)}</div><div class="unit">${esc(r.unit)}</div>
      <table><tr><td>Tên đăng nhập</td><td class="v">${esc(r.username)}</td></tr><tr><td>Mật khẩu tạm</td><td class="v">${esc(r.password!)}</td></tr></table>
      <div class="foot">Vào <b>${esc(site)}</b> → Đăng nhập. Lần đầu phải đổi mật khẩu. Giữ kín phiếu này.</div>
    </div>`).join('')
  const w = window.open('', '_blank')
  if (!w) return push('Trình duyệt chặn cửa sổ in. Hãy cho phép cửa sổ bật lên.', 'warn')
  w.document.write(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Phiếu tài khoản</title><style>
    body{font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;margin:12mm;color:#222}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:0}
    .card{border:1px dashed #999;padding:5mm 6mm;break-inside:avoid;page-break-inside:avoid}
    .brand{font-size:9px;letter-spacing:2px;color:#b11a2e;font-weight:700}
    .name{font-size:15px;font-weight:700;margin-top:2mm}.unit{font-size:11px;color:#666;margin-bottom:2mm}
    table{border-collapse:collapse;font-size:12px}td{padding:1mm 4mm 1mm 0}.v{font-family:Consolas,'Courier New',monospace;font-size:15px;font-weight:700;letter-spacing:1px}
    .foot{font-size:9.5px;color:#555;margin-top:2mm}
  </style></head><body><div class="grid">${cards}</div><script>window.onload=()=>window.print()<\/script></body></html>`)
  w.document.close()
}
async function copy(r: Cred) {
  if (await copyToClipboard(`Tên đăng nhập: ${r.username}\nMật khẩu: ${r.password}`)) push(`Đã chép tài khoản của ${r.full_name}.`, 'ok', { duration: 2000 })
  else push('Không chép được — hãy bôi đen rồi nhấn Ctrl+C.', 'warn')
}
/** Bấm đúp vào tên đăng nhập / mật khẩu: chép riêng giá trị đó. */
async function copyOne(text: string, label: string) {
  if (await copyToClipboard(text)) push(`Đã sao chép ${label}.`, 'ok', { duration: 2000 })
}
</script>

<template>
  <Dialog v-model:open="open" title="Mật khẩu chưa đổi" description="Các tài khoản do cán bộ cấp mà học viên CHƯA đổi mật khẩu. Mật khẩu tạm được lưu mã hóa và tự xóa khi học viên đổi mật khẩu.">
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center gap-2">
        <Select v-if="unitOptions.length > 1" v-model="unit" :options="unitOptions" class="w-60 max-w-full" />
        <Button size="sm" variant="ghost" :disabled="loading" @click="load()"><RefreshCw :class="loading ? 'animate-spin' : ''" />Làm mới</Button>
        <span class="ml-auto text-xs text-muted-foreground">{{ rows.length }} tài khoản chưa đổi mật khẩu</span>
      </div>

      <div v-if="missing.length" class="flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
        <span class="min-w-0 flex-1"><b>{{ missing.length }} tài khoản</b> không còn mật khẩu lưu (tạo trước khi có tính năng này, hoặc khóa máy chủ đã đổi).</span>
        <Button size="sm" :disabled="busy" @click="reissue()"><KeyRound />Cấp mật khẩu mới</Button>
      </div>

      <div class="max-h-[46vh] overflow-auto rounded-lg border">
        <table class="data-table text-[13px]">
          <thead class="sticky top-0 z-10"><tr><th>Họ và tên</th><th>Tên đăng nhập</th><th>Mật khẩu tạm</th><th class="w-24" /></tr></thead>
          <tbody>
            <TableSkeleton v-if="loading && !rows.length" :cols="4" :rows="4" />
            <tr v-for="r in pageRows" v-else :key="r.id">
              <td><div class="font-semibold">{{ r.full_name }}</div><div class="text-xs text-muted-foreground">{{ r.unit }}</div></td>
              <td class="cursor-copy select-all font-mono" title="Bấm đúp để sao chép" @dblclick="copyOne(r.username, 'tên đăng nhập')">{{ r.username }}</td>
              <td><span v-if="r.password" class="cursor-copy select-all rounded bg-muted px-2 py-1 font-mono font-semibold tracking-wide" title="Bấm đúp để sao chép" @dblclick="copyOne(r.password!, 'mật khẩu')">{{ r.password }}</span><span v-else class="text-xs text-amber-700 dark:text-amber-400">Không còn lưu</span></td>
              <td class="text-right">
                <Button v-if="r.password" size="sm" variant="ghost" title="Chép tài khoản" @click="copy(r)"><Copy /></Button>
                <Button size="sm" variant="ghost" title="Cấp mật khẩu mới" :disabled="busy" @click="reissue([r.id])"><KeyRound /></Button>
              </td>
            </tr>
            <tr v-if="!loading && !rows.length" class="empty"><td colspan="4">Mọi tài khoản đều đã đổi mật khẩu.</td></tr>
          </tbody>
        </table>
      </div>
      <TablePager v-model:page="page" v-model:size="pageSize" :total="pageTotal" :page-count="pageCount" unit="tài khoản" />

      <div class="flex flex-wrap justify-end gap-2">
        <Button variant="outline" :disabled="!withPw.length" @click="printSlips"><Printer />In phiếu phát ({{ withPw.length }})</Button>
        <Button :disabled="!withPw.length" @click="exportXlsx"><Download />Tải Excel</Button>
      </div>
    </div>
  </Dialog>
</template>
