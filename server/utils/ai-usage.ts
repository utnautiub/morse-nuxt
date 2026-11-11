import { createHash } from 'node:crypto'
import { createError } from 'h3'
import type { H3Event } from 'h3'

const localCounters = new Map<string, { start: number; count: number }>()
const AI_DAILY_LIMIT = 20
const AI_DAILY_WINDOW_SECONDS = 24 * 60 * 60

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
    throw createError({ statusCode: 503, statusMessage: 'Cần cấu hình đủ URL và token Upstash để giới hạn tốc độ gọi AI.' })
  }
  if (!url && (process.env.VERCEL === '1' || process.env.VERCEL_ENV)) {
    throw createError({ statusCode: 503, statusMessage: 'AI demo chưa bật: cần cấu hình Upstash để giới hạn tốc độ gọi trên môi trường triển khai.' })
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
        `morse:ai:daily:${clientKey}`,
        AI_DAILY_WINDOW_SECONDS,
      ])
      const count = Number(result?.result)
      if (!Number.isFinite(count)) throw new Error('Rate-limit store returned an invalid counter')
      if (count > AI_DAILY_LIMIT) throw createError({ statusCode: 429, statusMessage: 'Bạn đã đạt giới hạn 20 lượt AI demo trong 24 giờ cho địa chỉ mạng này. Hãy thử lại sau hoặc dùng API key cá nhân.' })
    } catch (error) {
      if (error && typeof error === 'object' && 'statusCode' in error && (error as { statusCode?: number }).statusCode === 429) throw error
      throw createError({ statusCode: 503, statusMessage: 'Bộ giới hạn lượt AI tạm thời không khả dụng. Hãy thử lại sau.' })
    }
    return
  }

  const now = Date.now()
  const old = localCounters.get(clientKey)
  if (!old || now - old.start >= AI_DAILY_WINDOW_SECONDS * 1000) localCounters.set(clientKey, { start: now, count: 1 })
  else {
    old.count++
    if (old.count > AI_DAILY_LIMIT) throw createError({ statusCode: 429, statusMessage: 'Bạn đã đạt giới hạn 20 lượt AI demo trong 24 giờ cho địa chỉ mạng này. Hãy thử lại sau hoặc dùng API key cá nhân.' })
  }
  if (localCounters.size > 1000) {
    for (const [key, item] of localCounters) if (now - item.start > AI_DAILY_WINDOW_SECONDS * 1000) localCounters.delete(key)
  }
}
