// Kho dữ liệu offline-first: IndexedDB + bộ nhớ đệm đồng bộ. Mọi thay đổi được đánh dấu "dirty" để chờ đồng bộ.
// Module thuần TypeScript (không phụ thuộc Vue) để dễ kiểm thử; lớp Vue nằm ở composables/useSyncedRecord.ts.
import type { DbRecord } from '../../types'

export type DbEvent = 'local' | 'remote' | 'clean'
type Listener = (src: DbEvent, ids: string[]) => void

const mem = new Map<string, DbRecord<any>>()
const subs = new Set<Listener>()
let idb: IDBDatabase | null = null
let ready = false
const LS = 'morse:rec:'

export const subscribe = (fn: Listener): (() => void) => { subs.add(fn); return () => { subs.delete(fn) } }
const emit = (src: DbEvent, ids: string[]) => subs.forEach(f => { try { f(src, ids) } catch { /* người nghe lỗi không làm hỏng kho */ } })

function openDB(): Promise<IDBDatabase | null> {
  return new Promise((res) => {
    try {
      const rq = indexedDB.open('morse-pwa', 1)
      rq.onupgradeneeded = () => { const d = rq.result; if (!d.objectStoreNames.contains('records')) d.createObjectStore('records', { keyPath: 'id' }) }
      rq.onsuccess = () => res(rq.result); rq.onerror = () => res(null); rq.onblocked = () => res(null)
    } catch { res(null) }
  })
}
const store = (mode: IDBTransactionMode) => idb!.transaction('records', mode).objectStore('records')
function persist(rec: DbRecord<any>) {
  if (idb) { try { store('readwrite').put(rec) } catch { /* bỏ qua */ } }
  else { try { localStorage.setItem(LS + rec.id, JSON.stringify(rec)) } catch { /* bỏ qua */ } }   // dự phòng khi không có IndexedDB
}

/** Mở kho và nạp toàn bộ bản ghi vào bộ nhớ. Gọi một lần lúc khởi động (plugins/db.client.ts). */
export async function initDB(): Promise<void> {
  if (ready) return
  idb = await openDB()
  if (idb) {
    await new Promise<void>((res) => {
      const rq = store('readonly').getAll()
      rq.onsuccess = () => { (rq.result || []).forEach((r: DbRecord<any>) => mem.set(r.id, r)); res() }
      rq.onerror = () => res()
    })
  } else {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (k && k.startsWith(LS)) { const r = JSON.parse(localStorage.getItem(k)!); mem.set(r.id, r) }
      }
    } catch { /* bỏ qua */ }
  }
  ready = true
  try { await navigator.storage?.persist?.() } catch { /* bỏ qua */ }
}

export const getData = <T>(id: string, d: T): T => { const r = mem.get(id); return r && !r.deleted ? (r.data as T) : d }
export function putData<T>(id: string, type: string, data: T, updatedAt = Date.now()): DbRecord<T> {
  const rec: DbRecord<T> = { id, type, data, updatedAt, deleted: false, dirty: 1 }
  mem.set(id, rec); persist(rec); emit('local', [id]); return rec
}
export function removeData(id: string): void {
  const old = mem.get(id); if (!old) return
  const rec: DbRecord<null> = { id, type: old.type, data: null, updatedAt: Date.now(), deleted: true, dirty: 1 }
  mem.set(id, rec); persist(rec); emit('local', [id])
}
export const listType = <T>(type: string): DbRecord<T>[] => [...mem.values()].filter(r => r.type === type && !r.deleted) as DbRecord<T>[]
export const dirtyRecords = (): DbRecord<any>[] => [...mem.values()].filter(r => r.dirty && r.type !== 'meta')

/** Đánh dấu đã gửi xong (chỉ khi bản ghi chưa bị sửa tiếp trong lúc gửi). */
export function markClean(sent: { id: string; updatedAt: number }[]): void {
  sent.forEach(s => { const r = mem.get(s.id); if (r && r.updatedAt === s.updatedAt && r.dirty) { r.dirty = 0; persist(r) } })
  emit('clean', sent.map(s => s.id))
}
/** Áp dụng bản ghi từ máy chủ: bản có updatedAt lớn hơn thắng. */
export function applyRemote(recs: DbRecord<any>[]): number {
  const ids: string[] = []
  for (const r of recs) {
    if (!r || !r.id) continue
    const l = mem.get(r.id)
    if (!l || r.updatedAt > l.updatedAt) {
      const rec: DbRecord<any> = { id: r.id, type: r.type, data: r.data, updatedAt: r.updatedAt, deleted: !!r.deleted, dirty: 0 }
      mem.set(r.id, rec); persist(rec); ids.push(r.id)
    }
  }
  if (ids.length) emit('remote', ids)
  return ids.length
}
/** Nhập từ tệp sao lưu: coi như thay đổi cục bộ để được đồng bộ lên máy chủ. */
export function importRecords(recs: DbRecord<any>[]): number {
  let n = 0
  for (const r of recs) {
    if (!r || !r.id || r.type === 'meta') continue
    const l = mem.get(r.id)
    if (!l || r.updatedAt > l.updatedAt) { const rec = { ...r, dirty: 1 as const }; mem.set(r.id, rec); persist(rec); n++ }
  }
  if (n) emit('local', [])
  return n
}
export const allRecords = (): Omit<DbRecord<any>, 'dirty'>[] =>
  [...mem.values()].filter(r => r.type !== 'meta').map(({ dirty: _d, ...r }) => r)

/** Có dữ liệu cá nhân nào trên máy không (bỏ qua bản ghi meta). */
/** Máy có LỊCH SỬ LUYỆN TẬP thật (buổi luyện, lượt gõ, kế hoạch tự tạo) — không tính cài đặt mặc định tạo khi mở app. */
const HISTORY_TYPES = new Set(['session', 'keying', 'practice-plan'])
export const hasLocalData = (): boolean => [...mem.values()].some(r => HISTORY_TYPES.has(r.type) && !r.deleted)

/** Đánh dấu mọi bản ghi là chưa gửi (đưa dữ liệu khách trên máy vào tài khoản vừa đăng nhập). */
export function markAllDirty(): number {
  let n = 0
  for (const r of mem.values()) if (r.type !== 'meta') { r.dirty = 1; persist(r); n++ }
  if (n) emit('local', [])
  return n
}

/** Xóa toàn bộ dữ liệu cá nhân trên máy (đăng xuất trên máy dùng chung). */
export async function clearAllLocal(): Promise<void> {
  const ids = [...mem.keys()]
  mem.clear()
  if (idb) {
    await new Promise<void>((res) => { try { const rq = store('readwrite').clear(); rq.onsuccess = () => res(); rq.onerror = () => res() } catch { res() } })
  } else {
    try { for (const id of ids) localStorage.removeItem(LS + id) } catch { /* bỏ qua */ }
  }
  emit('remote', ids)
}

/** Chỉ dùng trong kiểm thử: xóa sạch bộ nhớ. */
export function __resetForTests(): void { mem.clear(); subs.clear(); ready = false; idb = null }
