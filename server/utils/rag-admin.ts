import { createError, getHeader, type H3Event } from 'h3'
import { timingSafeEqual } from 'node:crypto'
import { r2GetText, r2Put, type R2Config } from './r2'

export interface RagDocumentManifest {
  documentId: string
  title: string
  source: string
  category: string
  fileName: string
  contentType: string
  originalKey: string
  fileSize: number
  chunks: number
  updatedAt: string
  status: 'indexed'
}

export function getRagConfig(event: H3Event) {
  const config = useRuntimeConfig(event)
  return {
    geminiApiKey: String(config.geminiApiKey || ''),
    upstashVectorRestUrl: String(config.upstashVectorRestUrl || ''),
    upstashVectorRestToken: String(config.upstashVectorRestToken || ''),
    embeddingModel: String(config.ragEmbeddingModel || 'gemini-embedding-001'),
  }
}

export function getR2Config(event: H3Event): R2Config {
  const config = useRuntimeConfig(event)
  return {
    r2AccountId: String(config.r2AccountId || ''),
    r2AccessKeyId: String(config.r2AccessKeyId || ''),
    r2SecretAccessKey: String(config.r2SecretAccessKey || ''),
    r2BucketName: String(config.r2BucketName || ''),
  }
}

export function requireRagAdmin(event: H3Event): void {
  const config = useRuntimeConfig(event)
  const expected = String(config.ragIngestToken || '')
  const received = String(getHeader(event, 'authorization') || '').replace(/^Bearer\s+/i, '')
  if (!expected || !received) {
    throw createError({ statusCode: 401, statusMessage: 'Nhập token quản trị RAG trong trang quản lý.' })
  }
  const a = Buffer.from(received)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw createError({ statusCode: 401, statusMessage: 'Token quản trị RAG không đúng.' })
  }
}

export function safeRagDocumentId(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
    .replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70)
}

export function safeRagFileName(value: unknown): string {
  if (typeof value !== 'string') return 'document.txt'
  const clean = value.replace(/\\/g, '/').split('/').pop() || 'document.txt'
  return clean.normalize('NFKC').replace(/[^a-zA-Z0-9._() -]+/g, '_').replace(/\s+/g, '-').slice(0, 120) || 'document.txt'
}

export function ragObjectPrefix(documentId: string) {
  return `morse-rag/originals/${documentId}/`
}

export function ragManifestKey(documentId: string) {
  return `morse-rag/manifests/${documentId}.json`
}

export async function readRagManifest(r2Config: R2Config, documentId: string): Promise<RagDocumentManifest | null> {
  const raw = await r2GetText(r2Config, ragManifestKey(documentId))
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as RagDocumentManifest
    if (parsed.documentId !== documentId || typeof parsed.title !== 'string' || typeof parsed.originalKey !== 'string') return null
    return parsed
  } catch { return null }
}

export async function writeRagManifest(r2Config: R2Config, manifest: RagDocumentManifest): Promise<void> {
  await r2Put(r2Config, ragManifestKey(manifest.documentId), JSON.stringify(manifest, null, 2), 'application/json; charset=utf-8')
}

export function extractErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  return 'Có lỗi không xác định.'
}
