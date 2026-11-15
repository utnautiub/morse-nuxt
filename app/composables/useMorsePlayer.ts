import type { PlayOpts, Timeline } from '~/types'
import { findChar, inTone } from '~/utils/morse'
import { audibleTime, playTimeline, type PlayHandle } from '~/utils/audio'

/** Phát tín hiệu Morse, theo dõi ký tự đang phát, đèn tín hiệu và thời gian. */
export function useMorsePlayer() {
  const playing = ref(false)
  const idx = ref(-1)
  const lamp = ref(false)
  const elapsed = ref(0)
  const total = ref(0)
  let handle: PlayHandle | null = null
  let raf = 0
  let onEnd: (() => void) | null = null

  function stop() {
    cancelAnimationFrame(raf)
    handle?.stop(); handle = null; onEnd = null
    playing.value = false; lamp.value = false
  }

  async function play(tl: Timeline, opts: PlayOpts, end?: () => void) {
    stop()
    const h = await playTimeline(tl, opts)
    handle = h; onEnd = end || null
    playing.value = true; idx.value = -1; lamp.value = false; elapsed.value = 0; total.value = tl.total
    const tick = () => {
      if (handle !== h) return
      // Đèn và ký tự bám theo tiếng thật sự nghe được (trừ độ trễ ra loa), không theo lúc lên lịch.
      const t = audibleTime(h.ctx, h.t0)
      if (t >= tl.total + 0.05) {
        const cb = onEnd
        handle = null; onEnd = null
        playing.value = false; lamp.value = false; idx.value = tl.chars.length - 1; elapsed.value = tl.total
        cb?.()
        return
      }
      idx.value = findChar(tl, t); lamp.value = inTone(tl, t); elapsed.value = Math.max(0, t)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
  }

  function reset() { playing.value = false; idx.value = -1; lamp.value = false; elapsed.value = 0; total.value = 0 }
  onBeforeUnmount(stop)
  return { playing, idx, lamp, elapsed, total, play, stop, reset }
}
