import { createError, defineEventHandler, readBody, setResponseHeader } from 'h3'
import { retrieveKnowledge } from '../../../utils/rag'
import { getRagConfig, requireRagAdmin } from '../../../utils/rag-admin'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store, max-age=0')
  requireRagAdmin(event)
  const body = await readBody<{ query?: unknown; topK?: unknown }>(event)
  const query = typeof body?.query === 'string' ? body.query.trim().slice(0, 1200) : ''
  if (!query) throw createError({ statusCode: 400, statusMessage: 'Nhập câu hỏi để kiểm tra truy xuất.' })
  const topK = Math.min(8, Math.max(1, Number(body?.topK) || 5))
  const config = getRagConfig(event)
  const results = await retrieveKnowledge(query, config, topK)
  return {
    results: results.map(({ id, title, source, category, content, score }) => ({ id, title, source, category, content, score })),
    mode: config.upstashVectorRestUrl && config.upstashVectorRestToken && config.geminiApiKey ? 'semantic+core' : 'core-keyword',
  }
})
