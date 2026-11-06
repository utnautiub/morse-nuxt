import { createHash, randomUUID } from 'node:crypto'
import { createError, getCookie, setCookie } from 'h3'
import type { H3Event } from 'h3'

type DemoFeature = 'explain' | 'plan' | 'chat' | 'keying'
interface DemoReservation {
  key: string
  owner: string
  storage: 'redis' | 'local'
  redisUrl?: string
  redisToken?: string
  localKey?: string
}

const SESSION_COOKIE = 'morse_ai_demo_session'
const DEMO_TTL_SECONDS = 12 * 60 * 60
const localCounters = new Map<string, { start: number; count: number }>()
const localDemoUsage = new Map<string, { owner: string; state: 'pending' | 'used'; expiresAt: number }>()

function configFor(event: H3Event) {
  return useRuntimeConfig(event)
}

async function redisCommand(url: string, token: string, command: unknown[]) {
  return await $fetch<{ result?: unknown; error?: string }>(url.replace(/\/+$/, ''), {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: command,
    timeout: 2500,
  })
}

function redisSettings(event: H3Event) {
  const config = configFor(event)
  const url = String(config.upstashRedisRestUrl || '')
  const token = String(config.upstashRedisRestToken || '')
  if (Boolean(url) !== Boolean(token)) {
    throw createError({ statusCode: 503, statusMessage: 'Cần cấu hình đủ URL và token Upstash để giới hạn lượt AI.' })
  }
  if (!url && (process.env.VERCEL === '1' || process.env.VERCEL_ENV)) {
    throw createError({ statusCode: 503, statusMessage: 'AI demo chưa bật: cần cấu hình Upstash để giới hạn lượt dùng trên môi trường triển khai.' })
  }
  return { url, token }
}

/** Giới hạn chống spam dùng chung cho các endpoint có sử dụng key do website chi trả. */
export async function checkAiRateLimit(event: H3Event) {
  const forwarded = event.node.req.headers['x-forwarded-for']
  const realIp = event.node.req.headers['x-real-ip']
  const forwardedIp = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]
  const candidateIp = forwardedIp || (typeof realIp === 'string' ? realIp : '') || event.node.req.socket.remoteAddress || 'unknown'
  const clientKey = createHash('sha256').update(String(candidateIp)).digest('hex').slice(0, 24)
  const { url, token } = redisSettings(event)

  if (url && token) {
    try {
      const result = await redisCommand(url, token, [
        'EVAL',
        "local n = redis.call('INCR', KEYS[1]); if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]); end; return n",
        1,
        `morse:ai:rate:${clientKey}`,
        60,
      ])
      const count = Number(result?.result)
      if (!Number.isFinite(count)) throw new Error('Rate-limit store returned an invalid counter')
      if (count > 12) throw createError({ statusCode: 429, statusMessage: 'Bạn đã gửi 12 yêu cầu AI trong một phút. Hãy thử lại sau.' })
    } catch (error) {
      if (error && typeof error === 'object' && 'statusCode' in error && (error as { statusCode?: number }).statusCode === 429) throw error
      throw createError({ statusCode: 503, statusMessage: 'Bộ giới hạn lượt AI tạm thời không khả dụng. Hãy thử lại sau.' })
    }
    return
  }

  const now = Date.now()
  const old = localCounters.get(clientKey)
  if (!old || now - old.start >= 60_000) localCounters.set(clientKey, { start: now, count: 1 })
  else {
    old.count++
    if (old.count > 12) throw createError({ statusCode: 429, statusMessage: 'Bạn đã gửi 12 yêu cầu AI trong một phút. Hãy thử lại sau.' })
  }
  if (localCounters.size > 1000) {
    for (const [key, item] of localCounters) if (now - item.start > 60_000) localCounters.delete(key)
  }
}

function getOrCreateDemoSession(event: H3Event) {
  let id = getCookie(event, SESSION_COOKIE)
  if (!id || !/^[a-f0-9-]{30,40}$/i.test(id)) {
    id = randomUUID()
    setCookie(event, SESSION_COOKIE, id, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    })
  }
  return id
}

/** Reserve a single demo use per feature for this browser session. Release on upstream failure. */
export async function reserveDemoUsage(event: H3Event, feature: DemoFeature): Promise<DemoReservation> {
  const sessionHash = createHash('sha256').update(getOrCreateDemoSession(event)).digest('hex').slice(0, 32)
  const key = `morse:ai:demo:v1:${sessionHash}:${feature}`
  const owner = randomUUID()
  const { url, token } = redisSettings(event)

  if (url && token) {
    try {
      const result = await redisCommand(url, token, ['SET', key, owner, 'NX', 'EX', DEMO_TTL_SECONDS])
      if (result?.result !== 'OK') {
        throw createError({ statusCode: 429, statusMessage: 'Bạn đã dùng lượt demo cho chức năng này trong phiên hiện tại. Thêm API key cá nhân trong Cài đặt để dùng tiếp.' })
      }
      return { key, owner, storage: 'redis', redisUrl: url, redisToken: token }
    } catch (error) {
      if (error && typeof error === 'object' && 'statusCode' in error && (error as { statusCode?: number }).statusCode === 429) throw error
      throw createError({ statusCode: 503, statusMessage: 'Không kiểm tra được lượt demo lúc này. Hãy thử lại sau.' })
    }
  }

  const now = Date.now()
  for (const [localKey, value] of localDemoUsage) if (value.expiresAt <= now) localDemoUsage.delete(localKey)
  const existing = localDemoUsage.get(key)
  if (existing && existing.expiresAt > now) {
    throw createError({ statusCode: 429, statusMessage: 'Bạn đã dùng lượt demo cho chức năng này trong phiên hiện tại. Thêm API key cá nhân trong Cài đặt để dùng tiếp.' })
  }
  localDemoUsage.set(key, { owner, state: 'pending', expiresAt: now + DEMO_TTL_SECONDS * 1000 })
  return { key, owner, storage: 'local', localKey: key }
}

export async function commitDemoUsage(reservation: DemoReservation) {
  if (reservation.storage === 'local') {
    const current = localDemoUsage.get(reservation.localKey || reservation.key)
    if (current?.owner === reservation.owner) {
      localDemoUsage.set(reservation.localKey || reservation.key, { owner: 'used', state: 'used', expiresAt: Date.now() + DEMO_TTL_SECONDS * 1000 })
    }
    return
  }

  try {
    await redisCommand(reservation.redisUrl!, reservation.redisToken!, [
      'EVAL',
      "if redis.call('GET', KEYS[1]) == ARGV[1] then redis.call('SET', KEYS[1], 'used', 'EX', ARGV[2]); return 1 else return 0 end",
      1,
      reservation.key,
      reservation.owner,
      DEMO_TTL_SECONDS,
    ])
  } catch {
    // Keep the initial reservation until its TTL expires; never reopen a paid demo slot on commit failure.
  }
}

export async function releaseDemoUsage(reservation: DemoReservation) {
  if (reservation.storage === 'local') {
    const current = localDemoUsage.get(reservation.localKey || reservation.key)
    if (current?.owner === reservation.owner) localDemoUsage.delete(reservation.localKey || reservation.key)
    return
  }

  try {
    await redisCommand(reservation.redisUrl!, reservation.redisToken!, [
      'EVAL',
      "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) else return 0 end",
      1,
      reservation.key,
      reservation.owner,
    ])
  } catch {
    // If Redis is unavailable, the reservation expires automatically; do not weaken limits.
  }
}
