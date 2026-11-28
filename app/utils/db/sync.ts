// Đồng bộ nền: đẩy các bản ghi chưa gửi, kéo bản ghi mới. Giao thức: xem docs/KIEN-TRUC.md.
import type { DbRecord, SyncStatus } from '../../types'
import { allRecords, applyRemote, dirtyRecords, importRecords, markClean, subscribe } from './idb'

const CFG = 'morse:sync', META = 'morse:syncmeta'
const lsj = <T>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : d } catch { return d } }

export interface SyncConfig { url: string; code: string }
// Đồng bộ kiểu cũ (máy chủ riêng + mã đồng bộ) đã bỏ: dữ liệu đồng bộ theo TÀI KHOẢN (Supabase). Luôn trả cấu hình rỗng.
export const getSyncCfg = (): SyncConfig => ({ url: '', code: '' })
const meta = () => lsj<{ seq: number; device: string }>(META, { seq: 0, device: '' })
const setMeta = (m: { seq: number; device: string }) => { try { localStorage.setItem(META, JSON.stringify(m)) } catch { /* bỏ qua */ } }
export function deviceId(): string {
  const m = meta()
  if (!m.device) { m.device = 'd' + Math.random().toString(36).slice(2, 10); setMeta(m) }
  return m.device
}

let status: SyncStatus = { state: 'idle', last: 0, error: '', pending: 0 }
const watchers = new Set<(s: SyncStatus) => void>()
const setStatus = (p: Partial<SyncStatus>) => { status = { ...status, ...p }; watchers.forEach(f => f(status)) }
export const getSyncStatus = (): SyncStatus => status
export const onSyncStatus = (fn: (s: SyncStatus) => void): (() => void) => { watchers.add(fn); fn(status); return () => { watchers.delete(fn) } }

export function setSyncCfg(c: SyncConfig): void {
  try { localStorage.setItem(CFG, JSON.stringify(c)) } catch { /* bỏ qua */ }
  if (c.url && c.code) setTimeout(() => { void syncNow() }, 50)
  else setStatus({ state: 'off', error: '' })
}

/**
 * Kênh đồng bộ theo tài khoản (Supabase). Khi đã đăng nhập, kênh này thay cho máy chủ + mã đồng bộ cũ.
 * `pull = false`: chỉ đẩy (dùng cho các lô đầu khi có nhiều bản ghi).
 */
export type SyncTransport = (records: Omit<DbRecord<any>, 'dirty'>[], since: number, pull: boolean) => Promise<{ seq: number; records: DbRecord<any>[] }>
let transport: SyncTransport | null = null
export function setSyncTransport(t: SyncTransport | null): void {
  transport = t
  setStatus({ state: t || (getSyncCfg().url && getSyncCfg().code) ? 'idle' : 'off', pending: dirtyRecords().length, error: '' })
  if (t) setTimeout(() => { void syncNow() }, 50)
}
export const hasAccountSync = (): boolean => !!transport
/** Bắt đầu lại từ đầu (đổi tài khoản): lần đồng bộ sau kéo toàn bộ dữ liệu của tài khoản. */
export function resetSyncCursor(): void { setMeta({ ...meta(), seq: 0 }) }

const BATCH = 300

let running = false
export async function syncNow(): Promise<boolean> {
  const cfg = getSyncCfg()
  const pending = dirtyRecords().length
  if (!transport && (!cfg.url || !cfg.code)) { setStatus({ state: 'off', pending }); return false }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) { setStatus({ state: 'offline', pending }); return false }
  if (running) return false
  running = true; setStatus({ state: 'syncing', pending, error: '' })
  try {
    const push = dirtyRecords().map(({ dirty: _d, ...r }) => r)
    const m = meta()
    let out: { seq?: number; records?: DbRecord<any>[] }
    if (transport) {
      const t = transport
      // Đẩy theo lô; lô cuối cùng kèm kéo bản ghi mới.
      for (let i = 0; i + BATCH < push.length; i += BATCH) {
        const part = push.slice(i, i + BATCH)
        await t(part, m.seq || 0, false)
        markClean(part)
      }
      const last = push.slice(Math.max(0, Math.ceil(push.length / BATCH) - 1) * BATCH)
      out = await t(last, m.seq || 0, true)
      markClean(last)
    } else {
      const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 20000)
      const res = await fetch(cfg.url.replace(/\/+$/, '') + '/api/sync', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Sync-Code': cfg.code }, signal: ctl.signal,
        body: JSON.stringify({ device: deviceId(), since: m.seq || 0, records: push }),
      })
      clearTimeout(to)
      if (!res.ok) throw new Error(res.status === 401 || res.status === 403 ? 'Mã đồng bộ bị từ chối' : 'Máy chủ trả lỗi ' + res.status)
      out = await res.json() as { seq?: number; records?: DbRecord<any>[] }
      markClean(push)
    }
    applyRemote(out.records || [])
    setMeta({ ...meta(), seq: out.seq || m.seq })
    setStatus({ state: 'ok', last: Date.now(), pending: dirtyRecords().length, error: '' })
    return true
  } catch (e) {
    const err = e as Error
    setStatus({ state: 'error', pending: dirtyRecords().length, error: err.name === 'AbortError' ? 'Hết thời gian chờ máy chủ' : err.message || 'Lỗi mạng' })
    return false
  } finally { running = false }
}

/** Bật đồng bộ nền: sau mỗi thay đổi, khi có mạng trở lại, khi mở lại ứng dụng, mỗi 60 giây. */
export function startSync(): void {
  const cfg = getSyncCfg()
  setStatus({ state: transport || (cfg.url && cfg.code) ? 'idle' : 'off', pending: dirtyRecords().length })
  let timer: ReturnType<typeof setTimeout> | undefined
  const kick = (ms = 1200) => { clearTimeout(timer); timer = setTimeout(() => { void syncNow() }, ms) }
  window.addEventListener('online', () => kick(300))
  window.addEventListener('offline', () => setStatus({ state: transport || getSyncCfg().url ? 'offline' : 'off', pending: dirtyRecords().length }))
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kick(500) })
  subscribe((src) => { if (src === 'local') { setStatus({ pending: dirtyRecords().length }); kick(2000) } })
  setInterval(() => { if (document.visibilityState === 'visible') void syncNow() }, 60000)
  kick(800)
}

export const exportJSON = (): string => JSON.stringify({ app: 'morse-trainer', version: 1, exportedAt: new Date().toISOString(), records: allRecords() })
export function importJSON(text: string): number {
  const j = JSON.parse(text) as { records?: DbRecord<any>[] }
  if (!j || !Array.isArray(j.records)) throw new Error('Tệp sao lưu không hợp lệ')
  return importRecords(j.records)
}
