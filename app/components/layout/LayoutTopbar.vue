<script setup lang="ts">
import {
  AudioLines, BookOpen, Check, ArrowUpDown, LayoutDashboard, ChartLine, ChevronDown, CircleHelp, FileAudio, Gauge, BrainCircuit,
  Keyboard, Palette, PencilLine, Settings2, Sparkles, Timer, ClipboardCheck, History, Radar, Trophy, Users,
} from '@lucide/vue'
import type { Component } from 'vue'
import type { PaletteId } from '~/composables/useAppTheme'
import { LEARNER_MAIN } from '~/config/navigation'

const route = useRoute()
const auth = useAuth()
// Cán bộ / quản trị: menu chính là các mục quản lý; khu luyện tập gom vào menu "Luyện tập".
const managerNav = computed(() => auth.loggedIn.value && auth.isManager.value)
// Cán bộ chỉ quản lý, không luyện tập (muốn luyện thì dùng tài khoản người dùng riêng) → không có menu Luyện tập.
const isAdmin = computed(() => managerNav.value)
// Đang bị bắt đổi mật khẩu: ẩn điều hướng, chỉ còn một việc cần làm.
const mustChange = computed(() => !!auth.profile.value?.must_change_password)
const manageLinks = computed(() => {
  const role = auth.profile.value?.role
  return [
    { id: 'overview', to: '/manage/overview', label: 'Tổng quan', icon: LayoutDashboard, show: true },
    { id: 'monitor', to: '/manage', label: 'Theo dõi', icon: Radar, show: true },
    { id: 'exams', to: '/manage/exams', label: 'Kiểm tra', icon: ClipboardCheck, show: true },
    { id: 'accounts', to: '/manage/accounts', label: role === 'platoon' ? 'Tài khoản' : 'Đơn vị & tài khoản', icon: Users, show: true },
    { id: 'rank', to: '/manage/leaderboard', label: 'Xếp hạng', icon: Trophy, show: true },
    { id: 'audit', to: '/manage/audit', label: 'Nhật ký', icon: History, show: true },
  ].filter(l => l.show)
})
const manageActive = (to: string) => to === '/manage' ? route.path === '/manage' || route.path.startsWith('/manage/student') : route.path.startsWith(to)
const settings = useSettingsStore()
const theme = useAppTheme()
const themeMenuOpen = ref(false)
const trainingMenuOpen = ref(false)
const themeMenu = ref<HTMLElement | null>(null)
const trainingMenu = ref<HTMLElement | null>(null)

const trainingLinks: Array<{ to: string; label: string; desc: string; icon: typeof BookOpen; section?: string; beta?: boolean }> = [
  { to: '/plans', label: 'Bài luyện của tôi', desc: 'Tạo và quản lý lộ trình riêng', icon: BookOpen },
  { to: '/train/speed', label: 'Theo tốc độ', desc: 'Luyện đều nhịp, tăng dần tốc độ', icon: Gauge },
  { to: '/train/farnsworth', label: 'Farnsworth', desc: 'Kéo giãn khoảng nghỉ khi mới học', icon: Timer },
  { to: '/train/koch', label: 'Học theo Koch', desc: 'Học thêm ký tự theo từng cấp độ', icon: AudioLines },
  { to: '/train/adaptive', label: 'Luyện thông minh', desc: 'Tập trung vào ký tự hay nhầm', icon: Sparkles },
  { to: '/exam', label: 'Thi kiểm tra', desc: 'Hai đợt: chữ cái và chữ số; có cả thi chuẩn như bản gốc', icon: ClipboardCheck },
  { to: '/write', label: 'Luyện thu viết chữ', desc: 'Nghe Morse rồi viết tay từng ký tự', icon: PencilLine, beta: true },
  { to: '/send', label: 'Luyện phát bằng phím Space', desc: 'Tự phát tín hiệu, xem dạng sóng và nhận chấm nhịp', icon: Keyboard, section: 'PHÁT VÀ CHẤM TÍN HIỆU' },
  { to: '/audio', label: 'Chấm tệp âm thanh', desc: 'Tải mp3/wav để đọc nội dung và chỉ ra đoạn lỗi', icon: FileAudio, section: 'PHÁT VÀ CHẤM TÍN HIỆU' },
]
// Cán bộ không có các mục học ở menu chính → gom vào cuối menu "Luyện tập".
const menuLinks = computed(() => managerNav.value ? [
  ...trainingLinks,
  { to: '/code', label: 'Bảng mã Morse', desc: 'Tra cứu ký hiệu chữ, số, dấu', icon: BookOpen, section: 'TRA CỨU VÀ THEO DÕI' },
  { to: '/learn', label: 'Học ký hiệu', desc: 'Nghe và nhớ từng ký tự', icon: AudioLines, section: 'TRA CỨU VÀ THEO DÕI' },
  { to: '/reflex', label: 'Trò chơi phản xạ', desc: 'Nhận diện nhanh ký tự', icon: Gauge, section: 'TRA CỨU VÀ THEO DÕI' },
  { to: '/progress', label: 'Tiến bộ cá nhân', desc: 'Số liệu luyện tập của chính bạn', icon: ChartLine, section: 'TRA CỨU VÀ THEO DÕI' },
] : trainingLinks)
const fontScales = [0.9, 1, 1.1, 1.2] as const
const palettes = [
  { id: 'light' as const, label: 'Trắng', colors: ['#fafafa', '#e4e4e7', '#27272a'] },
  { id: 'cream' as const, label: 'Kem', colors: ['#f8f4e9', '#dfd1b8', '#393026'] },
  { id: 'signal' as const, label: 'Sĩ quan Thông tin', colors: ['#fff8e5', '#c51f32', '#ffd72e'] },
  { id: 'dark' as const, label: 'Tối', colors: ['#101012', '#303036', '#f4f4f5'] },
] as const
const title = computed(() => route.path === '/exam/stats' ? 'Thống kê thi' : route.path.startsWith('/exam') ? 'Thi kiểm tra' : route.path === '/' ? 'Giới thiệu' : ({
  '/code': 'Bảng mã Morse',
  '/learn': 'Học ký hiệu',
  '/train/speed': 'Luyện theo tốc độ',
  '/train/farnsworth': 'Farnsworth',
  '/train/koch': 'Phương pháp Koch',
  '/train/adaptive': 'Luyện thông minh',
  '/reflex': 'Trò chơi phản xạ',
  '/exam': 'Thi kiểm tra',
  '/send': 'Luyện phát Morse',
  '/audio': 'Chấm tệp âm thanh',
  '/write': 'Luyện thu viết chữ (Beta)',
  '/progress': 'Tiến bộ cá nhân',
  '/coach': 'Huấn luyện viên AI',
  '/plans': 'Bài luyện của tôi',
  '/settings': 'Cài đặt',
  '/help': 'Trợ giúp',
} as Record<string, string>)[route.path] ?? 'Luyện Morse')
const active = (match: string[]) => match.some(p => route.path === p || route.path.startsWith(`${p}/`))
const trainingActive = computed(() => menuLinks.value.some(link => route.path === link.to || route.path.startsWith(`${link.to}/`)))
const activePalette = computed(() => palettes.find(p => p.id === theme.palette.value) ?? palettes[0]!)

function choosePalette(id: PaletteId) {
  theme.setPalette(id)
  themeMenuOpen.value = false
}

function closeOutside(event: PointerEvent) {
  const target = event.target as Node
  if (!themeMenu.value?.contains(target)) themeMenuOpen.value = false
  // ref đặt trong v-for ⇒ Vue trả về mảng phần tử
  const tm = trainingMenu.value as unknown
  const trainingEl = (Array.isArray(tm) ? tm[0] : tm) as HTMLElement | null | undefined
  if (!trainingEl?.contains(target)) trainingMenuOpen.value = false
  if (!moreMenu.value?.contains(target)) moreMenuOpen.value = false
}
function onGlobalKey(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    themeMenuOpen.value = false
    trainingMenuOpen.value = false
    moreMenuOpen.value = false
  }
}
onMounted(() => {
  document.addEventListener('pointerdown', closeOutside)
  document.addEventListener('keydown', onGlobalKey)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', closeOutside)
  document.removeEventListener('keydown', onGlobalKey)
})
watch(() => route.path, () => { themeMenuOpen.value = false; trainingMenuOpen.value = false; moreMenuOpen.value = false })

/*
 * Thanh điều hướng theo THỨ TỰ NGƯỜI DÙNG SẮP XẾP; mục luôn có chữ. Thiếu chỗ thì thu gọn dần, không bao giờ đè chữ:
 *   squeeze 1: ẩn ô tốc độ · 2: thu hẹp khoảng cách · 3: chỉ logo, nút tài khoản / màu gọn
 *   sau đó: lần lượt chuyển MỤC CUỐI vào menu "Thêm ▾" (mở ra để chọn).
 */
const navOrder = useNavOrder()
const MAX_SQUEEZE = 3
const moreMenuOpen = ref(false)
const moreMenu = ref<HTMLElement | null>(null)
const headerInner = ref<HTMLElement | null>(null)
const navEl = ref<HTMLElement | null>(null)
const squeeze = ref(0)
const hidden = ref(0)
interface TopItem { id: string; to: string; label: string; icon: Component; match: string[]; menu?: 'training' }
const learnerItems = computed<TopItem[]>(() => navOrder.order('learner').map(id => LEARNER_MAIN.find(i => i.id === id)!).filter(Boolean))
const managerItems = computed<TopItem[]>(() => {
  const byId: Record<string, TopItem> = Object.fromEntries(manageLinks.value.map(l => [l.id, { id: l.id, to: l.to, label: l.label, icon: l.icon, match: [l.to] }]))
  return navOrder.order('manager').map(id => byId[id]).filter((x): x is TopItem => !!x)
})
const items = computed(() => managerNav.value ? managerItems.value : learnerItems.value)
const inlineItems = computed(() => items.value.slice(0, items.value.length - hidden.value))
const moreItems = computed(() => items.value.slice(items.value.length - hidden.value))
const itemActive = (it: TopItem) => it.menu === 'training' ? trainingActive.value : managerNav.value ? manageActive(it.to) : active(it.match)
const moreActive = computed(() => moreItems.value.some(itemActive))
const overflowing = () => {
  const n = navEl.value, h = headerInner.value
  return !!((n && n.scrollWidth > n.clientWidth + 1) || (h && h.scrollWidth > h.clientWidth + 1))
}
let fitting = false
// Chốt an toàn: không đo lại quá 10 lần / 2 giây (tránh dao động vô hạn, VD thanh cuộn hiện/ẩn làm đổi bề rộng)
let fitTimes: number[] = []
async function fit() {
  if (fitting || !import.meta.client) return
  const now = Date.now()
  fitTimes = fitTimes.filter(t => now - t < 2000)
  if (fitTimes.length >= 10) return
  fitTimes.push(now)
  fitting = true
  squeeze.value = 0; hidden.value = 0
  await nextTick()
  while (overflowing()) {
    if (squeeze.value < MAX_SQUEEZE) squeeze.value++
    else if (hidden.value < items.value.length) hidden.value++
    else break
    await nextTick()
  }
  fitting = false
}
let ro: ResizeObserver | undefined
let lastW = 0
onMounted(() => {
  void fit()
  ro = new ResizeObserver(([e]) => { const w = Math.round(e!.contentRect.width); if (w !== lastW) { lastW = w; void fit() } })
  if (headerInner.value) ro.observe(headerInner.value)
  document.fonts?.ready.then(() => fit()).catch(() => {})
})
onBeforeUnmount(() => ro?.disconnect())
watch(() => [auth.loggedIn.value, managerNav.value, mustChange.value, theme.fontScale.value, route.path, items.value.map(i => i.id + i.label).join()] as const, () => { void fit() })
function openNavOrder() { moreMenuOpen.value = false; themeMenuOpen.value = false; navOrderOpen.value = true }
</script>

<template>
  <header class="site-header sticky top-0 z-40 border-b bg-background/92 backdrop-blur-xl" data-guide="site-navigation">
    <div
      ref="headerInner" class="site-header-inner mx-auto flex min-h-[72px] w-full max-w-[1320px] items-center gap-5 px-6 max-xl:gap-4 max-lg:min-h-[62px] max-lg:px-4" :class="{ 'is-squeezed': squeeze >= 2 }">
      <NuxtLink :to="managerNav ? MANAGER_HOME : '/'" class="group flex shrink-0 items-center gap-3 text-foreground no-underline"
        :aria-label="managerNav ? 'Về trang quản lý' : 'Về trang giới thiệu Morse'">
        <span class="brand-mark"><img src="/icons/morse-logo.png" alt="" width="36" height="36" /></span>
        <span class="brand-copy flex flex-col leading-none" :class="{ 'sr-only': squeeze >= 3 }">
          <span class="text-[14px] font-semibold tracking-[-0.035em]">Morse</span>
          <span v-if="managerNav" class="mt-1.5 text-[9px] font-bold tracking-[0.13em] text-primary">QUẢN LÝ HUẤN LUYỆN</span>
          <span v-else class="mt-1.5 text-[9px] font-medium tracking-[0.13em] text-muted-foreground">LUYỆN TÍN HIỆU</span>
        </span>
      </NuxtLink>

      <div v-if="mustChange" class="hidden flex-1 md:block" />
      <nav v-else ref="navEl" class="hidden min-w-0 flex-1 items-center gap-1 md:flex" aria-label="Điều hướng chính">
        <template v-for="it in inlineItems" :key="it.id">
          <!-- Mục "Luyện tập": menu thả xuống các cách luyện -->
          <div v-if="it.menu === 'training'" ref="trainingMenu" class="relative">
            <button type="button"
              class="nav-link inline-flex h-10 shrink-0 items-center whitespace-nowrap gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors"
              :class="trainingActive ? 'nav-link-active' : 'border-transparent text-muted-foreground hover:border-border hover:bg-card hover:text-foreground'"
              :aria-expanded="trainingMenuOpen" aria-haspopup="menu" @click="trainingMenuOpen = !trainingMenuOpen">
              {{ it.label }}
              <ChevronDown class="size-3.5 transition-transform" :class="{ 'rotate-180': trainingMenuOpen }" />
            </button>
            <div v-if="trainingMenuOpen" class="header-popover training-popover" role="menu" aria-label="Các cách luyện tập">
              <div class="popover-heading"><span>CÁC CÁCH LUYỆN</span><span class="font-mono">{{ String(menuLinks.length).padStart(2, '0') }}</span></div>
              <template v-for="(item, i) in menuLinks" :key="item.to">
                <div v-if="item.section && menuLinks[i - 1]?.section !== item.section" class="popover-heading mt-1 border-t pt-2"><span>{{ item.section }}</span></div>
                <NuxtLink :to="item.to" role="menuitem" class="training-menu-item"
                  :class="{ 'training-menu-item-active': route.path === item.to || route.path.startsWith(item.to + '/') }"
                  @click="trainingMenuOpen = false">
                  <span class="training-menu-icon"><component :is="item.icon" class="size-4" /></span>
                  <span class="min-w-0 flex-1"><b>{{ item.label }}<span v-if="item.beta" class="ml-1.5 rounded bg-primary/10 px-1 py-px align-middle text-[9px] font-semibold uppercase tracking-wide text-primary">Beta</span></b><small>{{ item.desc }}</small></span>
                  <span v-if="route.path === item.to" class="training-active-dot" />
                </NuxtLink>
              </template>
            </div>
          </div>
          <NuxtLink v-else :to="it.to" :aria-current="itemActive(it) ? 'page' : undefined"
            class="nav-link inline-flex h-10 shrink-0 items-center whitespace-nowrap gap-1.5 rounded-lg border px-3 text-xs font-medium no-underline transition-colors"
            :class="itemActive(it) ? 'nav-link-active' : 'border-transparent text-muted-foreground hover:border-border hover:bg-card hover:text-foreground'">
            <component :is="it.icon" v-if="managerNav || it.id === 'rank' || it.id === 'coach'" class="size-3.5" />{{ it.label }}</NuxtLink>
        </template>

        <!-- Không đủ chỗ: các mục cuối vào menu "Thêm" -->
        <div v-if="moreItems.length" ref="moreMenu" class="relative">
          <button type="button"
            class="nav-link inline-flex h-10 shrink-0 items-center whitespace-nowrap gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors"
            :class="moreActive ? 'nav-link-active' : 'border-transparent text-muted-foreground hover:border-border hover:bg-card hover:text-foreground'"
            :aria-expanded="moreMenuOpen" aria-haspopup="menu" :aria-label="`Thêm ${moreItems.length} mục`" @click="moreMenuOpen = !moreMenuOpen">
            Thêm<ChevronDown class="size-3.5 transition-transform" :class="{ 'rotate-180': moreMenuOpen }" />
          </button>
          <div v-if="moreMenuOpen" class="header-popover more-popover" role="menu" aria-label="Mục khác">
            <template v-for="it in moreItems" :key="it.id">
              <template v-if="it.menu === 'training'">
                <div class="popover-heading mt-1"><span>{{ it.label.toUpperCase() }}</span></div>
                <NuxtLink v-for="item in menuLinks" :key="item.to" :to="item.to" role="menuitem" class="training-menu-item"
                  :class="{ 'training-menu-item-active': route.path === item.to || route.path.startsWith(item.to + '/') }" @click="moreMenuOpen = false">
                  <span class="training-menu-icon"><component :is="item.icon" class="size-4" /></span>
                  <span class="min-w-0 flex-1"><b>{{ item.label }}</b></span>
                </NuxtLink>
                <div class="mx-2 my-1 border-t" />
              </template>
              <NuxtLink v-else :to="it.to" role="menuitem" class="training-menu-item" :class="{ 'training-menu-item-active': itemActive(it) }" @click="moreMenuOpen = false">
                <span class="training-menu-icon"><component :is="it.icon" class="size-4" /></span>
                <span class="min-w-0 flex-1"><b>{{ it.label }}</b></span>
              </NuxtLink>
            </template>
            <button type="button" class="training-menu-item w-full border-t text-left" @click="openNavOrder">
              <span class="training-menu-icon"><ArrowUpDown class="size-4" /></span>
              <span class="min-w-0 flex-1"><b>Sắp xếp thanh điều hướng</b><small>Đưa mục hay dùng lên đầu</small></span>
            </button>
          </div>
        </div>
      </nav>

      <div class="ml-auto flex shrink-0 items-center gap-2">
        <div v-if="!managerNav && squeeze < 1" class="mr-1 hidden items-center whitespace-nowrap border-r pr-4 text-[11px] text-muted-foreground 2xl:flex">
          <span class="font-mono tabular-nums">{{ Math.round(settings.s.gpm * 5) }} chữ/phút</span>
        </div>
        <span class="mr-1 hidden max-w-[118px] truncate text-xs font-medium sm:block md:hidden">{{ title }}</span>

        <div ref="themeMenu" class="relative">
          <button type="button" class="palette-trigger" :aria-expanded="themeMenuOpen" aria-haspopup="dialog"
            aria-label="Đổi màu giao diện" title="Đổi màu giao diện" @click="themeMenuOpen = !themeMenuOpen">
            <span class="palette-trigger-swatch"
              :style="{ background: `linear-gradient(135deg, ${activePalette.colors[0]} 0 48%, ${activePalette.colors[1]} 49% 72%, ${activePalette.colors[2]} 73% 100%)` }" />
            <Palette class="size-4" />
            <ChevronDown v-if="squeeze < 3" class="size-3 transition-transform" :class="{ 'rotate-180': themeMenuOpen }" />
          </button>
          <div v-if="themeMenuOpen" class="header-popover palette-popover" role="dialog"
            aria-label="Chọn màu giao diện">
            <div class="popover-heading"><span>MÀU GIAO DIỆN</span><span class="font-mono">{{ palettes.length }}
                kiểu</span>
            </div>
            <button v-for="item in palettes" :key="item.id" type="button" class="palette-menu-choice"
              :aria-pressed="theme.palette.value === item.id" @click="choosePalette(item.id)">
              <span class="palette-menu-preview" :style="{ background: item.colors[0], borderColor: item.colors[1] }"><i
                  :style="{ background: item.colors[1] }" /><i :style="{ background: item.colors[2] }" /></span>
              <span class="flex-1 text-left text-sm font-medium">{{ item.label }}</span>
              <Check v-if="theme.palette.value === item.id" class="size-4 text-primary" />
            </button>
            <div class="mx-2 my-2 border-t" />
            <div class="popover-heading"><span>CỠ CHỮ</span><span class="font-mono">{{ Math.round(theme.fontScale.value
                * 100)
                }}%</span></div>
            <div class="palette-scale-grid">
              <button v-for="scale in fontScales" :key="scale" type="button" class="palette-scale-choice"
                :aria-pressed="Math.abs(theme.fontScale.value - scale) < 0.01" @click="theme.setFontScale(scale)">{{
                  Math.round(scale * 100) }}%</button>
            </div>
            <template v-if="!mustChange">
              <div class="mx-2 my-2 border-t" />
              <button type="button" class="palette-menu-choice" @click="openNavOrder"><ArrowUpDown class="size-4 text-muted-foreground" /><span class="flex-1 text-left text-sm font-medium">Sắp xếp thanh điều hướng</span></button>
            </template>
          </div>
        </div>
        <AccountButton :compact="squeeze >= 3" />
        <NuxtLink to="/help" class="header-action help-action no-underline"
          :aria-current="route.path === '/help' ? 'page' : undefined" aria-label="Trợ giúp" title="Trợ giúp">
          <CircleHelp class="size-4" />
        </NuxtLink>
        <Button v-if="!managerNav" variant="outline" size="icon" class="header-action" aria-label="Cài đặt nhanh" title="Cài đặt nhanh"
          @click="settings.dialogOpen = true">
          <Settings2 class="size-4" />
        </Button>
      </div>
    </div>
  </header>

</template>
