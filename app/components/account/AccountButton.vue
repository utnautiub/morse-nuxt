<script setup lang="ts">
import { LayoutDashboard, LogIn } from '@lucide/vue'

/** Nút tài khoản trên thanh trên cùng: Đăng nhập / tên người dùng; cán bộ có thêm lối vào trang quản lý. */
const props = defineProps<{ compact?: boolean }>()
const auth = useAuth()
const assignments = useExamAssignments()
const name = computed(() => {
  const p = auth.profile.value
  if (!p) return ''
  const parts = (p.full_name || p.username).trim().split(/\s+/)
  return parts[parts.length - 1] || p.username
})
const pendingCount = computed(() => assignments.pending.value.length)
</script>

<template>
  <!-- Luôn hiện để người dùng biết có tài khoản; trang /login tự báo nếu máy chủ chưa cấu hình Supabase. -->
  <NuxtLink v-if="!auth.loggedIn.value" to="/login" class="header-action header-action--wide border no-underline" title="Đăng nhập">
    <LogIn class="size-4" /><span :class="props.compact ? 'sr-only' : 'max-sm:hidden'">Đăng nhập</span>
  </NuxtLink>
  <template v-else>
    <!-- Màn hình rộng đã có menu quản lý trên thanh trên cùng; nút này cho điện thoại/máy tính bảng. -->
    <NuxtLink v-if="auth.isManager.value && !auth.profile.value?.must_change_password" to="/manage" class="header-action header-action--wide border no-underline md:hidden" title="Trang quản lý">
      <LayoutDashboard class="size-4" /><span class="max-md:hidden">Quản lý</span>
    </NuxtLink>
    <NuxtLink to="/account" class="account-chip header-action header-action--wide relative border no-underline" :class="{ 'is-icon': props.compact }" :title="`Tài khoản: ${auth.profile.value?.full_name || auth.profile.value?.username}`">
      <AccountAvatar class="account-chip-avatar size-6" /><span class="max-w-[90px] truncate" :class="props.compact ? 'sr-only' : 'max-sm:hidden'">{{ name }}</span>
      <span v-if="pendingCount" class="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground" :title="`${pendingCount} bài kiểm tra chưa làm`">{{ pendingCount }}</span>
    </NuxtLink>
  </template>
</template>
