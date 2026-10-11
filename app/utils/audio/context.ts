let ctx: AudioContext | null = null

type AudioCtor = typeof AudioContext
/** Một AudioContext dùng chung; tự "đánh thức" khi bị trình duyệt tạm dừng (iOS cần thao tác chạm trước). */
export async function getCtx(): Promise<AudioContext> {
  if (!ctx) {
    const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor }
    const C = w.AudioContext || w.webkitAudioContext
    if (!C) throw new Error('Trình duyệt không hỗ trợ Web Audio')
    ctx = new C()
  }
  if (ctx.state === 'suspended') { try { await ctx.resume() } catch { /* bỏ qua */ } }
  return ctx
}
