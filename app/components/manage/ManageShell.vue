<script setup lang="ts">
import { ClipboardCheck, History, LayoutDashboard, Radar, Trophy, Users } from '@lucide/vue'
import { ROLE_LABEL } from '~/types/account'

/** Khung chung các trang quản lý: chặn quyền, tiêu đề, thanh điều hướng theo vai trò. */
defineProps<{ title: string; desc?: string }>()
const auth = useAuth()
const route = useRoute()
const role = computed(() => auth.profile.value?.role)
const allowed = computed(() => auth.isManager.value)

watch(() => [auth.ready.value, auth.loggedIn.value, allowed.value] as const, ([ready, loggedIn, ok]) => {
  if (!ready) return
  if (!loggedIn) void navigateTo(`/login?redirect=${encodeURIComponent(route.fullPath)}`)
  else if (!ok) void navigateTo('/account')
}, { immediate: true })

const links = computed(() => [
  { to: '/manage/overview', label: 'Tổng quan', icon: LayoutDashboard, show: true },
  { to: '/manage', label: 'Theo dõi', icon: Radar, show: true },
  { to: '/manage/exams', label: 'Kiểm tra', icon: ClipboardCheck, show: true },
  { to: '/manage/accounts', label: role.value === 'platoon' ? 'Tài khoản' : 'Đơn vị & tài khoản', icon: Users, show: true },
  { to: '/manage/leaderboard', label: 'Xếp hạng', icon: Trophy, show: true },
  { to: '/manage/audit', label: 'Nhật ký', icon: History, show: true },
].filter(l => l.show))
const isActive = (to: string) => to === '/manage' ? route.path === '/manage' || route.path.startsWith('/manage/student') : route.path.startsWith(to)
</script>

<template>
  <div v-if="allowed" class="flex flex-col gap-5">
    <LayoutPageHead eyebrow="QUẢN LÝ HUẤN LUYỆN" :settings="false" :title="title" :desc="desc || `${ROLE_LABEL[role!]} · ${auth.profile.value?.full_name || auth.profile.value?.username}`">
      <div class="manage-actions"><slot name="actions" /></div>
    </LayoutPageHead>
    <nav class="flex flex-wrap gap-1 rounded-xl border bg-card p-1 md:hidden" aria-label="Quản lý">
      <NuxtLink v-for="l in links" :key="l.to" :to="l.to" :aria-current="isActive(l.to) ? 'page' : undefined"
        class="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-medium no-underline transition-colors"
        :class="isActive(l.to) ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'">
        <component :is="l.icon" class="size-4" />{{ l.label }}
      </NuxtLink>
    </nav>
    <slot />
  </div>
  <div v-else class="py-20 text-center text-sm text-muted-foreground">Đang kiểm tra quyền truy cập…</div>
</template>
