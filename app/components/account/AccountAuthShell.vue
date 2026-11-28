<script setup lang="ts">
import { ChartLine, ClipboardCheck, CloudUpload, ShieldCheck } from '@lucide/vue'

/** Khung chung cho Đăng nhập / Đăng ký / Quên mật khẩu / Đặt mật khẩu mới: cột giới thiệu + cột biểu mẫu (slot). */
// Dòng tín hiệu trang trí: "MORSE" bằng chấm–gạch.
const signal = '-- --- .-. ... .'.split('')
const benefits = [
  { icon: CloudUpload, title: 'Lưu tiến bộ lên máy chủ', desc: 'Đổi máy, cài lại vẫn còn nguyên lịch sử luyện tập.' },
  { icon: ChartLine, title: 'Tổng quan của riêng bạn', desc: 'Chuỗi ngày luyện, độ chính xác, ký tự còn yếu.' },
  { icon: ClipboardCheck, title: 'Nhận bài kiểm tra của đơn vị', desc: 'Cán bộ giao bài, bạn làm ngay, điểm báo về tức thì.' },
]
</script>

<template>
  <div class="mx-auto w-full max-w-5xl py-2 sm:py-6">
    <div class="grid overflow-hidden rounded-2xl border bg-card shadow-sm lg:grid-cols-[1fr_1.05fr]">
      <aside class="relative flex flex-col justify-between gap-10 overflow-hidden bg-primary p-10 text-primary-foreground max-lg:hidden">
        <div class="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-white/10" />
        <div class="pointer-events-none absolute -bottom-32 -left-20 size-80 rounded-full bg-black/10" />
        <div class="relative">
          <div class="flex items-center gap-3">
            <span class="grid size-11 place-items-center rounded-xl bg-white/95 shadow-sm"><img src="/icons/morse-logo.png" alt="" width="30" height="30" /></span>
            <div class="leading-none"><div class="text-lg font-semibold tracking-tight">Morse</div><div class="mt-1 text-[10px] font-medium tracking-[0.16em] opacity-75">LUYỆN TÍN HIỆU</div></div>
          </div>
          <div class="mt-12 flex items-center gap-1.5" aria-hidden="true">
            <template v-for="(c, i) in signal" :key="i">
              <span v-if="c === '.'" class="size-2.5 rounded-full bg-white/90" />
              <span v-else-if="c === '-'" class="h-2.5 w-7 rounded-full bg-white/90" />
              <span v-else class="w-3" />
            </template>
          </div>
          <h2 class="mt-5 text-3xl font-semibold leading-tight tracking-[-0.04em]">Luyện mỗi ngày,<br>thấy rõ mình tiến bộ.</h2>
        </div>
        <ul class="relative m-0 flex list-none flex-col gap-5 p-0">
          <li v-for="b in benefits" :key="b.title" class="flex gap-3.5">
            <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-white/15"><component :is="b.icon" class="size-4.5" /></span>
            <div><div class="text-sm font-semibold">{{ b.title }}</div><div class="mt-0.5 text-[13px] leading-5 opacity-80">{{ b.desc }}</div></div>
          </li>
        </ul>
        <p class="relative m-0 flex items-center gap-2 text-xs opacity-75"><ShieldCheck class="size-4" />Không đăng nhập vẫn luyện được; dữ liệu khi đó chỉ nằm trên máy này.</p>
      </aside>

      <section class="flex min-h-[560px] flex-col p-10 max-sm:min-h-0 max-sm:p-6">
        <div class="mb-6 flex items-center gap-3 lg:hidden">
          <span class="grid size-10 place-items-center rounded-xl border bg-card"><img src="/icons/morse-logo.png" alt="" width="26" height="26" /></span>
          <div class="leading-none"><div class="font-semibold">Morse</div><div class="mt-1 text-[10px] tracking-[0.14em] text-muted-foreground">LUYỆN TÍN HIỆU</div></div>
        </div>
        <slot />
      </section>
    </div>
  </div>
</template>
