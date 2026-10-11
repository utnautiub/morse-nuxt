// Mã hóa PCM thành WAV / MP3 (MP3 dùng lamejs, tải một lần từ cdnjs và được service worker lưu để dùng offline).

const toI16 = (f: Float32Array): Int16Array => {
  const o = new Int16Array(f.length)
  for (let i = 0; i < f.length; i++) { const s = Math.max(-1, Math.min(1, f[i]!)); o[i] = s < 0 ? s * 0x8000 : s * 0x7fff }
  return o
}

export function encodeWav(f32: Float32Array, rate: number): Uint8Array {
  const pcm = toI16(f32), buf = new ArrayBuffer(44 + pcm.length * 2), v = new DataView(buf)
  const w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) }
  w(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true)
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true)
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, pcm.length * 2, true)
  new Int16Array(buf, 44).set(pcm)
  return new Uint8Array(buf)
}

interface Lame { Mp3Encoder: new (ch: number, rate: number, kbps: number) => { encodeBuffer(b: Int16Array): Int8Array; flush(): Int8Array } }
let lameP: Promise<Lame | null> | null = null
export function loadLame(): Promise<Lame | null> {
  const w = window as unknown as { lamejs?: Lame }
  if (w.lamejs) return Promise.resolve(w.lamejs)
  return (lameP ||= new Promise((res) => {
    const s = document.createElement('script')
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js'
    s.onload = () => res(w.lamejs || null); s.onerror = () => res(null)
    document.head.appendChild(s)
    setTimeout(() => res(w.lamejs || null), 8000)
  }))
}
export function encodeMp3(lame: Lame, f32: Float32Array, rate: number): Uint8Array {
  const enc = new lame.Mp3Encoder(1, rate, 64), pcm = toI16(f32), parts: Uint8Array[] = []
  for (let i = 0; i < pcm.length; i += 1152) { const b = enc.encodeBuffer(pcm.subarray(i, i + 1152)); if (b.length) parts.push(new Uint8Array(b)) }
  const e = enc.flush(); if (e.length) parts.push(new Uint8Array(e))
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0))
  let o = 0; parts.forEach(p => { out.set(p, o); o += p.length })
  return out
}
