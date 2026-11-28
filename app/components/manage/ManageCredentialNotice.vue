<script setup lang="ts">
import { Check, Copy, CopyCheck, KeyRound, LoaderCircle, TriangleAlert, UserRound } from '@lucide/vue'
import { copyToClipboard } from '~/utils/clipboard'

/**
 * Hộp thoại tài khoản vừa cấp / đặt lại mật khẩu (dùng chung). Mở ngay khi bắt đầu, có trạng thái đang xử lý;
 * mỗi giá trị có nút sao chép, bấm đúp vào giá trị cũng sao chép; "Sao chép cả hai" để gửi cho người dùng.
 */
const n = credentialNotice
const { push } = useToast()
// Không cho đóng khi đang tạo mật khẩu (tránh mất kết quả)
const open = computed({ get: () => n.open, set: (v: boolean) => { if (!v && n.loading) return; n.open = v } })
const copied = ref<'' | 'username' | 'password' | 'both'>('')
let timer: ReturnType<typeof setTimeout> | undefined

async function copy(what: 'username' | 'password' | 'both') {
  const text = what === 'both' ? `Tên đăng nhập: ${n.username}\nMật khẩu: ${n.password}` : n[what]
  if (!(await copyToClipboard(text))) { push('Không sao chép được — hãy bôi đen rồi nhấn Ctrl+C.', 'warn'); return }
  copied.value = what
  clearTimeout(timer); timer = setTimeout(() => { copied.value = '' }, 1800)
  push(what === 'both' ? 'Đã sao chép tên đăng nhập và mật khẩu.' : what === 'username' ? 'Đã sao chép tên đăng nhập.' : 'Đã sao chép mật khẩu.', 'ok', { duration: 2000 })
}
watch(() => n.open, (v) => { if (v) copied.value = '' })
</script>

<template>
  <Dialog v-model:open="open" :title="n.title" :description="n.who ? `Tài khoản: ${n.who}` : undefined">
    <!-- Đang tạo mật khẩu -->
    <div v-if="n.loading" class="flex flex-col items-center gap-3 py-6 text-center" role="status" aria-live="polite">
      <LoaderCircle class="size-8 animate-spin text-primary" />
      <div class="font-medium">Đang tạo mật khẩu mới…</div>
      <div class="text-sm text-muted-foreground">Vui lòng chờ vài giây, đừng đóng cửa sổ này.</div>
    </div>

    <!-- Lỗi -->
    <div v-else-if="n.error" class="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm" role="alert">
      <TriangleAlert class="mt-0.5 size-5 shrink-0 text-destructive" /><div><b>Không thực hiện được.</b><br>{{ n.error }}</div>
    </div>

    <!-- Kết quả -->
    <div v-else class="flex flex-col gap-3">
      <div v-for="f in ([{ key: 'username', label: 'Tên đăng nhập', icon: UserRound }, { key: 'password', label: 'Mật khẩu tạm', icon: KeyRound }] as const)" :key="f.key"
        class="flex items-center gap-3 rounded-xl border bg-muted/30 p-3">
        <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><component :is="f.icon" class="size-4" /></span>
        <div class="min-w-0 flex-1">
          <div class="text-xs text-muted-foreground">{{ f.label }} <span class="max-sm:hidden">· bấm đúp để sao chép</span></div>
          <div class="cursor-copy select-all truncate font-mono text-lg font-semibold tracking-wide" :data-testid="`cred-${f.key}`" :title="'Bấm đúp để sao chép'" @dblclick="copy(f.key)">{{ n[f.key] }}</div>
        </div>
        <Button size="sm" :variant="copied === f.key ? 'default' : 'outline'" :aria-label="`Sao chép ${f.label.toLowerCase()}`" @click="copy(f.key)">
          <component :is="copied === f.key ? Check : Copy" />{{ copied === f.key ? 'Đã chép' : 'Sao chép' }}
        </Button>
      </div>
      <p class="m-0 rounded-lg bg-amber-400/10 p-3 text-xs leading-5 text-amber-900 dark:text-amber-200">{{ n.hint || 'Đưa cho người dùng. Lần đăng nhập đầu sẽ phải đổi mật khẩu. Lỡ quên vẫn xem lại được ở "Mật khẩu chưa đổi".' }}</p>
    </div>

    <template #footer>
      <Button v-if="!n.loading && !n.error" variant="outline" @click="copy('both')"><component :is="copied === 'both' ? CopyCheck : Copy" />{{ copied === 'both' ? 'Đã chép cả hai' : 'Sao chép cả hai' }}</Button>
      <Button :disabled="n.loading" @click="open = false">{{ n.loading ? 'Đang xử lý…' : 'Đã hiểu' }}</Button>
    </template>
  </Dialog>
</template>
