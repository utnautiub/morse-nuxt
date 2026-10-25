import { useLocalRef } from '~/composables/useLocalRef'

export const DEMO_AI_MODEL = 'gemini-3.5-flash-lite'
export const DEMO_AI_OUTPUT_TOKENS = 384

export interface AiChatSettings {
  model: string
  apiKey: string
  maxOutputTokens: number
}

/** Stable text models offered by the Gemini Developer API. Model IDs remain editable through this list. */
export const AI_CHAT_MODELS = [
  { value: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite · Rẻ, nhanh' },
  { value: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash · Cân bằng' },
  { value: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash · Năng lực cao' },
  { value: 'gemini-4-argon', label: 'Gemini 4 Argon · Suy luận mạnh' },
  { value: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite · Tiết kiệm' },
] as const

export const AI_CHAT_OUTPUT_OPTIONS = [
  { value: 256, label: '256 token · Rất gọn' },
  { value: 512, label: '512 token · Ngắn' },
  { value: 1024, label: '1.024 token · Vừa' },
  { value: 2048, label: '2.048 token · Dài' },
  { value: 4096, label: '4.096 token · Rất dài' },
  { value: 8192, label: '8.192 token · Tối đa trong cài đặt' },
] as const

export const DEFAULT_AI_CHAT_SETTINGS: AiChatSettings = {
  model: DEMO_AI_MODEL,
  apiKey: '',
  maxOutputTokens: 1024,
}

/** Cấu hình riêng của trình duyệt; không đi qua IndexedDB đồng bộ hoặc tài khoản. */
export function useAiChatSettings() {
  const settings = useLocalRef<AiChatSettings>('ai-chat-settings', { ...DEFAULT_AI_CHAT_SETTINGS })

  watch(settings, (value) => {
    if (!value || typeof value !== 'object') {
      settings.value = { ...DEFAULT_AI_CHAT_SETTINGS }
      return
    }
    if (!AI_CHAT_MODELS.some(model => model.value === value.model)) value.model = DEFAULT_AI_CHAT_SETTINGS.model
    if (!AI_CHAT_OUTPUT_OPTIONS.some(option => option.value === Number(value.maxOutputTokens))) value.maxOutputTokens = DEFAULT_AI_CHAT_SETTINGS.maxOutputTokens
    if (typeof value.apiKey !== 'string') value.apiKey = ''
  }, { deep: true, immediate: true })

  return settings
}
