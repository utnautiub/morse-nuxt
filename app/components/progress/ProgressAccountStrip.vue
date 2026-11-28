<script setup lang="ts">
import { ArrowRight, Cloud, CloudOff, HardDrive, LogIn } from '@lucide/vue'
import { ROLE_LABEL } from '~/types/account'

/**
 * Đầu trang Tiến bộ: đã đăng nhập → ai đang xem + trạng thái đồng bộ;
 * chưa đăng nhập → số liệu vẫn đầy đủ (lưu trên máy), kèm lời mời đăng nhập để lưu lên máy chủ.
 */
const auth = useAuth()
const sync = useSyncStatus()
const p = computed(() => auth.profile.value)
const synced = computed(() => ['ok', 'idle', 'syncing'].includes(sync.value.state))
const syncLabel = computed(() => ({ off: 'Chưa bật đồng bộ', idle: 'Sẵn sàng đồng bộ', offline: 'Mất mạng, sẽ gửi sau', syncing: 'Đang đồng bộ…', ok: 'Đã đồng bộ lên máy chủ', error: 'Lỗi đồng bộ' })[sync.value.state])
</script>

<template>
  <NuxtLink v-if="auth.loggedIn.value && p" to="/account" class="group flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4 text-foreground no-underline transition-colors hover:border-primary/40">
    <AccountAvatar class="size-12" />
    <div class="min-w-0 flex-1">
      <div class="truncate font-semibold">{{ p.full_name || p.username }}</div>
      <div class="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
        <span>{{ ROLE_LABEL[p.role] }}<template v-if="p.unit_id"> · {{ auth.unitName(p.unit_id) }}</template></span>
        <span class="inline-flex items-center gap-1"><component :is="synced ? Cloud : CloudOff" class="size-3.5" :class="synced ? 'text-emerald-600' : 'text-amber-600'" />{{ syncLabel }}<template v-if="sync.pending"> · {{ sync.pending }} chờ gửi</template></span>
      </div>
    </div>
    <span class="inline-flex items-center gap-1 text-xs font-medium text-primary">Hồ sơ & bài kiểm tra<ArrowRight class="size-3.5 transition-transform group-hover:translate-x-0.5" /></span>
  </NuxtLink>

  <div v-else-if="auth.enabled && auth.ready.value" class="flex flex-wrap items-center gap-4 rounded-xl border border-dashed bg-card p-4">
    <span class="grid size-11 place-items-center rounded-xl bg-muted text-muted-foreground"><HardDrive class="size-5" /></span>
    <div class="min-w-0 flex-1 text-sm">
      <div class="font-semibold">Số liệu đang chỉ lưu trên máy này</div>
      <div class="mt-0.5 text-xs leading-5 text-muted-foreground">Đăng nhập để lưu tiến bộ lên máy chủ, dùng được trên nhiều thiết bị và nhận bài kiểm tra của đơn vị. Dữ liệu hiện có sẽ được đưa vào tài khoản.</div>
    </div>
    <div class="flex gap-2">
      <NuxtLink to="/login?redirect=/progress" class="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground no-underline hover:opacity-90"><LogIn class="size-4" />Đăng nhập</NuxtLink>
      <NuxtLink to="/login?tab=register&redirect=/progress" class="inline-flex h-9 items-center rounded-md border px-3.5 text-xs font-medium no-underline hover:bg-muted">Đăng ký</NuxtLink>
    </div>
  </div>
</template>
