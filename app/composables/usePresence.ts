import type { PresenceActivity } from '~/types/account'

const BEAT_MS = 15_000
const IDLE_MS = 120_000

/**
 * Học viên báo trạng thái "đang học gì" cho cán bộ trung đội: trang đang mở, có đang trong bài luyện/thi,
 * thống kê hôm nay và ký tự yếu. Chỉ ghi khi đã đăng nhập với vai trò học viên; người dùng tự do không gửi.
 */
export function usePresence() {
  const auth = useAuth()
  const route = useRoute()
  const sessions = useSessionsStore()
  let timer: ReturnType<typeof setInterval> | undefined
  let lastInput = Date.now()
  let lastSent = ''
  let lastSentAt = 0
  let observer: MutationObserver | null = null
  let focusTimer: ReturnType<typeof setTimeout> | undefined

  const focusMode = (): PresenceActivity['focus'] => {
    const c = document.body.classList
    return c.contains('exam-focus-active') ? 'exam' : c.contains('training-focus-active') ? 'training' : c.contains('reflex-focus-active') ? 'reflex' : ''
  }

  function activity(): PresenceActivity {
    const start = new Date(); start.setHours(0, 0, 0, 0)
    const today = sessions.all.filter(s => s.ts >= start.getTime())
    const last = sessions.all[0]
    const weak = Object.entries(sessions.table)
      .filter(([, e]) => e.raw >= 3 && e.acc < 0.9)
      .sort((a, b) => a[1].acc - b[1].acc)
      .slice(0, 6).map(([c]) => c)
    return {
      focus: focusMode(),
      todayMin: Math.round(today.reduce((t, s) => t + (s.sec || 0), 0) / 60),
      todaySessions: today.length,
      lastAcc: last ? Math.round(last.acc * 1000) / 1000 : null,
      lastCpm: last?.cpm ?? null,
      lastMode: last?.mode ?? '',
      weak,
    }
  }

  async function beat(force = false): Promise<void> {
    const sb = useSupabase()
    const p = auth.profile.value
    if (!sb || !p || p.role !== 'student') return
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return
    const hidden = document.visibilityState !== 'visible'
    const act = activity()
    const row = {
      user_id: p.id,
      page: route.path.slice(0, 120),
      label: (document.title || '').replace(/\s*[|·-]\s*Huấn luyện.*$/, '').slice(0, 160),
      activity: act,
      // Đang trong bài luyện/thi (nghe tín hiệu, có thể lâu không bấm phím) thì KHÔNG tính là "không thao tác".
      idle: hidden || (!act.focus && Date.now() - lastInput > IDLE_MS),
    }
    const key = JSON.stringify(row)
    if (force && key === lastSent && Date.now() - lastSentAt < 3000) return   // tránh gửi trùng liên tiếp
    lastSent = key; lastSentAt = Date.now()
    await sb.from('presence').upsert({ ...row, updated_at: new Date().toISOString() }).then(() => {}, () => {})
  }

  const onInput = () => { const wasIdle = Date.now() - lastInput > IDLE_MS; lastInput = Date.now(); if (wasIdle) void beat(true) }
  const INPUT_EVENTS = ['keydown', 'pointerdown', 'wheel', 'touchstart', 'mousemove'] as const
  const onVisible = () => void beat(true)

  function startPresence() {
    stopPresence()
    lastInput = Date.now()
    for (const ev of INPUT_EVENTS) window.addEventListener(ev, onInput, { passive: true })
    document.addEventListener('visibilitychange', onVisible)
    // Gửi cả khi tab bị ẩn/bị cửa sổ khác che (báo "mở app, không thao tác" thay vì mất tín hiệu → offline).
    timer = setInterval(() => void beat(), BEAT_MS)
    // Vào / ra bài luyện hoặc bài thi (lớp CSS trên body) → báo ngay.
    let focus = focusMode()
    observer = new MutationObserver(() => {
      const now = focusMode()
      if (now === focus) return
      focus = now
      clearTimeout(focusTimer); focusTimer = setTimeout(() => void beat(true), 300)
    })
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] })
    void beat(true)
  }
  function stopPresence() {
    if (timer) clearInterval(timer)
    timer = undefined
    observer?.disconnect(); observer = null
    clearTimeout(focusTimer)
    for (const ev of INPUT_EVENTS) window.removeEventListener(ev, onInput)
    document.removeEventListener('visibilitychange', onVisible)
  }
  // Đổi trang / vào-ra chế độ tập trung → báo ngay.
  watch(() => route.path, () => { if (timer) setTimeout(() => void beat(true), 400) })

  return { startPresence, stopPresence, beat }
}
