// Hồ sơ hoàn cảnh thu thực chiến. Mọi tham số được ngẫu nhiên hóa mỗi lần phát để không học thuộc một bài cố định.
import type { Env, NoiseKind, ProfileId } from '../../types'

export const PROFILES: { id: ProfileId; label: string }[] = [
  { id: 'clean', label: 'Trong phòng (tín hiệu sạch)' },
  { id: 'light', label: 'Nhiễu nhẹ' },
  { id: 'medium', label: 'Nhiễu vừa' },
  { id: 'heavy', label: 'Nhiễu mạnh' },
  { id: 'fading', label: 'Fading (tín hiệu lên xuống)' },
  { id: 'weak', label: 'Tín hiệu yếu' },
  { id: 'drift', label: 'CW lệch cao độ' },
  { id: 'qrm', label: 'QRM (nhiễu từ tín hiệu khác)' },
  { id: 'qrn', label: 'QRN (nhiễu tự nhiên, lẹt xẹt)' },
  { id: 'nearfar', label: 'Tín hiệu lúc gần lúc xa' },
  { id: 'mixed', label: 'Ngẫu nhiên hoàn cảnh' },
  { id: 'custom', label: 'Tùy chỉnh (tạp âm / nhiễu thực tế)' },
]

interface Base { noise: number; type?: NoiseKind; fade?: number; fadeRate?: number; sig?: number; drift?: number; qrm?: number; qrn?: number; swell?: number; swellPeriod?: number }
const BASE: Record<string, Base> = {
  clean: { noise: 0 },
  light: { noise: 0.12, type: 'white' },
  medium: { noise: 0.3, type: 'real' },
  heavy: { noise: 0.6, type: 'real' },
  fading: { noise: 0.15, type: 'white', fade: 0.75, fadeRate: 0.35 },
  weak: { noise: 0.3, type: 'white', sig: 0.35 },
  drift: { noise: 0.1, type: 'white', drift: 140 },
  qrm: { noise: 0.1, type: 'white', qrm: 0.6 },
  qrn: { noise: 0.1, type: 'real', qrn: 0.7 },
  nearfar: { noise: 0.15, type: 'white', swell: 0.8, swellPeriod: 22 },
}
const RANDOMS: ProfileId[] = ['light', 'medium', 'heavy', 'fading', 'weak', 'drift', 'qrm', 'qrn', 'nearfar']
const jit = (x: number, r = 0.3) => x * (1 - r + Math.random() * 2 * r)
export const profileLabel = (id: string): string => PROFILES.find(p => p.id === id)?.label ?? id

export interface EnvInput { profile?: ProfileId; noise?: NoiseKind | 'none'; noiseVol?: number; randomize?: boolean }

/** Chuyển cấu hình người dùng thành tham số cụ thể cho MỘT lần phát (noiseVol: 0–1). */
export function resolveEnv(o: EnvInput): Env {
  let id: string = o.profile || 'clean'
  if (id === 'mixed') id = RANDOMS[Math.floor(Math.random() * RANDOMS.length)]!
  if (id === 'custom') {
    const t: NoiseKind = o.noise && o.noise !== 'none' ? o.noise : 'white'
    return { id, type: t, noise: o.noise === 'none' || !o.noise ? 0 : (o.noiseVol ?? 0.3), sig: 1 }
  }
  const b = BASE[id] || BASE.clean!
  const k = (o.noiseVol ?? 0.3) / 0.3          // thanh trượt cường độ: 30% = chuẩn của hồ sơ
  const R = o.randomize !== false
  const e: Env = { id, type: b.type || 'white', noise: Math.min(1.2, (b.noise || 0) * k * (R ? jit(1, 0.35) : 1)), sig: b.sig ?? 1 }
  if (R && b.sig) e.sig = Math.min(1, jit(b.sig, 0.25))
  if (b.fade) { e.fade = Math.min(0.95, b.fade * k * (R ? jit(1, 0.2) : 1)); e.fadeRate = (b.fadeRate || 0.35) * (R ? jit(1, 0.4) : 1) }
  if (b.drift) e.drift = b.drift * (R ? jit(1, 0.4) : 1)
  if (b.qrm) { e.qrm = Math.min(1, b.qrm * k * (R ? jit(1, 0.3) : 1)); e.qrmOffset = (Math.random() < 0.5 ? -1 : 1) * (120 + Math.random() * 160); e.qrmCpm = 60 + Math.random() * 90 }
  if (b.qrn) e.qrn = Math.min(1.2, b.qrn * k * (R ? jit(1, 0.3) : 1))
  if (b.swell) { e.swell = Math.min(0.95, b.swell * (R ? jit(1, 0.15) : 1)); e.swellPeriod = (b.swellPeriod || 22) * (R ? jit(1, 0.4) : 1); e.swellPhase = Math.random() * 6.28 }
  return e
}
