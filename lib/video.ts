import 'server-only'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createReadStream, createWriteStream } from 'node:fs'
import { mkdir, rename, stat, unlink } from 'node:fs/promises'
import path from 'node:path'
import { Readable, Writable } from 'node:stream'
import { dataDir } from './store'
import { getStorageDriver, getSupabase, StorageUnavailableError } from './supabase'

/** Videos remain private; only the authenticated team route returns their bytes. */
export const VIDEO_BUCKET = 'asknami-videos'
const NAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(mp4|mov|webm|3gp)$/
const MIME: Record<string, string> = { mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', '3gp': 'video/3gpp' }

export function videoDir() {
  return path.join(dataDir(), 'videos')
}

/** Identify the container from bytes, rather than trusting the browser's filename or MIME. */
function sniff(head: Buffer): keyof typeof MIME | null {
  if (head.length >= 12 && head.subarray(4, 8).toString('latin1') === 'ftyp') {
    const brand = head.subarray(8, 12).toString('latin1')
    if (brand === 'qt  ') return 'mov'
    if (brand.startsWith('3g')) return '3gp'
    return 'mp4'
  }
  if (head.length >= 4 && head.readUInt32BE(0) === 0x1a45dfa3) return 'webm'
  return null
}

export type SavedVideo = { file: string; mime: string; bytes: number }
type InvalidUpload = { error: 'too_big' | 'bad_type' | 'empty' }

async function saveLocalVideo(body: ReadableStream<Uint8Array>, maxBytes: number): Promise<SavedVideo | InvalidUpload> {
  await mkdir(videoDir(), { recursive: true, mode: 0o700 })
  const id = randomUUID()
  const temporary = path.join(videoDir(), `${id}.part`)
  let bytes = 0
  let head = Buffer.alloc(0)
  let tooBig = false
  const inspect = new TransformStream<Uint8Array, Uint8Array>({
    transform(value, controller) {
      bytes += value.byteLength
      if (bytes > maxBytes) { tooBig = true; throw new Error('Video size limit exceeded') }
      if (head.length < 16) head = Buffer.concat([head, Buffer.from(value.subarray(0, 16 - head.length))])
      controller.enqueue(value)
    },
  })
  const output = createWriteStream(temporary, { mode: 0o600 })
  try {
    // Wait for open before processing; an immediately rejected upload must not
    // unlink before the asynchronous file open creates its temporary file.
    await once(output, 'open')
    const target = Writable.toWeb(output) as WritableStream<Uint8Array>
    await body.pipeThrough(inspect).pipeTo(target)
    if (!output.closed) await once(output, 'close')
    const extension = sniff(head)
    if (bytes === 0 || !extension) {
      await unlink(temporary)
      return { error: bytes === 0 ? 'empty' : 'bad_type' }
    }
    const file = `${id}.${extension}`
    await rename(temporary, path.join(videoDir(), file))
    return { file, mime: MIME[extension], bytes }
  } catch {
    output.destroy()
    if (!output.closed) await once(output, 'close').catch(() => undefined)
    await unlink(temporary).catch(() => undefined)
    if (tooBig) return { error: 'too_big' }
    throw new StorageUnavailableError()
  }
}

/** Stream a bounded upload to private Storage; cloud mode never needs a persistent disk. */
export async function saveVideo(body: ReadableStream<Uint8Array>, maxBytes: number): Promise<SavedVideo | InvalidUpload> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) throw new StorageUnavailableError()
  if (getStorageDriver() === 'local') return saveLocalVideo(body, maxBytes)
  const storage = getSupabase().storage.from(VIDEO_BUCKET)
  const reader = body.getReader()
  const pending: Uint8Array[] = []
  let bytes = 0
  let head = Buffer.alloc(0)
  let finished = false
  let tooBig = false
  let sourceFailed = false

  // Read only enough to identify the container before creating a remote object.
  try {
    while (head.length < 16) {
      const value = await reader.read()
      if (value.done) { finished = true; break }
      bytes += value.value.byteLength
      if (bytes > maxBytes) { await reader.cancel(); return { error: 'too_big' } }
      pending.push(value.value)
      head = Buffer.concat([head, Buffer.from(value.value.subarray(0, 16 - head.length))])
    }
  } catch {
    await reader.cancel().catch(() => undefined)
    throw new StorageUnavailableError()
  }
  const extension = sniff(head)
  if (!bytes || !extension) {
    await reader.cancel().catch(() => undefined)
    return { error: bytes ? 'bad_type' : 'empty' }
  }

  const file = `${randomUUID()}.${extension}`
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (pending.length) { controller.enqueue(pending.shift()!); return }
      if (finished) { controller.close(); return }
      try {
        const value = await reader.read()
        if (value.done) { finished = true; controller.close(); return }
        bytes += value.value.byteLength
        if (bytes > maxBytes) {
          tooBig = true
          await reader.cancel()
          controller.error(new Error('Video size limit exceeded'))
          return
        }
        controller.enqueue(value.value)
      } catch {
        sourceFailed = true
        controller.error(new Error('Video upload interrupted'))
      }
    },
    cancel() { return reader.cancel().catch(() => undefined) },
  })
  let uploaded = false
  try {
    // The SDK sets duplex:half for a ReadableStream body on Node.js.
    const { error } = await storage.upload(file, stream, { contentType: MIME[extension], upsert: false, cacheControl: '0' })
    if (!error && finished && !tooBig && !sourceFailed) uploaded = true
  } catch {
    // Storage errors may contain URLs and request details, so only a safe error leaves this module.
  }
  if (!uploaded) {
    await reader.cancel().catch(() => undefined)
    // Also remove after an ambiguous network failure: the server may have committed the upload.
    const cleanup = await storage.remove([file]).catch(() => ({ error: true }))
    if (cleanup.error) throw new StorageUnavailableError()
    if (tooBig) return { error: 'too_big' }
    throw new StorageUnavailableError()
  }
  return { file, mime: MIME[extension], bytes }
}

export async function deleteVideo(file: string | undefined) {
  if (!file || !NAME.test(file)) return
  if (getStorageDriver() === 'local') {
    try { await unlink(path.join(videoDir(), file)) } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw new StorageUnavailableError()
    }
    return
  }
  try {
    const { error } = await getSupabase().storage.from(VIDEO_BUCKET).remove([file])
    if (error) throw new StorageUnavailableError()
  } catch {
    throw new StorageUnavailableError()
  }
}

function byteRange(size: number, header: string | null) {
  let start = 0
  let end = size - 1
  const match = header?.match(/^bytes=(\d*)-(\d*)$/)
  const partial = Boolean(match && (match[1] || match[2]))
  if (partial && match) {
    const first = match[1] ? Number(match[1]) : null
    const last = match[2] ? Number(match[2]) : null
    if ((first !== null && !Number.isSafeInteger(first)) || (last !== null && !Number.isSafeInteger(last))) return { size, start, end, invalid: true as const }
    if (first !== null) { start = first; if (last !== null) end = Math.min(last, end) }
    else if (last !== null) {
      if (last === 0) return { size, start, end, invalid: true as const }
      start = Math.max(0, size - last)
    }
    if (start > end || start >= size) return { size, start, end, invalid: true as const }
  }
  return { size, start, end, partial }
}

function missingObject(error: unknown) {
  if (!error || typeof error !== 'object') return false
  const value = error as { status?: number; statusCode?: string | number; code?: string; message?: string }
  return value.status === 404 || String(value.statusCode) === '404' || value.code === 'NoSuchKey'
    || ((value.status === 400 || String(value.statusCode) === '400') && value.message?.toLowerCase() === 'object not found')
}

/** Proxy an authenticated team's video, with seeking, without exposing a signed Storage URL. */
export async function openVideo(file: string, range: string | null, signal?: AbortSignal) {
  if (!NAME.test(file)) return null
  const mime = MIME[file.split('.').pop()!]
  if (getStorageDriver() === 'local') {
    const full = path.join(videoDir(), file)
    const metadata = await stat(full).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return null
      throw new StorageUnavailableError()
    })
    if (!metadata?.size) return null
    const selected = byteRange(metadata.size, range)
    if (selected.invalid === true) return selected
    const stream = Readable.toWeb(createReadStream(full, { start: selected.start, end: selected.end, signal })) as ReadableStream<Uint8Array>
    return { ...selected, stream, mime }
  }
  try {
    const { data, error } = await getSupabase().storage.from(VIDEO_BUCKET).createSignedUrl(file, 60)
    if (error) { if (missingObject(error)) return null; throw new StorageUnavailableError() }
    if (!data?.signedUrl) throw new StorageUnavailableError()
    // A signed URL is a short-lived capability. It stays on this server and is never returned to the browser.
    const signedUrl = data.signedUrl
    const headSignal = signal ? AbortSignal.any([signal, AbortSignal.timeout(15_000)]) : AbortSignal.timeout(15_000)
    const head = await fetch(signedUrl, { method: 'HEAD', cache: 'no-store', signal: headSignal })
    if (head.status === 404) return null
    if (!head.ok) throw new StorageUnavailableError()
    const size = Number(head.headers.get('content-length'))
    if (!Number.isSafeInteger(size) || size < 1) throw new StorageUnavailableError()
    const selected = byteRange(size, range)
    if (selected.invalid === true) return selected
    const response = await fetch(signedUrl, { cache: 'no-store', signal, headers: selected.partial ? { Range: `bytes=${selected.start}-${selected.end}` } : {} })
    if (!response.ok || !response.body || response.status !== (selected.partial ? 206 : 200)) {
      await response.body?.cancel().catch(() => undefined)
      throw new StorageUnavailableError()
    }
    const expectedBytes = selected.end - selected.start + 1
    const length = response.headers.get('content-length')
    if ((length !== null && Number(length) !== expectedBytes)
      || (selected.partial && response.headers.get('content-range') !== `bytes ${selected.start}-${selected.end}/${size}`)) {
      await response.body.cancel().catch(() => undefined)
      throw new StorageUnavailableError()
    }
    return { ...selected, stream: response.body, mime }
  } catch {
    throw new StorageUnavailableError()
  }
}
