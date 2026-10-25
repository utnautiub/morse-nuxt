import { createError, defineEventHandler, readBody, setResponseHeader } from 'h3'
import { timingSafeEqual } from 'node:crypto'
import { upsertKnowledgeDocument } from '../../utils/rag'

function safeTokenEqual(received: string, expected: string): boolean {
  const a = Buffer.from(received)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store, max-age=0')
  const config = useRuntimeConfig(event)
  const expected = String(config.ragIngestToken || '')
  const received = String(event.node.req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!expected || !received || !safeTokenEqual(received, expected)) {
    throw createError({ statusCode: 401, statusMessage: 'Không được phép nạp tài liệu vào kho tri thức.' })
  }

  const body = await readBody<{ title?: unknown; source?: unknown; category?: unknown; documentId?: unknown; text?: unknown }>(event)
  if (!body || typeof body !== 'object' || JSON.stringify(body).length > 90_000) {
    throw createError({ statusCode: 413, statusMessage: 'Tài liệu quá lớn cho một lần nạp. Hãy chia thành các phần nhỏ.' })
  }
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 180) : ''
  const source = typeof body.source === 'string' ? body.source.trim().slice(0, 300) : title
  const category = typeof body.category === 'string' ? body.category.trim().slice(0, 80) : 'curriculum'
  const documentId = typeof body.documentId === 'string' ? body.documentId.trim().slice(0, 100) : title
  const text = typeof body.text === 'string' ? body.text.trim() : ''
  if (!title || !text) throw createError({ statusCode: 400, statusMessage: 'Cần có title và text đã trích xuất từ tài liệu.' })
  if (text.length > 40_000) throw createError({ statusCode: 413, statusMessage: 'Tài liệu vượt giới hạn 40.000 ký tự cho một lần nạp; hãy chia theo chương/mục.' })

  try {
    const result = await upsertKnowledgeDocument({ title, source, category, documentId, text }, {
      geminiApiKey: String(config.geminiApiKey || ''),
      upstashVectorRestUrl: String(config.upstashVectorRestUrl || ''),
      upstashVectorRestToken: String(config.upstashVectorRestToken || ''),
      embeddingModel: String(config.ragEmbeddingModel || 'gemini-embedding-001'),
    })
    return { ok: true, ...result }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Knowledge ingestion failed'
    if (message.includes('not configured')) throw createError({ statusCode: 503, statusMessage: 'Chưa cấu hình Gemini embedding và Upstash Vector.' })
    if (message.includes('too large') || message.includes('empty') || message.includes('Invalid')) throw createError({ statusCode: 400, statusMessage: message })
    console.error('[morse-rag] ingestion failed', message)
    throw createError({ statusCode: 502, statusMessage: 'Không thể nạp tài liệu. Kiểm tra cấu hình kho vector và embedding.' })
  }
})
