import { createError, defineEventHandler, readBody, setResponseHeader } from 'h3'
import { retrieveKnowledge } from '../../utils/rag'
import { checkAiRateLimit } from '../../utils/ai-usage'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store, max-age=0')
  await checkAiRateLimit(event)
  const body = await readBody<{ query?: unknown }>(event)
  const query = typeof body?.query === 'string' ? body.query.trim().slice(0, 1200) : ''
  if (!query) throw createError({ statusCode: 400, statusMessage: 'Hãy nhập câu cần tìm trong kho tri thức.' })
  const config = useRuntimeConfig(event)
  const results = await retrieveKnowledge(query, {
    geminiApiKey: String(config.geminiApiKey || ''),
    upstashVectorRestUrl: String(config.upstashVectorRestUrl || ''),
    upstashVectorRestToken: String(config.upstashVectorRestToken || ''),
    embeddingModel: String(config.ragEmbeddingModel || 'gemini-embedding-001'),
  }, 5)
  return {
    results: results.map(item => ({ title: item.title, source: item.source, category: item.category, content: item.content, score: item.score })),
    mode: config.upstashVectorRestUrl && config.upstashVectorRestToken && config.geminiApiKey ? 'vector+core' : 'core-keyword',
  }
})
