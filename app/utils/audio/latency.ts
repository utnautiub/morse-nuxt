// Độ trễ từ lúc lên lịch tới lúc âm thanh thật sự ra loa, để đèn/ký tự đang phát khớp với tiếng nghe được.
export interface LatencyCtx { currentTime: number; baseLatency?: number; outputLatency?: number }

/** Độ trễ ra loa ước lượng (giây). Trình duyệt không cung cấp thì coi là 0; chặn ở 0,5 s để tránh giá trị bất thường. */
export function outputDelay(c: LatencyCtx): number {
  const v = (Number.isFinite(c.baseLatency) ? c.baseLatency! : 0) + (Number.isFinite(c.outputLatency) ? c.outputLatency! : 0)
  return Math.max(0, Math.min(0.5, v))
}

/** Thời điểm (giây, tính từ lúc bắt đầu bản điện) mà người nghe đang nghe, đã trừ độ trễ ra loa. */
export const audibleTime = (c: LatencyCtx, t0: number): number => c.currentTime - outputDelay(c) - t0
