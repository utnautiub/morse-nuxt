<script setup lang="ts">
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from '@lucide/vue'
import type { ToastItem, ToastKind } from '~/composables/useToast'

/** Khu hiển thị thông báo chung (đặt một lần trong layout). */
const { items, dismiss, pause, resume } = useToast()

const STYLE: Record<ToastKind, { icon: typeof Info; title: string; ring: string; chip: string; bar: string }> = {
  ok: { icon: CircleCheck, title: 'Thành công', ring: 'border-emerald-500/35', chip: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400', bar: 'bg-emerald-500' },
  error: { icon: CircleAlert, title: 'Có lỗi', ring: 'border-red-500/40', chip: 'bg-red-500/12 text-red-600 dark:text-red-400', bar: 'bg-red-500' },
  warn: { icon: TriangleAlert, title: 'Lưu ý', ring: 'border-amber-500/45', chip: 'bg-amber-400/18 text-amber-600 dark:text-amber-400', bar: 'bg-amber-400' },
  info: { icon: Info, title: 'Thông báo', ring: 'border-sky-500/35', chip: 'bg-sky-500/12 text-sky-600 dark:text-sky-400', bar: 'bg-sky-500' },
}
function runAction(t: ToastItem) { t.action?.run(); dismiss(t.id) }
</script>

<template>
  <div class="pointer-events-none fixed right-4 top-[84px] z-[90] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2.5 max-lg:top-[72px] max-sm:left-3 max-sm:right-3 max-sm:w-auto"
    role="region" aria-label="Thông báo" aria-live="polite">
    <TransitionGroup name="toast">
      <div v-for="t in items" :key="t.id" :role="t.kind === 'error' ? 'alert' : 'status'"
        class="toast-card pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-xl border bg-card/95 py-3 pl-3 pr-9 text-foreground shadow-[0_10px_30px_-12px_rgb(0_0_0/0.35)] backdrop-blur-md"
        :class="STYLE[t.kind].ring" @mouseenter="pause(t.id)" @mouseleave="resume(t.id)" @focusin="pause(t.id)" @focusout="resume(t.id)">
        <span class="grid size-8 shrink-0 place-items-center rounded-full" :class="STYLE[t.kind].chip"><component :is="STYLE[t.kind].icon" class="size-[18px]" /></span>
        <div class="min-w-0 flex-1 pt-px">
          <div class="text-[13px] font-semibold leading-5">{{ t.title || STYLE[t.kind].title }}</div>
          <div class="whitespace-pre-line break-words text-[13px] leading-5 text-muted-foreground">{{ t.msg }}</div>
          <button v-if="t.action" type="button" class="mt-1.5 text-xs font-semibold text-primary hover:underline" @click="runAction(t)">{{ t.action.label }}</button>
        </div>
        <button type="button" class="absolute right-2 top-2 grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" aria-label="Đóng thông báo" @click="dismiss(t.id)"><X class="size-3.5" /></button>
        <!-- Thanh thời gian còn lại (dừng khi rê chuột) -->
        <span class="toast-bar absolute bottom-0 left-0 h-[3px] opacity-70" :class="STYLE[t.kind].bar"
          :style="{ animationDuration: `${t.duration}ms`, animationPlayState: t.paused ? 'paused' : 'running' }" />
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-bar { width: 100%; transform-origin: left; animation-name: toast-countdown; animation-timing-function: linear; animation-fill-mode: forwards; }
@keyframes toast-countdown { from { transform: scaleX(1); } to { transform: scaleX(0); } }

.toast-enter-active { transition: opacity .22s ease, transform .28s cubic-bezier(.2, .9, .3, 1.2); }
.toast-leave-active { transition: opacity .18s ease, transform .18s ease; position: absolute; width: 100%; }
.toast-move { transition: transform .25s ease; }
.toast-enter-from { opacity: 0; transform: translateX(24px) scale(.97); }
.toast-leave-to { opacity: 0; transform: translateX(24px); }
@media (max-width: 639px) {
  .toast-enter-from, .toast-leave-to { transform: translateY(-12px); }
}
@media (prefers-reduced-motion: reduce) {
  .toast-enter-active, .toast-leave-active, .toast-move { transition: opacity .15s; }
  .toast-enter-from, .toast-leave-to { transform: none; }
}
</style>
