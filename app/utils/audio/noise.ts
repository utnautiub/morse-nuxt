// Nhiễu vô tuyến tự sinh (thay cho bản ghi nhiễu của phần mềm cũ): ồn hồng qua băng thông máy thu, biên độ trồi sụt chậm và lách tách ngẫu nhiên.
// Tạo trong trình duyệt nên không cần tệp âm thanh nào; dùng được thay cho `real_noise.mp3`. Mọi tham số có thể chỉnh tại đây.

export const RADIO_NOISE = {
  /** Độ dài vòng lặp (giây). */
  seconds: 20,
  /** Số tiếng lách tách trung bình mỗi giây. */
  crackleRate: 5,
  /** Thời gian tắt dần của một tiếng lách tách (giây). */
  crackleDecay: 0.003,
  /** Biên độ cuối cùng (đỉnh) để chừa khoảng trống cho tín hiệu. */
  peak: 0.9,
  /** Biên độ trồi sụt chậm: 0 = đều, 0,3 = lên xuống ±30%. */
  wander: 0.3,
  /** Độ dài đoạn hòa trộn đầu–cuối để vòng lặp liền mạch (giây). */
  loopFade: 0.08,
} as const

/** Ghi nhiễu vào `out` (đã cấp độ dài = rate × RADIO_NOISE.seconds). Với `rnd` cố định cho cùng kết quả. */
export function fillRadioNoise(out: Float32Array, rate: number, rnd: () => number = Math.random): void {
  const N = out.length, fade = Math.max(1, Math.round(RADIO_NOISE.loopFade * rate)), total = N + fade
  const x = new Float32Array(total)
  // Ồn hồng (Paul Kellet, 3 cực) từ ồn trắng đều.
  let b0 = 0, b1 = 0, b2 = 0
  for (let i = 0; i < total; i++) {
    const w = rnd() * 2 - 1
    b0 = 0.99765 * b0 + w * 0.0990460; b1 = 0.96300 * b1 + w * 0.2965164; b2 = 0.57000 * b2 + w * 1.0526913
    x[i] = b0 + b1 + b2 + w * 0.1848
  }
  // Băng thông máy thu: cao qua ~250 Hz, thấp qua ~3 kHz (hai bộ lọc một cực).
  const hp = Math.exp(-2 * Math.PI * 250 / rate), lp = 1 - Math.exp(-2 * Math.PI * 3000 / rate)
  let px = 0, py = 0, lo = 0
  for (let i = 0; i < total; i++) { const v = x[i]!; py = hp * (py + v - px); px = v; lo += lp * (py - lo); x[i] = lo }
  // Trồi sụt chậm (hai sóng không tròn chu kỳ) và lách tách: xung ngẫu nhiên tắt dần theo hàm mũ.
  const f1 = 0.13, f2 = 0.37, ph1 = rnd() * 6.283, ph2 = rnd() * 6.283
  for (let i = 0; i < total; i++) {
    const t = i / rate
    x[i] = x[i]! * (1 + RADIO_NOISE.wander * (0.6 * Math.sin(6.283 * f1 * t + ph1) + 0.4 * Math.sin(6.283 * f2 * t + ph2)))
  }
  const pop = Math.exp(-1 / (RADIO_NOISE.crackleDecay * rate)), pr = RADIO_NOISE.crackleRate / rate
  let env = 0, sign = 1
  let rms = 0
  for (let i = 0; i < total; i++) rms += x[i]! * x[i]!
  rms = Math.sqrt(rms / total) || 1
  for (let i = 0; i < total; i++) {
    if (rnd() < pr) { env = 1.4 + rnd() * 1.6; sign = rnd() < 0.5 ? -1 : 1 }
    x[i] = x[i]! + sign * env * rms * (rnd() * 2 - 1)
    env *= pop
  }
  // Vòng lặp liền mạch: hòa trộn phần đuôi vào phần đầu.
  for (let i = 0; i < N; i++) {
    const j = i - (N - fade)
    out[i] = j >= 0 ? x[i]! * (1 - j / fade) + x[N + j]! * (j / fade) : x[i]!
  }
  let peak = 0
  for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(out[i]!))
  const g = peak > 0 ? RADIO_NOISE.peak / peak : 1
  for (let i = 0; i < N; i++) out[i] = out[i]! * g
}
