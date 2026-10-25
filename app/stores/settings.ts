import { defineStore } from 'pinia'
import type { Goals, Preset, Settings } from '~/types'

/** Giá trị gốc của cài đặt chung. Khi thêm khóa mới chỉ cần thêm vào đây: dữ liệu cũ tự nhận giá trị mặc định. */
export const FACTORY: Settings = {
  gpm: 3, tone: 1000, vol: 60, rise: 5, pitchJitter: 0, distortion: 0, charSpace: 1, wordSpace: 1,
  profile: 'clean', noise: 'white', noiseVol: 30, randomize: true, abbrev: false,
  header: true, hideAnswerByDefault: true,
}
export const GOALS_DEFAULT: Goals = { cpm: 75, acc: 90, minutes: 10 }
export const BUILTIN_PRESETS: Preset[] = [
  { id: 'b:std', name: 'VTĐ tiêu chuẩn', builtin: true, s: { gpm: 15, tone: 700, vol: 60, rise: 5, charSpace: 1, wordSpace: 1, profile: 'light', noiseVol: 15, randomize: true } },
  { id: 'b:newbie', name: 'Người mới (giãn cách ×4)', builtin: true, s: { gpm: 3, tone: 1000, vol: 60, charSpace: 4, wordSpace: 4, profile: 'clean' } },
  { id: 'b:field', name: 'Thực chiến (ngẫu nhiên hoàn cảnh)', builtin: true, s: { gpm: 15, tone: 650, vol: 60, charSpace: 1, wordSpace: 1, profile: 'mixed', noiseVol: 30, randomize: true, pitchJitter: 40 } },
]
const KEYS = Object.keys(FACTORY) as (keyof Settings)[]
const PRESET_KEYS = KEYS.filter(k => k !== 'header' && k !== 'hideAnswerByDefault')

/** Chuẩn hóa dữ liệu đã lưu (kể cả dữ liệu cũ chưa có khóa profile). */
export function normalizeSettings(x: Partial<Settings> | null | undefined): Settings {
  const o: Settings = { ...FACTORY, ...(x || {}) }
  if (x && x.profile === undefined) o.profile = x.noise && (x.noise as string) !== 'none' ? 'custom' : 'clean'
  if ((o.noise as string) === 'none') o.noise = 'white'
  return o
}
export const sameSettings = (a: Settings, b: Settings): boolean => KEYS.every(k => a[k] === b[k])

/** Cài đặt chung: tốc độ, âm thanh, nhiễu… dùng cho mọi mục; kèm bộ mặc định, cấu hình đã lưu và mục tiêu. */
export const useSettingsStore = defineStore('settings', () => {
  const live = useSyncedRecord<Partial<Settings> | null>('settings', 'pref', null)
  const defRaw = useSyncedRecord<Partial<Settings> | null>('settings-default', 'pref', null)
  const presets = useSyncedRecord<Preset[]>('presets', 'pref', [])
  const goalsRaw = useSyncedRecord<Partial<Goals> | null>('goals', 'pref', null)
  const dialogOpen = ref(false)

  const s = computed(() => normalizeSettings(live.value))
  const def = computed(() => normalizeSettings(defRaw.value))
  const goals = computed<Goals>(() => ({ ...GOALS_DEFAULT, ...(goalsRaw.value || {}) }))
  const allPresets = computed<Preset[]>(() => [...BUILTIN_PRESETS, ...presets.value])
  const isDefault = computed(() => sameSettings(s.value, def.value))

  function set(patch: Partial<Settings>) { live.value = normalizeSettings({ ...s.value, ...patch }) }
  function setGoals(g: Partial<Goals>) { goalsRaw.value = { ...goals.value, ...g } }
  const saveDefault = () => { defRaw.value = { ...s.value } }
  const applyDefault = () => { live.value = { ...def.value } }
  const resetFactory = () => { live.value = { ...FACTORY }; defRaw.value = { ...FACTORY } }
  const applyPreset = (p: Preset) => set(p.s)
  function savePreset(name: string) {
    presets.value = [...presets.value, { id: 'u:' + Date.now().toString(36), name, s: Object.fromEntries(PRESET_KEYS.map(k => [k, s.value[k]])) as Partial<Settings> }]
  }
  const deletePreset = (id: string) => { presets.value = presets.value.filter(p => p.id !== id) }

  return { s, def, goals, presets, allPresets, isDefault, dialogOpen, set, setGoals, saveDefault, applyDefault, resetFactory, applyPreset, savePreset, deletePreset }
})
