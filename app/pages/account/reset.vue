<script setup lang="ts">
import { ArrowLeft, KeyRound, LoaderCircle, TriangleAlert } from '@lucide/vue'
import { PASSWORD_MIN } from '~/types/account'

// Trang đích của thư "đặt lại mật khẩu": Supabase đã tạo phiên khôi phục từ liên kết.
useHead({ title: 'Đặt mật khẩu mới' })
const auth = useAuth()
const { push } = useToast()
const pw = ref('')
const pw2 = ref('')
const busy = ref(false)
const error = ref('')
// Chờ tối đa 8 giây để Supabase đọc liên kết; quá thời gian coi như liên kết hỏng/hết hạn.
const waited = ref(false)
onMounted(() => { setTimeout(() => { waited.value = true }, 8000) })
const state = computed(() => auth.session.value ? 'form' : waited.value ? 'expired' : 'checking')
const who = computed(() => auth.recoveryName.value)
const saved = ref(false)
// Rời trang mà chưa lưu mật khẩu: không giữ phiên đăng nhập từ liên kết.
onBeforeRouteLeave(async () => { if (!saved.value) await auth.cancelRecovery() })

async function save() {
  error.value = ''
  if (pw.value.length < PASSWORD_MIN) { error.value = `Mật khẩu tối thiểu ${PASSWORD_MIN} ký tự.`; return }
  if (pw.value !== pw2.value) { error.value = 'Mật khẩu nhập lại không khớp.'; return }
  const sb = useSupabase()
  if (!sb) return
  busy.value = true
  const { error: e } = await sb.auth.updateUser({ password: pw.value })
  busy.value = false
  if (e) {
    error.value = /different from the old/i.test(e.message) ? 'Mật khẩu mới phải khác mật khẩu cũ.' : 'Liên kết đã hết hạn hoặc không hợp lệ. Hãy gửi lại thư đặt lại mật khẩu.'
    return
  }
  saved.value = true
  await auth.finishRecovery()
  push('Đã đặt mật khẩu mới. Bạn đã được đăng nhập.', 'ok')
  await navigateTo(auth.isManager.value ? MANAGER_HOME : '/account')
}
</script>

<template>
  <AccountAuthShell>
    <NuxtLink to="/login" class="mb-7 inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground no-underline hover:text-foreground"><ArrowLeft class="size-4" />Về trang đăng nhập</NuxtLink>

    <h1 class="text-2xl font-semibold tracking-[-0.035em]">Đặt mật khẩu mới</h1>
    <p class="mb-6 mt-1.5 text-sm leading-6 text-muted-foreground">
      <template v-if="state === 'form'">Chọn mật khẩu mới{{ who ? ' cho tài khoản ' : '' }}<b v-if="who" class="text-foreground">{{ who }}</b>. Sau khi lưu, bạn được đăng nhập luôn.</template>
      <template v-else>Liên kết trong thư chỉ dùng được một lần và có hạn sử dụng.</template>
    </p>

    <div v-if="state === 'checking'" class="flex items-center gap-3 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">
      <LoaderCircle class="size-4 animate-spin" />Đang xác thực liên kết…
    </div>

    <div v-else-if="state === 'expired'" class="flex flex-col gap-4">
      <p class="m-0 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm"><TriangleAlert class="mt-0.5 size-4 shrink-0 text-amber-600" />Liên kết đã hết hạn, đã được dùng, hoặc bị mở trên trình duyệt khác. Hãy gửi lại thư và mở liên kết mới nhất.</p>
      <NuxtLink to="/login?tab=forgot" class="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-primary-foreground no-underline hover:opacity-90">Gửi lại thư đặt lại mật khẩu</NuxtLink>
    </div>

    <form v-else class="flex flex-col gap-4" @submit.prevent="save">
      <p v-if="error" class="m-0 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">{{ error }}</p>
      <Field :label="`Mật khẩu mới (≥ ${PASSWORD_MIN} ký tự)`"><AccountPasswordInput v-model="pw" autocomplete="new-password" required autofocus /></Field>
      <AccountPasswordStrength :value="pw" class="-mt-1" />
      <Field label="Nhập lại mật khẩu mới"><AccountPasswordInput v-model="pw2" autocomplete="new-password" required /></Field>
      <Button type="submit" class="mt-2 h-11" :disabled="busy"><KeyRound />{{ busy ? 'Đang lưu…' : 'Lưu mật khẩu mới' }}</Button>
    </form>
  </AccountAuthShell>
</template>
