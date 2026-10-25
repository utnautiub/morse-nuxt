import { createError, defineEventHandler, readBody, setResponseHeader } from 'h3'
import { getR2Config, getRagConfig, readRagManifest, requireRagAdmin, safeRagDocumentId, ragManifestKey } from '../../../utils/rag-admin'
import { isR2Configured, r2Delete } from '../../../utils/r2'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store, max-age=0')
  requireRagAdmin(event)
  const body = await readBody<{ documentId?: unknown }>(event)
  const documentId = safeRagDocumentId(body?.documentId)
  if (!documentId) throw createError({ statusCode: 400, statusMessage: 'Mã tài liệu không hợp lệ.' })
  const rag = getRagConfig(event)
  if (!rag.upstashVectorRestUrl || !rag.upstashVectorRestToken) throw createError({ statusCode: 503, statusMessage: 'Upstash Vector chưa cấu hình; không thể xóa vector.' })
  const r2 = getR2Config(event)
  const configuredR2 = isR2Configured(r2)
  const manifest = configuredR2 ? await readRagManifest(r2, documentId) : null
  const response = await fetch(`${rag.upstashVectorRestUrl.replace(/\/+$/, '')}/delete`, {
    method: 'DELETE', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${rag.upstashVectorRestToken}` },
    body: JSON.stringify({ prefix: `curriculum:${documentId}:chunk:` }), signal: AbortSignal.timeout(10_000),
  })
  const result = await response.json().catch(() => ({})) as { result?: { deleted?: number }; error?: string }
  if (!response.ok || result.error) throw createError({ statusCode: 502, statusMessage: 'Không xóa được vector trong Upstash. File gốc vẫn được giữ để an toàn.' })
  if (configuredR2) {
    if (manifest?.originalKey) await r2Delete(r2, manifest.originalKey).catch((error) => console.error('[morse-rag] original object deletion failed', error instanceof Error ? error.message : 'unknown'))
    await r2Delete(r2, ragManifestKey(documentId)).catch((error) => console.error('[morse-rag] manifest deletion failed', error instanceof Error ? error.message : 'unknown'))
  }
  return { ok: true, documentId, deletedVectors: Number(result.result?.deleted || 0), originalDeleted: Boolean(configuredR2 && manifest?.originalKey) }
})
