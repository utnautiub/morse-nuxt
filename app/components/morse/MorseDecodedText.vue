<script setup lang="ts">
import { Check, Copy } from '@lucide/vue'
import type { KeyingAnalysis } from '~/utils/morse'

/** Nội dung đọc được, mỗi chữ là một ô: chữ có lỗi tô đỏ, chữ không giải mã được hiện “?”. Bấm một chữ để nghe lại đúng chỗ đó. */
const props = defineProps<{ analysis: KeyingAnalysis; seekable?: boolean }>()
const emit = defineEmits<{ seek: [ms: number] }>()

const copied = ref(false)
/** Chia các chữ thành từ theo đúng bản giải mã (mỗi chữ góp đúng một ký tự). */
const words = computed(() => {
  const lens = props.analysis.decoded.split(' ').map(w => w.length)
  let at = 0
  return lens.map((n) => { const chunk = props.analysis.chars.slice(at, at + n); at += n; return chunk })
})
const dots = (pattern: string): string => pattern.replace(/\./g, '·').replace(/-/g, '—')
const bad = computed(() => props.analysis.chars.filter(c => c.flagged || c.ch === '?').length)

async function copy() {
  try { await navigator.clipboard.writeText(props.analysis.decoded); copied.value = true; setTimeout(() => { copied.value = false }, 1600) } catch { /* không có quyền clipboard */ }
}
</script>

<template>
  <section class="rounded-xl border bg-card" data-guide="audio-decoded">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
      <div class="flex items-baseline gap-3">
        <h2 class="text-sm font-semibold">Nội dung đọc được</h2>
        <span class="font-mono text-[10px] text-muted-foreground">{{ analysis.chars.length }} CHỮ · {{ words.length }} TỪ{{ bad ? ` · ${bad} CHỮ CẦN XEM` : '' }}</span>
      </div>
      <button type="button" class="inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition hover:bg-muted" @click="copy"><component :is="copied ? Check : Copy" class="size-3.5" />{{ copied ? 'Đã chép' : 'Chép nội dung' }}</button>
    </div>
    <p v-if="!analysis.chars.length" class="p-4 text-sm text-muted-foreground">Chưa đọc được nội dung nào.</p>
    <div v-else class="flex flex-wrap gap-x-5 gap-y-3 p-4">
      <div v-for="(word, wi) in words" :key="wi" class="flex flex-wrap gap-1">
        <component
          :is="seekable ? 'button' : 'span'"
          v-for="(c, ci) in word" :key="ci"
          :type="seekable ? 'button' : undefined"
          :title="`${dots(c.pattern)}${c.flagged ? ' · có lỗi nhịp' : ''}${seekable ? ' · bấm để nghe' : ''}`"
          class="grid min-w-9 place-items-center rounded-md border px-1.5 py-1 font-mono text-base font-semibold leading-none transition"
          :class="[
            c.ch === '?' ? 'border-amber-500/60 bg-amber-500/15 text-amber-700 dark:text-amber-300' : c.flagged ? 'border-destructive/50 bg-destructive/10 text-destructive' : 'bg-background',
            seekable ? 'cursor-pointer hover:border-foreground/50 hover:bg-muted' : '',
          ]"
          @click="seekable && emit('seek', c.startMs)"
        >
          <span>{{ c.ch }}</span>
          <small class="mt-1 text-[9px] font-normal tracking-wide text-muted-foreground">{{ dots(c.pattern) }}</small>
        </component>
      </div>
    </div>
    <p v-if="bad" class="border-t px-4 py-2.5 text-xs leading-5 text-muted-foreground">Ô đỏ là chữ có lỗi nhịp, ô vàng “?” là tổ hợp không có trong bảng mã (thường do dính hoặc rời).{{ seekable ? ' Bấm vào ô để nghe lại.' : '' }}</p>
  </section>
</template>
