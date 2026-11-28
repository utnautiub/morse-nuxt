<script setup lang="ts">
import { LogIn, ShieldCheck, Trophy, Users } from '@lucide/vue'

useHead({ title: 'Bảng xếp hạng' })
const auth = useAuth()
</script>

<template>
  <div class="flex flex-col gap-6">
    <LayoutPageHead title="Bảng xếp hạng" desc="Thi đua cùng đồng đội theo thời gian luyện, độ chính xác, tốc độ và điểm kiểm tra." />

    <RankBoard v-if="auth.loggedIn.value" />

    <!-- Khách: bảng xếp hạng cần số liệu của nhiều người trên máy chủ → mời đăng nhập -->
    <div v-else-if="auth.ready.value" class="grid gap-5 rounded-2xl border bg-card p-8 max-sm:p-5 lg:grid-cols-[1fr_auto] lg:items-center">
      <div class="flex gap-4">
        <span class="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground"><Trophy class="size-7" /></span>
        <div>
          <h2 class="m-0 text-xl font-semibold tracking-tight">Đăng nhập để xem bảng xếp hạng</h2>
          <p class="mb-0 mt-2 max-w-[62ch] text-sm leading-6 text-muted-foreground">Bảng xếp hạng so sánh số liệu luyện tập đã lưu trên máy chủ, nên cần có tài khoản. Khi chưa đăng nhập, bạn vẫn luyện và xem tiến bộ của riêng mình bình thường.</p>
          <ul class="mb-0 mt-4 flex list-none flex-col gap-2 p-0 text-sm">
            <li class="flex items-start gap-2"><Users class="mt-0.5 size-4 shrink-0 text-primary" /><span><b>Học viên trong đơn vị:</b> xếp hạng cùng trung đội, đại đội.</span></li>
            <li class="flex items-start gap-2"><ShieldCheck class="mt-0.5 size-4 shrink-0 text-primary" /><span><b>Người tự học:</b> bảng "Người tự học", chỉ hiện tên khi bạn đồng ý.</span></li>
          </ul>
        </div>
      </div>
      <div class="flex flex-wrap gap-2 lg:flex-col">
        <NuxtLink to="/login?redirect=/leaderboard" class="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground no-underline hover:opacity-90"><LogIn class="size-4" />Đăng nhập</NuxtLink>
        <NuxtLink to="/login?tab=register&redirect=/leaderboard" class="inline-flex h-10 items-center justify-center rounded-md border px-5 text-sm font-medium no-underline hover:bg-muted">Tạo tài khoản</NuxtLink>
      </div>
    </div>
  </div>
</template>
