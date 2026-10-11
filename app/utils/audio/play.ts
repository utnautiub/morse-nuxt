import type { Env, PlayOpts, Timeline } from '../../types'
import { getCtx } from './context'
import { getNoise } from './assets'
import { resolveEnv } from './profiles'
import { schedule, type ScheduleHandle } from './schedule'

export interface PlayHandle extends ScheduleHandle { ctx: AudioContext; env: Env }

async function noiseFor(env: Env) {
  const white = await getNoise('white')
  const real = env.type === 'real' ? await getNoise('real') : null
  return { white, real }
}

/** Phát một dòng thời gian bằng loa. Trả về tay cầm để dừng và để theo dõi tiến độ. */
export async function playTimeline(tl: Timeline, o: PlayOpts): Promise<PlayHandle> {
  const c = await getCtx()
  const env = o.env || resolveEnv(o)
  const noiseBufs = await noiseFor(env)
  const h = schedule(c, tl, { ...o, env, noiseBufs }, c.currentTime + 0.12)
  return { ...h, ctx: c, env }
}

/** Kết xuất ngoại tuyến ra mảng PCM (dùng khi ghi tệp MP3/WAV). */
export async function renderPCM(tl: Timeline, o: PlayOpts, rate = 16000): Promise<{ data: Float32Array; rate: number }> {
  const env = o.env || resolveEnv(o)
  const noiseBufs = await noiseFor(env)
  const len = Math.ceil((tl.total + 0.6) * rate)
  const oc = new OfflineAudioContext(1, len, rate)
  schedule(oc, tl, { ...o, env, noiseBufs }, 0.2)
  const buf = await oc.startRendering()
  return { data: buf.getChannelData(0), rate }
}
