// Mã hóa PCM thành MP3 ngay trên thiết bị. LameJS được đóng gói thành chunk cục bộ,
// không tải từ CDN; Workbox precache các chunk .js để dùng được sau khi cài PWA.

const toI16 = (f: Float32Array): Int16Array => {
  const out = new Int16Array(f.length)
  for (let i = 0; i < f.length; i++) {
    const sample = Math.max(-1, Math.min(1, f[i]!))
    out[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff
  }
  return out
}

interface Mp3Encoder {
  encodeBuffer(samples: Int16Array): Int8Array | Uint8Array
  flush(): Int8Array | Uint8Array
}
interface LameModule {
  Mp3Encoder: new (channels: number, sampleRate: number, kbps: number) => Mp3Encoder
}

let lamePromise: Promise<LameModule | null> | null = null

export function loadLame(): Promise<LameModule | null> {
  if (!lamePromise) {
    lamePromise = import('@breezystack/lamejs')
      .then((module) => {
        const candidate = module as unknown as Partial<LameModule>
        if (typeof candidate.Mp3Encoder !== 'function') throw new Error('Không tìm thấy bộ mã hóa MP3 trong gói đã đóng gói.')
        return candidate as LameModule
      })
      .catch(() => {
        // Nếu chunk chưa có trong cache hoặc bị lỗi tải, cho phép thử lại sau khi mạng trở lại.
        lamePromise = null
        return null
      })
  }
  return lamePromise
}

export function encodeMp3(lame: LameModule, samples: Float32Array, sampleRate: number): Uint8Array {
  const encoder = new lame.Mp3Encoder(1, sampleRate, 64)
  const pcm = toI16(samples)
  const chunks: Uint8Array[] = []
  for (let offset = 0; offset < pcm.length; offset += 1152) {
    const chunk = encoder.encodeBuffer(pcm.subarray(offset, offset + 1152))
    if (chunk.length) chunks.push(new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength).slice())
  }
  const finalChunk = encoder.flush()
  if (finalChunk.length) chunks.push(new Uint8Array(finalChunk.buffer, finalChunk.byteOffset, finalChunk.byteLength).slice())
  const result = new Uint8Array(chunks.reduce((total, chunk) => total + chunk.length, 0))
  let cursor = 0
  for (const chunk of chunks) {
    result.set(chunk, cursor)
    cursor += chunk.length
  }
  return result
}
