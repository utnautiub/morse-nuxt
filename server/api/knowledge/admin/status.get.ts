import { defineEventHandler, setResponseHeader } from 'h3'
import { requireRagAdmin, getRagConfig, getR2Config } from '../../../utils/rag-admin'
import { isR2Configured, r2ListKeys } from '../../../utils/r2'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store, max-age=0')
  requireRagAdmin(event)
  const rag = getRagConfig(event)
  const r2 = getR2Config(event)
  const r2Configured = isR2Configured(r2)
  let documentCount: number | null = null
  if (r2Configured) {
    try { documentCount = (await r2ListKeys(r2, 'morse-rag/manifests/', 500)).length }
    catch { documentCount = null }
  }
  return {
    ok: true,
    services: {
      vector: Boolean(rag.upstashVectorRestUrl && rag.upstashVectorRestToken),
      embeddings: Boolean(rag.geminiApiKey),
      r2: r2Configured,
      documentCatalog: r2Configured || Boolean(rag.upstashVectorRestUrl && rag.upstashVectorRestToken),
      uploadAndExtract: r2Configured,
    },
    embeddingModel: rag.embeddingModel,
    documentCount,
    maxUploadBytes: 15 * 1024 * 1024,
    maxExtractedCharacters: 22000,
  }
})
