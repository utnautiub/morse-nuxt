import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

export interface R2Config {
  r2AccountId?: string
  r2AccessKeyId?: string
  r2SecretAccessKey?: string
  r2BucketName?: string
}

export function isR2Configured(config: R2Config): boolean {
  return Boolean(config.r2AccountId && config.r2AccessKeyId && config.r2SecretAccessKey && config.r2BucketName)
}

export function createR2Client(config: R2Config): S3Client {
  if (!isR2Configured(config)) throw new Error('Cloudflare R2 is not configured')
  return new S3Client({
    region: 'auto',
    endpoint: `https://${config.r2AccountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: String(config.r2AccessKeyId),
      secretAccessKey: String(config.r2SecretAccessKey),
    },
    forcePathStyle: true,
  })
}

export async function createR2UploadUrl(config: R2Config, key: string, contentType: string, expiresIn = 300): Promise<string> {
  const client = createR2Client(config)
  try {
    return await getSignedUrl(client, new PutObjectCommand({
      Bucket: config.r2BucketName,
      Key: key,
      ContentType: contentType,
    }), { expiresIn })
  } finally {
    client.destroy()
  }
}

export async function r2Put(config: R2Config, key: string, body: Uint8Array | string, contentType: string, metadata?: Record<string, string>) {
  const client = createR2Client(config)
  try {
    return await client.send(new PutObjectCommand({
      Bucket: config.r2BucketName,
      Key: key,
      Body: typeof body === 'string' ? Buffer.from(body, 'utf8') : body,
      ContentType: contentType,
      Metadata: metadata,
    }))
  } finally {
    client.destroy()
  }
}

export async function r2GetBytes(config: R2Config, key: string, maxBytes = 15 * 1024 * 1024): Promise<Uint8Array> {
  const client = createR2Client(config)
  try {
    const response = await client.send(new GetObjectCommand({ Bucket: config.r2BucketName, Key: key }))
    if (typeof response.ContentLength === 'number' && response.ContentLength > maxBytes) throw new Error('File too large')
    if (!response.Body) throw new Error('R2 object is empty')
    const chunks: Uint8Array[] = []
    let total = 0
    for await (const part of response.Body as AsyncIterable<Uint8Array | string>) {
      const chunk = typeof part === 'string' ? Buffer.from(part) : part
      total += chunk.byteLength
      if (total > maxBytes) throw new Error('File too large')
      chunks.push(chunk)
    }
    const out = new Uint8Array(total)
    let offset = 0
    for (const chunk of chunks) { out.set(chunk, offset); offset += chunk.byteLength }
    return out
  } finally {
    client.destroy()
  }
}

export async function r2GetText(config: R2Config, key: string): Promise<string | null> {
  try { return new TextDecoder().decode(await r2GetBytes(config, key, 256 * 1024)) }
  catch (error) {
    if (error && typeof error === 'object' && 'name' in error && (error as { name?: string }).name === 'NoSuchKey') return null
    const message = error instanceof Error ? error.message : ''
    if (/NotFound|NoSuchKey|specified key does not exist/i.test(message)) return null
    throw error
  }
}

export async function r2ListKeys(config: R2Config, prefix: string, maxKeys = 500): Promise<Array<{ key: string; size: number; lastModified?: string }>> {
  const client = createR2Client(config)
  try {
    const results: Array<{ key: string; size: number; lastModified?: string }> = []
    let continuationToken: string | undefined
    do {
      const response = await client.send(new ListObjectsV2Command({
        Bucket: config.r2BucketName,
        Prefix: prefix,
        MaxKeys: Math.min(1000, maxKeys - results.length),
        ContinuationToken: continuationToken,
      }))
      for (const item of response.Contents || []) {
        if (item.Key) results.push({ key: item.Key, size: Number(item.Size || 0), lastModified: item.LastModified?.toISOString() })
      }
      continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined
    } while (continuationToken && results.length < maxKeys)
    return results
  } finally {
    client.destroy()
  }
}

export async function r2Delete(config: R2Config, key: string): Promise<void> {
  const client = createR2Client(config)
  try { await client.send(new DeleteObjectCommand({ Bucket: config.r2BucketName, Key: key })) }
  finally { client.destroy() }
}

export async function r2Head(config: R2Config, key: string) {
  const client = createR2Client(config)
  try { return await client.send(new HeadObjectCommand({ Bucket: config.r2BucketName, Key: key })) }
  finally { client.destroy() }
}
