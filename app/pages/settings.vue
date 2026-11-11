<script setup lang="ts">
import { ExternalLink, Eye, EyeOff, KeyRound, Trash2 } from '@lucide/vue'
import { buildTimeline } from '~/utils/morse'
import { toPlayOpts, toTimingOpts } from '~/utils/audio'
import { AI_CHAT_MODELS, AI_CHAT_OUTPUT_OPTIONS, useAiChatSettings } from '~/composables/useAiChatSettings'

useHead({ title: 'Cài đặt' })
const route = useRoute()
const settings = useSettingsStore()
const aiConsentTarget = ref<HTMLElement | null>(null)
const aiChatTarget = ref<HTMLElement | null>(null)
const aiConsentHighlight = ref(false)
const aiChatHighlight = ref(false)
const aiChatSettings = useAiChatSettings()
const hasPersonalApiKey = computed(() => Boolean(aiChatSettings.value.apiKey.trim()))
const showApiKey = ref(false)
let aiFocusTimer: ReturnType<typeof setTimeout> | undefined
let aiHighlightTimer: ReturnType<typeof setTimeout> | undefined

function focusAiSetting() {
  if (!import.meta.client) return
  const focus = String(route.query.focus || '')
  if (focus !== 'ai-consent' && focus !== 'ai-chat') return
  void nextTick().then(() => nextTick()).then(() => {
    requestAnimationFrame(() => {
      const target = focus === 'ai-chat' ? aiChatTarget.value : aiConsentTarget.value
      if (!target) return
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      window.scrollTo({
        top: Math.max(0, window.scrollY + target.getBoundingClientRect().top - 96),
        behavior: reducedMotion ? 'auto' : 'smooth',
      })
      aiConsentHighlight.value = focus === 'ai-consent'
      aiChatHighlight.value = focus === 'ai-chat'
      if (aiFocusTimer) clearTimeout(aiFocusTimer)
      aiFocusTimer = setTimeout(() => {
        const control = focus === 'ai-chat'
          ? target.querySelector<HTMLInputElement>('#ai-chat-api-key')
          : target.querySelector<HTMLElement>('[role="switch"]')
        control?.focus({ preventScroll: true })
      }, reducedMotion ? 0 : 300)
      if (aiHighlightTimer) clearTimeout(aiHighlightTimer)
      aiHighlightTimer = setTimeout(() => {
        aiConsentHighlight.value = false
        aiChatHighlight.value = false
      }, 4200)
    })
  })
}
watch(() => route.query.focus, focusAiSetting, { flush: 'post' })
onMounted(focusAiSetting)
onBeforeUnmount(() => {
  if (aiFocusTimer) clearTimeout(aiFocusTimer)
  if (aiHighlightTimer) clearTimeout(aiHighlightTimer)
})
function clearAiApiKey() {
  aiChatSettings.value.apiKey = ''
  showApiKey.value = false
}
const player = useMorsePlayer()
const demo = () => player.play(buildTimeline('CQ CQ DE MORSE K', toTimingOpts(settings.s)), toPlayOpts(settings.s))
</script>

<template>
  <div class="flex flex-col gap-6" data-guide="page-root">
    <div data-guide="settings-intro"><LayoutPageHead title="Cài đặt" desc="Âm thanh chuẩn, hoàn cảnh thu thực chiến, đồng bộ và cài ứng dụng." /></div>
    <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div class="flex min-w-0 flex-col gap-5">
        <Card data-guide="settings-audio">
          <CardHeader><CardTitle>Tốc độ và âm thanh</CardTitle><CardDescription>Áp dụng cho mọi mục luyện tập.</CardDescription></CardHeader>
          <CardContent class="flex flex-col gap-4">
            <SettingsSpeedField />
            <SettingsSoundFields full />
            <SwitchRow label="Phát đầu bản điện" hint="Thêm dấu mở đầu và kết thúc vào tín hiệu phát." :model-value="settings.s.header" @update:model-value="settings.set({ header: $event })" />
            <SwitchRow label="Ẩn bản điện khi bắt đầu phát" hint="Ẩn cả băng ký hiệu lẫn nội dung đáp án khi bắt đầu bài luyện." :model-value="settings.s.hideAnswerByDefault" @update:model-value="settings.set({ hideAnswerByDefault: $event })" />
            <SwitchRow label="Phát số tắt" hint="Áp dụng cho các mục có phát chữ số; có thể bật/tắt riêng trước khi bắt đầu thi." :model-value="settings.s.abbrev" @update:model-value="settings.set({ abbrev: $event })" />
          </CardContent>
        </Card>
        <Card data-guide="settings-ai">
          <CardHeader>
            <CardTitle>Cấu hình AI</CardTitle>
            <CardDescription>Cấu hình này áp dụng cho chatbot, giải thích lỗi và cá nhân hóa kế hoạch. AI demo dùng được nhiều lần, có giới hạn tốc độ chung; API key cá nhân cho phép tự chọn model.</CardDescription>
          </CardHeader>
          <CardContent>
            <div
              data-guide="settings-ai-inner"
              id="ai-chat-settings"
              ref="aiChatTarget"
              tabindex="-1"
              class="ai-chat-focus-target"
              :class="{ 'is-highlighted': aiChatHighlight }"
              aria-label="Cài đặt chatbot AI"
            >
              <div class="flex flex-col gap-4">
                <div class="grid gap-4 sm:grid-cols-2">
                  <div class="min-w-0">
                    <label for="ai-chat-model" class="mb-1.5 block text-sm font-medium">Mô hình AI cá nhân</label>
                    <select id="ai-chat-model" v-model="aiChatSettings.model" :disabled="!hasPersonalApiKey" class="min-h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60">
                      <option v-for="model in AI_CHAT_MODELS" :key="model.value" :value="model.value">{{ model.label }}</option>
                    </select>
                  </div>
                  <div class="min-w-0">
                    <label for="ai-chat-max-output" class="mb-1.5 block text-sm font-medium">Tối đa đầu ra · key cá nhân</label>
                    <select id="ai-chat-max-output" v-model.number="aiChatSettings.maxOutputTokens" :disabled="!hasPersonalApiKey" class="min-h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60">
                      <option v-for="option in AI_CHAT_OUTPUT_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
                    </select>
                  </div>
                </div>
                <div>
                  <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label for="ai-chat-api-key" class="block text-sm font-medium">Gemini API key</label>
                    <div class="flex flex-wrap items-center gap-3"><a href="https://ai.google.dev/gemini-api/docs/api-key" target="_blank" rel="noopener noreferrer" class="text-xs font-medium text-primary underline-offset-2 hover:underline">Hướng dẫn lấy key</a><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-2 hover:underline">Tạo API key <ExternalLink class="size-3" /></a></div>
                  </div>
                  <div class="flex gap-2">
                    <input
                      id="ai-chat-api-key"
                      v-model="aiChatSettings.apiKey"
                      :type="showApiKey ? 'text' : 'password'"
                      maxlength="300"
                      autocomplete="off"
                      autocapitalize="off"
                      spellcheck="false"
                      class="min-h-11 min-w-0 flex-1 rounded-lg border bg-background px-3 font-mono text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                      placeholder="Dán API key của bạn vào đây"
                    />
                    <button type="button" class="grid size-11 shrink-0 place-items-center rounded-lg border hover:bg-muted" :aria-label="showApiKey ? 'Ẩn API key' : 'Hiện API key'" :title="showApiKey ? 'Ẩn API key' : 'Hiện API key'" @click="showApiKey = !showApiKey">
                      <EyeOff v-if="showApiKey" class="size-4" />
                      <Eye v-else class="size-4" />
                    </button>
                    <button v-if="aiChatSettings.apiKey" type="button" class="grid size-11 shrink-0 place-items-center rounded-lg border text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Xóa API key đã lưu" title="Xóa API key" @click="clearAiApiKey"><Trash2 class="size-4" /></button>
                  </div>
                  <p class="mt-2 text-xs leading-5 text-muted-foreground"><KeyRound class="mr-1 inline size-3.5 align-[-2px]" />Key cá nhân được lưu trong localStorage của trình duyệt và gửi trực tiếp tới Google cho cả chatbot, giải thích lỗi và tạo kế hoạch; không gửi qua máy chủ của ứng dụng. Không dùng trên máy công cộng. Nên đặt quota và giới hạn HTTP referrer cho key.</p>
                </div>
                <div class="rounded-lg border p-3 text-xs leading-5" :class="hasPersonalApiKey ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-primary/25 bg-primary/[.035]'">
                  <b class="font-medium text-foreground">{{ hasPersonalApiKey ? 'Đang dùng API key cá nhân' : 'Đang dùng chế độ demo của website' }}</b>
                  <p v-if="hasPersonalApiKey" class="mt-1 text-muted-foreground">Bạn có thể chọn model và giới hạn đầu ra ở trên. Số lượt dùng do quota của Google trên key cá nhân quyết định; ứng dụng không áp hạn mức demo.</p>
                  <p v-else class="mt-1 text-muted-foreground">Không cần nhập key để thử: website dùng model Gemini 3.5 Flash-Lite và cho một lượt hỏi ở mỗi chức năng trong phiên hiện tại (giải thích lỗi, kế hoạch, chatbot). Model và độ dài đầu ra do website cố định; hãy thêm key cá nhân để chọn model và tiếp tục dùng.</p>
                  <p class="mt-2 text-muted-foreground">Phản hồi chatbot hiển thị dần theo streaming. Bài luyện Morse tự chấm vẫn hoạt động offline, không cần AI.</p>
                </div>
              </div>
            </div>
            <Separator class="my-3" />
            <div
              data-guide="settings-consent"
              id="ai-sharing-consent"
              ref="aiConsentTarget"
              tabindex="-1"
              class="ai-consent-focus-target"
              :class="{ 'is-highlighted': aiConsentHighlight }"
              aria-label="Cài đặt quyền chia sẻ AI"
            >
              <SettingsAiConsentRow />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader class="flex-row flex-wrap items-start justify-between gap-4">
            <div><CardTitle>Hoàn cảnh thu thực chiến</CardTitle><CardDescription>Suy giảm tín hiệu, nhiễu điện đài (QRM/QRN), tín hiệu yếu và lệch cao độ… được tạo ngẫu nhiên mỗi lần phát.</CardDescription></div>
            <MorseTransportControls :state="player.playing.value ? 'playing' : 'idle'" size="sm" start-label="Nghe thử" stop-label="Dừng phát" @start="demo" @stop="player.stop()" />
          </CardHeader>
          <CardContent><SettingsNoiseFields /></CardContent>
        </Card>
      </div>
      <div class="flex min-w-0 flex-col gap-5">
        <SettingsAppearanceCard />
        <SettingsPresetsCard />
        <SettingsNamesCard />
        <SettingsSyncCard />
        <SettingsAppCard />
      </div>
    </div>
  </div>
</template>
