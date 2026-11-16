// Tải giọng đọc và nhiễu thực tế từ public/audio (được service worker lưu sẵn để dùng offline).
import { getCtx } from './context'
import { fillRadioNoise, RADIO_NOISE } from './noise'

export type NoiseRequest = 'white' | 'real'
const baseUrl = (): string => (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/'
const VOICE_KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('')

let voice: Record<string, AudioBuffer> | null = null
let realNoise: AudioBuffer | null = null

/**
 * Nguồn nhiễu "thực tế": 'procedural' = tự sinh trong trình duyệt (mặc định, không phụ thuộc tệp ghi âm của phần mềm cũ);
 * 'recorded' = dùng public/audio/real_noise.mp3. Xem docs/NGUON-GOC-TAI-NGUYEN.md.
 */
export const NOISE_SOURCE: 'procedural' | 'recorded' = 'procedural'
let whiteNoise: AudioBuffer | null = null

async function fetchBuffer(file: string): Promise<AudioBuffer> {
  const c = await getCtx()
  const res = await fetch(`${baseUrl()}audio/${file}`)
  if (!res.ok) throw new Error(`Không tải được âm thanh ${file}`)
  return c.decodeAudioData(await res.arrayBuffer())
}

/** Giọng đọc A–Z, 0–9 (36 tệp nhỏ). */
export async function loadVoice(): Promise<Record<string, AudioBuffer>> {
  if (voice) return voice
  const out: Record<string, AudioBuffer> = {}
  const failed: string[] = []
  await Promise.all(VOICE_KEYS.map(async (k) => { try { out[k] = await fetchBuffer(`${k}.mp3`) } catch { failed.push(k) } }))
  if (failed.length === VOICE_KEYS.length) throw new Error('Không tải được giọng đọc (public/audio/A.mp3…). Kiểm tra thư mục public/audio hoặc kết nối.')
  return failed.length ? out : (voice = out)
}

/** Bộ đệm nhiễu: trắng (sinh ngẫu nhiên) hoặc thực tế (bản ghi). null nếu không cần. */
export async function getNoise(kind: NoiseRequest | 'none' | undefined): Promise<AudioBuffer | null> {
  if (!kind || kind === 'none') return null
  const c = await getCtx()
  if (kind === 'real') {
    if (realNoise) return realNoise
    if (NOISE_SOURCE === 'recorded') return (realNoise = await fetchBuffer('real_noise.mp3'))
    const b = c.createBuffer(1, Math.round(c.sampleRate * RADIO_NOISE.seconds), c.sampleRate)
    fillRadioNoise(b.getChannelData(0), c.sampleRate)
    return (realNoise = b)
  }
  if (!whiteNoise) {
    const len = c.sampleRate * 3, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    whiteNoise = b
  }
  return whiteNoise
}
