// Đường bao biên độ cho mỗi dấu Morse: nâng/hạ theo nửa chu kỳ cos (raised-cosine) thay vì đường dốc tuyến tính.
// Phổ hẹp hơn nên ít "lách tách" ở tích ngắn/tốc độ cao mà độ dài cảm nhận không đổi (hai mép đối xứng).
// Chỉ dùng các đoạn linearRamp ngắn nên chạy được ở mọi trình duyệt và OfflineAudioContext (không dùng setValueCurveAtTime).

/** Số đoạn xấp xỉ cho mỗi mép. 6 đoạn đủ mượt cho tín hiệu vài trăm Hz đến ~1 kHz. */
export const ENVELOPE_STEPS = 6

/** Thời gian nâng/hạ (giây) cho một dấu dài `dur` giây: không quá `rise`, không quá 45% độ dài dấu, và tối thiểu 1 ms. */
export function edgeTime(rise: number, dur: number): number {
  return Math.max(0.001, Math.min(rise, 0.02, dur * 0.45))
}

/** Điểm (thời gian tương đối, hệ số 0–1) của mép nâng từ 0 lên 1 theo raised-cosine; mép hạ là đối xứng. */
export function risePoints(steps: number = ENVELOPE_STEPS): { t: number; v: number }[] {
  return Array.from({ length: steps }, (_, i) => {
    const x = (i + 1) / steps
    return { t: x, v: 0.5 - 0.5 * Math.cos(Math.PI * x) }
  })
}

/** Gắn một dấu (bắt đầu s, kết thúc f, mức level) vào AudioParam bằng các đoạn linear ramp. */
export function scheduleMark(g: AudioParam, s: number, f: number, level: number, rise: number): void {
  const r = edgeTime(rise, f - s)
  const pts = risePoints()
  g.setValueAtTime(0, s)
  for (const p of pts) g.linearRampToValueAtTime(level * p.v, s + r * p.t)
  const hold = Math.max(s + r, f - r)
  g.setValueAtTime(level, hold)
  for (const p of pts) g.linearRampToValueAtTime(level * (1 - p.v), hold + r * p.t)
}
