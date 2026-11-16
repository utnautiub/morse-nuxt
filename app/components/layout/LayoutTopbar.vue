<script setup lang="ts">
import {
  AudioLines, BookOpen, Check, ChartLine, ChevronDown, CircleHelp, FileAudio, Gauge, BrainCircuit,
  Keyboard, Palette, PencilLine, Settings2, Sparkles, Timer, ClipboardCheck,
} from '@lucide/vue'
import type { PaletteId } from '~/composables/useAppTheme'

const route = useRoute()
const settings = useSettingsStore()
const theme = useAppTheme()
const themeMenuOpen = ref(false)
const trainingMenuOpen = ref(false)
const anniversaryFx = ref(false)
let anniversaryTimer: ReturnType<typeof setTimeout> | undefined
const themeMenu = ref<HTMLElement | null>(null)
const trainingMenu = ref<HTMLElement | null>(null)

const desktopLinks = [
  { to: '/code', label: 'Bảng mã', match: ['/code'] },
  { to: '/learn', label: 'Học ký hiệu', match: ['/learn'] },
  { to: '/reflex', label: 'Phản xạ', match: ['/reflex'] },
  { to: '/progress', label: 'Tiến bộ', match: ['/progress'] },
  { to: '/coach', label: 'Huấn luyện viên AI', match: ['/coach'] },
]
const progressLink = desktopLinks[3]!
const coachLink = desktopLinks[4]!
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
const trainingActive = computed(() => trainingLinks.some(link => route.path === link.to || route.path.startsWith(`${link.to}/`)))
const activePalette = computed(() => palettes.find(p => p.id === theme.palette.value) ?? palettes[0]!)

function choosePalette(id: PaletteId) {
  theme.setPalette(id)
  themeMenuOpen.value = false
}

function showAnniversaryFx() {
  anniversaryFx.value = true
  if (anniversaryTimer) clearTimeout(anniversaryTimer)
  anniversaryTimer = setTimeout(() => { anniversaryFx.value = false }, 2200)
}

// Theo dõi palette tập trung để cả menu trên cùng lẫn trang Cài đặt đều có cùng hiệu ứng.
watch(() => theme.palette.value, (id, previous) => {
  if (id !== 'signal' || previous === 'signal') return
  showAnniversaryFx()
})

function closeAnniversaryFx() {
  anniversaryFx.value = false
  if (anniversaryTimer) clearTimeout(anniversaryTimer)
  anniversaryTimer = undefined
}
function closeOutside(event: PointerEvent) {
  const target = event.target as Node
  if (!themeMenu.value?.contains(target)) themeMenuOpen.value = false
  if (!trainingMenu.value?.contains(target)) trainingMenuOpen.value = false
}
function onGlobalKey(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    themeMenuOpen.value = false
    trainingMenuOpen.value = false
  }
}
onMounted(() => {
  document.addEventListener('pointerdown', closeOutside)
  document.addEventListener('keydown', onGlobalKey)

  // Khi mở ứng dụng, nếu palette đã lưu là Sĩ quan Thông tin (hoặc bản cài mới
  // đang dùng palette mặc định này), phát hiệu ứng kỷ niệm ngay lần vào đầu tiên.
  if (theme.palette.value === 'signal') showAnniversaryFx()
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', closeOutside)
  document.removeEventListener('keydown', onGlobalKey)
  if (anniversaryTimer) clearTimeout(anniversaryTimer)
})
watch(() => route.path, () => { themeMenuOpen.value = false; trainingMenuOpen.value = false })
</script>

<template>
  <header class="site-header sticky top-0 z-40 border-b bg-background/92 backdrop-blur-xl" data-guide="site-navigation">
    <div
      class="site-header-inner mx-auto flex min-h-[72px] w-full max-w-[1320px] items-center gap-5 px-6 max-xl:gap-4 max-lg:min-h-[62px] max-lg:px-4">
      <NuxtLink to="/" class="group flex shrink-0 items-center gap-3 text-foreground no-underline"
        aria-label="Về trang giới thiệu Morse">
        <span class="brand-mark"><img src="/icons/morse-logo.png" alt="" width="36" height="36" /></span>
        <span class="brand-copy flex flex-col leading-none">
          <span class="text-[14px] font-semibold tracking-[-0.035em]">Morse</span>
          <span class="mt-1.5 text-[9px] font-medium tracking-[0.13em] text-muted-foreground">LUYỆN TÍN HIỆU</span>
        </span>
      </NuxtLink>

      <nav class="hidden min-w-0 flex-1 items-center gap-1 lg:flex" aria-label="Điều hướng chính">
        <NuxtLink v-for="link in desktopLinks.slice(0, 3)" :key="link.to" :to="link.to"
          :aria-current="active(link.match) ? 'page' : undefined"
          class="nav-link inline-flex h-10 items-center rounded-lg border px-3 text-xs font-medium no-underline transition-colors"
          :class="active(link.match) ? 'nav-link-active' : 'border-transparent text-muted-foreground hover:border-border hover:bg-card hover:text-foreground'">
          {{ link.label }}</NuxtLink>

        <div ref="trainingMenu" class="relative">
          <button type="button"
            class="nav-link inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors"
            :class="trainingActive ? 'nav-link-active' : 'border-transparent text-muted-foreground hover:border-border hover:bg-card hover:text-foreground'"
            :aria-expanded="trainingMenuOpen" aria-haspopup="menu" @click="trainingMenuOpen = !trainingMenuOpen">
            Luyện tập
            <ChevronDown class="size-3.5 transition-transform" :class="{ 'rotate-180': trainingMenuOpen }" />
          </button>
          <div v-if="trainingMenuOpen" class="header-popover training-popover" role="menu"
            aria-label="Các cách luyện tập">
            <div class="popover-heading"><span>CÁC CÁCH LUYỆN</span><span class="font-mono">{{
              String(trainingLinks.length).padStart(2, '0') }}</span></div>
            <template v-for="(item, i) in trainingLinks" :key="item.to">
              <div v-if="item.section && trainingLinks[i - 1]?.section !== item.section"
                class="popover-heading mt-1 border-t pt-2"><span>{{ item.section }}</span></div>
              <NuxtLink :to="item.to" role="menuitem" class="training-menu-item"
                :class="{ 'training-menu-item-active': route.path === item.to || route.path.startsWith(item.to + '/') }"
                @click="trainingMenuOpen = false">
                <span class="training-menu-icon">
                  <component :is="item.icon" class="size-4" />
                </span>
                <span class="min-w-0 flex-1"><b>{{ item.label }}<span v-if="item.beta" class="ml-1.5 rounded bg-primary/10 px-1 py-px align-middle text-[9px] font-semibold uppercase tracking-wide text-primary">Beta</span></b><small>{{ item.desc }}</small></span>
                <span v-if="route.path === item.to" class="training-active-dot" />
              </NuxtLink>
            </template>
          </div>
        </div>

        <NuxtLink :to="progressLink.to" :aria-current="active(progressLink.match) ? 'page' : undefined"
          class="nav-link inline-flex h-10 items-center rounded-lg border px-3 text-xs font-medium no-underline transition-colors"
          :class="active(progressLink.match) ? 'nav-link-active' : 'border-transparent text-muted-foreground hover:border-border hover:bg-card hover:text-foreground'">
          {{ progressLink.label }}</NuxtLink>
        <NuxtLink :to="coachLink.to" :aria-current="active(coachLink.match) ? 'page' : undefined"
          class="nav-link inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium no-underline transition-colors"
          :class="active(coachLink.match) ? 'nav-link-active' : 'border-transparent text-muted-foreground hover:border-border hover:bg-card hover:text-foreground'">
          <BrainCircuit class="size-3.5" />{{ coachLink.label }}
        </NuxtLink>
      </nav>

      <div class="ml-auto flex shrink-0 items-center gap-2">
        <div class="mr-1 hidden items-center border-r pr-4 text-[11px] text-muted-foreground xl:flex">
          <span class="font-mono tabular-nums">{{ Math.round(settings.s.gpm * 5) }} chữ/phút</span>
        </div>
        <span class="mr-1 hidden max-w-[118px] truncate text-xs font-medium sm:block lg:hidden">{{ title }}</span>

        <div ref="themeMenu" class="relative">
          <button type="button" class="palette-trigger" :aria-expanded="themeMenuOpen" aria-haspopup="dialog"
            aria-label="Đổi màu giao diện" title="Đổi màu giao diện" @click="themeMenuOpen = !themeMenuOpen">
            <span class="palette-trigger-swatch"
              :style="{ background: `linear-gradient(135deg, ${activePalette.colors[0]} 0 48%, ${activePalette.colors[1]} 49% 72%, ${activePalette.colors[2]} 73% 100%)` }" />
            <Palette class="size-4" />
            <ChevronDown class="size-3 transition-transform" :class="{ 'rotate-180': themeMenuOpen }" />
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
          </div>
        </div>
        <NuxtLink to="/help" class="header-action help-action no-underline"
          :aria-current="route.path === '/help' ? 'page' : undefined" aria-label="Trợ giúp" title="Trợ giúp">
          <CircleHelp class="size-4" />
        </NuxtLink>
        <Button variant="outline" size="icon" class="header-action" aria-label="Cài đặt nhanh" title="Cài đặt nhanh"
          @click="settings.dialogOpen = true">
          <Settings2 class="size-4" />
        </Button>
      </div>
    </div>
  </header>

  <Transition name="anniversary-fx">
    <div v-if="anniversaryFx" class="anniversary-fx" role="status" aria-live="polite"
      aria-label="Kỷ niệm 75 năm Trường Sĩ quan Thông tin" @click="closeAnniversaryFx">
      <div class="anniversary-fx-noise" aria-hidden="true" />
      <div class="anniversary-fx-sweep" aria-hidden="true" />
      <div class="anniversary-fx-rays" aria-hidden="true" />
      <div class="anniversary-fx-content">
        <div class="anniversary-fx-emblem" aria-hidden="true">
          <span class="anniversary-fx-emblem-glow" />
          <span class="anniversary-fx-logo-wrap">
            <img src="/images/anniversary/logo-tsqtt.png" alt="" width="512" height="512" decoding="async" />
          </span>
        </div>
        <div class="anniversary-fx-number" aria-hidden="true">
          <img class="anniversary-fx-75" src="/images/anniversary/number-75.png" alt="" width="900" height="644"
            decoding="async" />
          <img class="anniversary-fx-nam" src="/images/anniversary/word-nam.png" alt="" width="700" height="273"
            decoding="async" />
        </div>
        <div class="anniversary-fx-line"><span>1951</span><em>•</em><span>2026</span></div>
        <div class="anniversary-fx-title">KỶ NIỆM 75 NĂM NGÀY TRUYỀN THỐNG</div>
        <div class="anniversary-fx-sub">11.11.1951 — 11.11.2026</div>
      </div>
      <button type="button" class="anniversary-fx-skip" aria-label="Bỏ qua hiệu ứng">Bỏ qua</button>
    </div>
  </Transition>
</template>
