<script setup lang="ts">
import { ArrowLeft, LogIn, MailCheck, UserPlus } from '@lucide/vue'
import { normalizeUsername, PASSWORD_MIN, USERNAME_RE } from '~/types/account'

useHead({ title: 'Đăng nhập' })
const auth = useAuth()
const route = useRoute()
const { push } = useToast()
type Mode = 'login' | 'register' | 'forgot'
const mode = ref<Mode>(route.query.tab === 'register' || route.query.tab === 'forgot' ? route.query.tab : 'login')
const busy = ref(false)
const error = ref('')
const done = ref('')

const login = ref({ username: '', password: '' })
const reg = ref({ fullName: '', username: '', email: '', password: '', password2: '' })
const forgotEmail = ref('')
const regUsername = computed(() => normalizeUsername(reg.value.username))

const redirect = computed(() => {
  const r = typeof route.query.redirect === 'string' ? route.query.redirect : ''
  return r.startsWith('/') && !r.startsWith('//') ? r : ''
})
function goHome() {
  const p = auth.profile.value
  if (p?.must_change_password) return navigateTo('/account?force=1')
  return navigateTo(redirect.value || (auth.isManager.value ? MANAGER_HOME : '/account'))
}
// Đã đăng nhập (kể cả vừa bấm link xác nhận email) → chuyển trang.
watch(() => auth.loggedIn.value, (v) => { if (v && !busy.value) void goHome() }, { immediate: true })
if (route.query.confirmed) done.value = 'Email đã được xác nhận. Bạn có thể đăng nhập.'

function switchMode(m: Mode) { mode.value = m; error.value = '' }
async function run(fn: () => Promise<void>) {
  error.value = ''; done.value = ''; busy.value = true
  try { await fn() } catch (e) { error.value = (e as Error).message } finally { busy.value = false }
}
const submitLogin = () => run(async () => {
  await auth.login(login.value.username, login.value.password)
  push('Đã đăng nhập.', 'ok')
  await goHome()
})
const submitRegister = () => run(async () => {
  const r = reg.value
  if (!r.fullName.trim()) throw new Error('Nhập họ và tên.')
  if (!USERNAME_RE.test(regUsername.value)) throw new Error('Tên đăng nhập 3–32 ký tự: chữ thường không dấu, số, dấu chấm, gạch.')
  if (r.password.length < PASSWORD_MIN) throw new Error(`Mật khẩu tối thiểu ${PASSWORD_MIN} ký tự.`)
  if (r.password !== r.password2) throw new Error('Mật khẩu nhập lại không khớp.')
  const out = await auth.register({ fullName: r.fullName, username: regUsername.value, email: r.email, password: r.password })
  if (out.needsConfirmation) {
    done.value = `Đã gửi thư xác nhận đến ${r.email}. Mở thư và bấm liên kết để kích hoạt tài khoản (kiểm tra cả mục Spam).`
    mode.value = 'login'
    login.value.username = regUsername.value
  } else await goHome()
})
const submitForgot = () => run(async () => {
  await auth.requestPasswordReset(forgotEmail.value)
  done.value = 'Nếu email đã đăng ký, bạn sẽ nhận được thư đặt lại mật khẩu trong vài phút.'
})

const heading = computed(() => ({
  login: { title: 'Đăng nhập', desc: 'Dùng tên đăng nhập do cán bộ cấp, hoặc email nếu bạn tự đăng ký.' },
  register: { title: 'Tạo tài khoản', desc: 'Dành cho người tự học, không thuộc đơn vị. Dữ liệu chỉ mình bạn xem được.' },
  forgot: { title: 'Lấy lại mật khẩu', desc: 'Nhập email đã đăng ký, hệ thống gửi liên kết đặt mật khẩu mới.' },
})[mode.value])

</script>

<template>
  <AccountAuthShell>
        <div v-if="!auth.enabled" class="my-auto">
          <h1 class="text-2xl font-semibold tracking-tight">Tài khoản chưa sẵn sàng</h1>
          <p class="mt-2 text-sm leading-6 text-muted-foreground">Hệ thống tài khoản chưa được cấu hình trên máy chủ này. Bạn vẫn luyện tập bình thường; dữ liệu lưu trên máy.</p>
          <NuxtLink to="/" class="mt-6 inline-flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium no-underline hover:bg-muted"><ArrowLeft class="size-4" />Về trang chủ</NuxtLink>
        </div>

        <template v-else>
          <div v-if="mode !== 'forgot'" class="mb-7 grid grid-cols-2 rounded-lg bg-muted p-1 text-sm font-medium" role="tablist">
            <button v-for="t in [{ v: 'login', l: 'Đăng nhập' }, { v: 'register', l: 'Đăng ký' }] as const" :key="t.v" type="button" role="tab"
              :aria-selected="mode === t.v" class="rounded-md py-2 text-muted-foreground transition aria-selected:bg-card aria-selected:text-foreground aria-selected:shadow-sm"
              @click="switchMode(t.v)">{{ t.l }}</button>
          </div>
          <button v-else type="button" class="mb-7 inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground" @click="switchMode('login')"><ArrowLeft class="size-4" />Quay lại đăng nhập</button>

          <h1 class="text-2xl font-semibold tracking-[-0.035em]">{{ heading.title }}</h1>
          <p class="mb-6 mt-1.5 text-sm leading-6 text-muted-foreground">{{ heading.desc }}</p>

          <p v-if="done" class="mb-4 flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm"><MailCheck class="mt-0.5 size-4 shrink-0 text-emerald-600" />{{ done }}</p>
          <p v-if="error" class="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">{{ error }}</p>

          <form v-if="mode === 'login'" class="flex flex-col gap-4" @submit.prevent="submitLogin">
            <Field label="Tên đăng nhập hoặc email">
              <Input v-model="login.username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="vd. nguyen.van.an" required autofocus />
            </Field>
            <div class="flex flex-col gap-1.5">
              <div class="flex items-center justify-between">
                <label for="login-pw" class="text-sm font-medium">Mật khẩu</label>
                <button type="button" class="text-xs font-medium text-primary hover:underline" @click="switchMode('forgot')">Quên mật khẩu?</button>
              </div>
              <AccountPasswordInput id="login-pw" v-model="login.password" autocomplete="current-password" required />
            </div>
            <Button type="submit" class="mt-2 h-11" :disabled="busy"><LogIn />{{ busy ? 'Đang đăng nhập…' : 'Đăng nhập' }}</Button>
            <p class="mt-1 text-center text-xs leading-5 text-muted-foreground">Học viên trong đơn vị: dùng tài khoản do cán bộ trung đội cấp, không cần đăng ký.</p>
          </form>

          <form v-else-if="mode === 'register'" class="flex flex-col gap-4" @submit.prevent="submitRegister">
            <Field label="Họ và tên"><Input v-model="reg.fullName" autocomplete="name" placeholder="Nguyễn Văn An" required /></Field>
            <div class="grid gap-4 sm:grid-cols-2">
              <Field label="Tên đăng nhập" :hint="reg.username && regUsername !== reg.username ? `Sẽ lưu là: ${regUsername}` : 'Không dấu, 3–32 ký tự.'">
                <Input v-model="reg.username" autocomplete="username" autocapitalize="none" spellcheck="false" required />
              </Field>
              <Field label="Email" hint="Để xác nhận và lấy lại mật khẩu."><Input v-model="reg.email" type="email" autocomplete="email" required /></Field>
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <Field :label="`Mật khẩu (≥ ${PASSWORD_MIN} ký tự)`">
                <AccountPasswordInput v-model="reg.password" autocomplete="new-password" required />
              </Field>
              <Field label="Nhập lại mật khẩu"><AccountPasswordInput v-model="reg.password2" autocomplete="new-password" required /></Field>
            </div>
            <AccountPasswordStrength :value="reg.password" class="-mt-1" />
            <Button type="submit" class="mt-2 h-11" :disabled="busy"><UserPlus />{{ busy ? 'Đang đăng ký…' : 'Tạo tài khoản' }}</Button>
          </form>

          <form v-else class="flex flex-col gap-4" @submit.prevent="submitForgot">
            <Field label="Email đã đăng ký"><Input v-model="forgotEmail" type="email" autocomplete="email" required autofocus /></Field>
            <Button type="submit" class="mt-2 h-11" :disabled="busy"><MailCheck />{{ busy ? 'Đang gửi…' : 'Gửi thư đặt lại mật khẩu' }}</Button>
            <p class="text-center text-xs leading-5 text-muted-foreground">Học viên trong đơn vị không có email: nhờ cán bộ trung đội đặt lại mật khẩu.</p>
          </form>
        </template>
  </AccountAuthShell>
</template>
