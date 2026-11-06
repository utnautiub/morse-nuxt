<script setup lang="ts">
import { Lightbulb, Settings2, Sparkles } from '@lucide/vue'
import { useAiChatSettings } from '~/composables/useAiChatSettings'
import { requestPersonalKeying } from '~/utils/gemini-personal'
import { localKeyingAdvice, summarizeKeying, type KeyingSource } from '~/utils/keying-coach'
import type { KeyingAnalysis } from '~/utils/morse'

/** Lời khuyên ngoại tuyến (luôn có) và nhận xét của AI (tùy chọn, chỉ gửi bản tóm tắt số liệu sau khi người dùng đồng ý). */
const props = defineProps<{ analysis: KeyingAnalysis; source: KeyingSource }>()

const aiConsent = useAiConsent()
const aiSettings = useAiChatSettings()
const dialog = useSystemDialog()
const history = useKeyingHistoryStore()

const tips = computed(() => localKeyingAdvice(props.analysis))
const busy = ref(false)
const aiText = ref('')
const notice = ref('')
watch(() => props.analysis, () => { aiText.value = ''; notice.value = '' })

function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object') {
    const e = error as { statusMessage?: string; message?: string; data?: { statusMessage?: string } }
    const message = e.data?.statusMessage || e.statusMessage || e.message
    if (message && message !== 'Fetch failed') return message
  }
  return fallback
}

async function ensureConsent(): Promise<boolean> {
  await aiConsent.load()
  if (aiConsent.enabled.value) return true
  const accepted = await dialog.confirm({
    title: 'Cho phép gửi dữ liệu tóm tắt sang AI?',
    description: 'Để AI nhận xét, ứng dụng chỉ gửi bản tóm tắt số liệu của bài phát (tốc độ, tỷ lệ tà/tích, số lỗi theo loại, vài vị trí lỗi và vài điểm gần nhất). Không gửi âm thanh, tên tệp, văn bản bạn nhập hay thông tin nhận dạng. Quyền này lưu trên thiết bị và có thể tắt trong Cài đặt.',
    confirmText: 'Đồng ý và tiếp tục',
    cancelText: 'Để sau',
  })
  if (!accepted) { notice.value = 'Chưa gửi dữ liệu nào. Bạn vẫn dùng được lời khuyên ngoại tuyến.'; return false }
  aiConsent.setEnabled(true)
  return true
}

async function askAi() {
  if (props.analysis.score === null || busy.value) return
  if (!(await ensureConsent())) return
  busy.value = true
  aiText.value = ''
  notice.value = ''
  try {
    const summary = summarizeKeying(props.analysis, props.source, history.recentScores(5))
    const personalKey = aiSettings.value.apiKey.trim()
    const response = personalKey
      ? await requestPersonalKeying({ apiKey: personalKey, model: aiSettings.value.model, maxOutputTokens: aiSettings.value.maxOutputTokens, summary: summary as unknown as Record<string, unknown> })
      : await $fetch<{ text: string; model?: string }>('/api/ai/keying', { method: 'POST', body: { summary, consent: true } })
    aiText.value = response.text
    notice.value = personalKey
      ? `Nhận xét do ${response.model} tạo; key cá nhân không đi qua máy chủ ứng dụng.`
      : `Đã dùng lượt demo của chức năng nhận xét nhịp phát (${response.model || 'model mặc định của website'}). Muốn dùng thêm, hãy nhập API key cá nhân trong Cài đặt.`
  } catch (error: unknown) {
    notice.value = `${errorMessage(error, 'Chưa gọi được Gemini.')} Lời khuyên ngoại tuyến vẫn dùng được.`
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="rounded-lg border bg-card" data-guide="keying-coach">
    <div class="flex items-center gap-2 border-b px-4 py-3">
      <Lightbulb class="size-4" />
      <h2 class="text-sm font-semibold">Gợi ý luyện tập</h2>
      <span class="ml-auto font-mono text-[10px] text-muted-foreground">NGOẠI TUYẾN</span>
    </div>
    <ul class="space-y-2 px-4 py-3 text-sm leading-6">
      <li v-for="(tip, k) in tips" :key="k" class="flex gap-2"><span class="mt-2 size-1.5 shrink-0 rounded-full bg-foreground/50" aria-hidden="true" /><span>{{ tip }}</span></li>
    </ul>

    <div class="border-t px-4 py-3">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="max-w-xl text-xs leading-5 text-muted-foreground">
          {{ aiConsent.enabled.value ? 'Quyền chia sẻ AI đang bật.' : 'Quyền chia sẻ AI đang tắt; chưa có dữ liệu nào được gửi.' }}
          Chỉ gửi bản tóm tắt số liệu, không gửi âm thanh hay văn bản.
        </p>
        <div class="flex flex-wrap gap-2">
          <NuxtLink :to="{ path: '/settings', query: { focus: 'ai-consent' } }" class="inline-flex min-h-9 items-center gap-2 rounded-lg border bg-background px-3 py-1.5 text-xs font-medium no-underline hover:bg-muted"><Settings2 class="size-3.5" />Quyền AI</NuxtLink>
          <Button size="sm" :disabled="busy || analysis.score === null" @click="askAi"><Sparkles /> {{ busy ? 'Đang nhờ AI…' : 'Nhờ AI nhận xét' }}</Button>
        </div>
      </div>
      <p v-if="aiText" class="mt-3 whitespace-pre-line rounded-md border bg-muted/40 p-3 text-sm leading-6">{{ aiText }}</p>
      <p v-if="notice" class="mt-2 text-xs leading-5 text-muted-foreground" role="status">{{ notice }}</p>
    </div>
  </div>
</template>
