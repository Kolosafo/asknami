/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS loader interception isolates server modules from live credentials. */
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const Module = require('node:module')

const root = path.resolve(__dirname, '..')
const appRequire = Module.createRequire(path.join(root, 'package.json'))
const ts = appRequire('typescript')
const originalLoad = Module._load
const originalResolve = Module._resolveFilename
const originalTypeScript = require.extensions['.ts']
const originalFetch = global.fetch
const objects = new Map()
let directory
let driver = 'supabase'
let uploadFails = false
let removeFails = false
let headFails = false
let configured = true
let allowed = 'ok'
let recordMode = 'ok'
let authenticated = false
let calls = 0
let openedFile = ''
let publicUrlReturned = false

class StorageUnavailableError extends Error { constructor() { super('Storage temporarily unavailable'); this.name = 'StorageUnavailableError' } }
class StorageConfigurationError extends StorageUnavailableError {}
class QuestionQuotaError extends Error { constructor(reason) { super('Quota exceeded'); this.reason = reason } }
const storage = {
  async upload(file, stream, options) {
    assert.equal(options.upsert, false)
    assert(options.contentType.startsWith('video/'))
    const chunks = []
    try {
      const reader = stream.getReader()
      for (;;) { const next = await reader.read(); if (next.done) break; chunks.push(Buffer.from(next.value)) }
      objects.set(file, Buffer.concat(chunks))
      return uploadFails ? { error: { message: 'Synthetic transport failure' } } : { error: null, data: { path: file } }
    } catch {
      objects.set(file, Buffer.concat(chunks))
      return { error: { message: 'Synthetic interrupted upload' } }
    }
  },
  async remove(files) {
    if (removeFails) return { error: { message: 'Synthetic cleanup failure' } }
    for (const file of files) objects.delete(file)
    return { error: null, data: [] }
  },
  async createSignedUrl(file, seconds) {
    assert.equal(seconds, 60)
    calls++
    if (!objects.has(file)) return { error: { status: 404 } }
    return { error: null, data: { signedUrl: `https://storage.example.invalid/private/${file}?token=private-server-capability` } }
  },
}
const supabase = {
  StorageUnavailableError, StorageConfigurationError,
  getStorageDriver: () => driver,
  getSupabase() {
    if (!configured) throw new StorageConfigurationError()
    return { storage: { from(bucket) { assert.equal(bucket, 'asknami-videos'); return storage } } }
  },
}
const engine = {
  QuestionQuotaError,
  async mayAsk() { return allowed },
  async quotaFor() { return { limit: 1, left: 0 } },
  async recordVideoQuestion(note, lang, video) {
    if (recordMode === 'quota') throw new QuestionQuotaError('device')
    if (recordMode === 'fail') throw new StorageUnavailableError()
    return { source: 'video', report: 'NM-ABCDEF', escalation: 'NM-ABCDEF', note, lang, video: { bytes: video.bytes } }
  },
}
const store = {
  dataDir: () => directory,
  normaliseRef: value => value.toUpperCase(),
  async read(fn) { return fn({ questions: [{ ref: 'NM-ABCDEF', video: { file: openedFile } }] }) },
}
Module._resolveFilename = function(name, parent, ...args) {
  return originalResolve.call(this, name.startsWith('@/') ? path.join(root, name.slice(2)) : name, parent, ...args)
}
Module._load = function(name, parent, ...args) {
  if (name === 'server-only') return {}
  const resolved = Module._resolveFilename(name, parent)
  if (resolved === path.join(root, 'lib/supabase.ts')) return supabase
  if (resolved === path.join(root, 'lib/store.ts')) return store
  if (resolved === path.join(root, 'lib/engine.ts')) return engine
  if (resolved === path.join(root, 'lib/admin.ts')) return { async isAdmin() { return authenticated } }
  if (resolved === path.join(root, 'lib/request.ts')) return {
    async deviceId() { return 'synthetic-device' }, async clientIp() { return '127.0.0.1' },
    noStore: { 'Cache-Control': 'no-store' }, sameOrigin: () => true,
  }
  return originalLoad.call(this, name, parent, ...args)
}
require.extensions['.ts'] = (module, filename) => {
  const code = require('node:fs').readFileSync(filename, 'utf8')
  module._compile(ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText, filename)
}
global.fetch = async (url, options = {}) => {
  assert(url.startsWith('https://storage.example.invalid/private/'))
  const file = new URL(url).pathname.split('/').pop()
  const value = objects.get(file)
  if (!value) return new Response(null, { status: 404 })
  if (options.method === 'HEAD') return new Response(null, { status: headFails ? 503 : 200, headers: { 'Content-Length': String(value.length) } })
  const range = options.headers?.Range
  if (range) {
    const [, start, end] = range.match(/^bytes=(\d+)-(\d+)$/)
    const bytes = value.subarray(Number(start), Number(end) + 1)
    return new Response(bytes, { status: 206, headers: { 'Content-Length': String(bytes.length), 'Content-Range': `bytes ${start}-${end}/${value.length}` } })
  }
  return new Response(value, { headers: { 'Content-Length': String(value.length) } })
}

const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom'), Buffer.alloc(44, 4)])
function body(chunks) { return new ReadableStream({ start(controller) { for (const chunk of chunks) controller.enqueue(chunk); controller.close() } }) }
function request(bytes = mp4, headers = {}) { return new Request('http://localhost/api/video', { method: 'POST', headers: { 'Content-Type': 'video/mp4', ...headers }, body: bytes }) }
async function streamBytes(opened) { return Buffer.from(await new Response(opened.stream).arrayBuffer()) }

async function verify() {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), 'asknami-video-'))
  try {
    const video = require(path.join(root, 'lib/video.ts'))
    const route = require(path.join(root, 'app/api/video/route.ts'))
    const adminRoute = require(path.join(root, 'app/admin/video/[ref]/route.ts'))
    const saved = await video.saveVideo(body([mp4.subarray(0, 5), mp4.subarray(5, 10), mp4.subarray(10)]), 1024)
    assert.equal(saved.mime, 'video/mp4')
    assert.equal(saved.bytes, mp4.length)
    assert.deepEqual(objects.get(saved.file), mp4)
    const full = await video.openVideo(saved.file, null)
    assert.equal(full.partial, false)
    assert.deepEqual(await streamBytes(full), mp4)
    const range = await video.openVideo(saved.file, 'bytes=4-11')
    assert.equal(range.partial, true)
    assert.deepEqual(await streamBytes(range), mp4.subarray(4, 12))
    const suffix = await video.openVideo(saved.file, 'bytes=-8')
    assert.deepEqual(await streamBytes(suffix), mp4.subarray(mp4.length - 8))
    for (const invalid of ['bytes=999-', 'bytes=10-2', 'bytes=-0', 'bytes=999999999999999999999-']) {
      assert.equal((await video.openVideo(saved.file, invalid)).invalid, true)
    }
    assert.equal(await video.openVideo('../outside.mp4', null), null)
    assert.equal(await video.openVideo('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.mp4', null), null)
    headFails = true
    await assert.rejects(video.openVideo(saved.file, null), StorageUnavailableError)
    headFails = false

    // A signed URL must remain server-side, and unauthorized requests must not even sign one.
    openedFile = saved.file
    const initialCalls = calls
    assert.equal((await adminRoute.GET(new Request('http://localhost/admin/video/NM-ABCDEF'), { params: Promise.resolve({ ref: 'NM-ABCDEF' }) })).status, 404)
    assert.equal(calls, initialCalls)
    authenticated = true
    const admin = await adminRoute.GET(new Request('http://localhost/admin/video/NM-ABCDEF', { headers: { Range: 'bytes=0-7' } }), { params: Promise.resolve({ ref: 'NM-ABCDEF' }) })
    assert.equal(admin.status, 206)
    assert.equal(admin.headers.get('Content-Range'), `bytes 0-7/${mp4.length}`)
    publicUrlReturned ||= [...admin.headers.values()].some(value => value.includes('private-server-capability'))
    assert.deepEqual(Buffer.from(await admin.arrayBuffer()), mp4.subarray(0, 8))
    const invalidAdmin = await adminRoute.GET(new Request('http://localhost/admin/video/NM-ABCDEF', { headers: { Range: 'bytes=900-' } }), { params: Promise.resolve({ ref: 'NM-ABCDEF' }) })
    assert.equal(invalidAdmin.status, 416)
    assert.equal(publicUrlReturned, false)
    await video.deleteVideo(saved.file)
    assert.equal(objects.size, 0)

    assert.deepEqual(await video.saveVideo(body([]), 1024), { error: 'empty' })
    assert.deepEqual(await video.saveVideo(body([Buffer.from('this is not a video')]), 1024), { error: 'bad_type' })
    assert.deepEqual(await video.saveVideo(body([mp4]), 10), { error: 'too_big' })
    assert.deepEqual(await video.saveVideo(body([mp4.subarray(0, 16), Buffer.alloc(100)]), 32), { error: 'too_big' })
    assert.equal(objects.size, 0)
    const interrupted = new ReadableStream({ start(controller) { controller.enqueue(mp4.subarray(0, 16)) }, pull(controller) { controller.error(new Error('Synthetic interrupted source')) } })
    await assert.rejects(video.saveVideo(interrupted, 1024), StorageUnavailableError)
    assert.equal(objects.size, 0)
    uploadFails = true
    await assert.rejects(video.saveVideo(body([mp4]), 1024), StorageUnavailableError)
    assert.equal(objects.size, 0)
    uploadFails = false
    const forRemoval = await video.saveVideo(body([mp4]), 1024)
    removeFails = true
    await assert.rejects(video.deleteVideo(forRemoval.file), StorageUnavailableError)
    removeFails = false
    await video.deleteVideo(forRemoval.file)
    assert.equal(objects.size, 0)

    for (const [brand, mime] of [['qt  ', 'video/quicktime'], ['3gp5', 'video/3gpp']]) {
      const bytes = Buffer.from(mp4); bytes.write(brand, 8)
      const entry = await video.saveVideo(body([bytes]), 1024)
      assert.equal(entry.mime, mime)
      await video.deleteVideo(entry.file)
    }
    const webm = await video.saveVideo(body([Buffer.from([0x1a, 0x45, 0xdf, 0xa3])]), 1024)
    assert.equal(webm.mime, 'video/webm')
    await video.deleteVideo(webm.file)

    // Both database failures and a concurrent quota rejection must remove an already-uploaded video.
    recordMode = 'fail'
    assert.equal((await route.POST(request())).status, 503)
    assert.equal(objects.size, 0)
    recordMode = 'quota'
    assert.equal((await route.POST(request())).status, 429)
    assert.equal(objects.size, 0)
    recordMode = 'ok'; allowed = 'device'
    assert.equal((await route.POST(request())).status, 429)
    assert.equal(objects.size, 0)
    allowed = 'ok'; configured = false
    assert.equal((await route.POST(request())).status, 503)
    configured = true
    assert.equal((await route.POST(request(Buffer.from('not a valid file')))).status, 415)
    assert.equal((await route.POST(request(mp4, { 'Content-Length': String(100 * 1024 * 1024) }))).status, 413)
    const accepted = await route.POST(request())
    assert.equal(accepted.status, 200)
    assert.equal((await accepted.json()).source, 'video')
    assert.equal(objects.size, 1)
    for (const file of objects.keys()) await video.deleteVideo(file)

    // Explicit local mode retains bounded streaming and seeking for isolated development.
    driver = 'local'
    const local = await video.saveVideo(body([mp4]), 1024)
    assert.equal((await fs.stat(path.join(directory, 'videos', local.file))).mode & 0o777, 0o600)
    assert.deepEqual(await streamBytes(await video.openVideo(local.file, 'bytes=2-6')), mp4.subarray(2, 7))
    assert.deepEqual(await video.saveVideo(body([mp4]), 10), { error: 'too_big' })
    await video.deleteVideo(local.file)
    assert.deepEqual(await fs.readdir(path.join(directory, 'videos')), [])
    console.log('PASS: bounded streamed private video uploads; header validation; MP4/MOV/3GP/WebM; interrupted/oversize cleanup; private range playback; unauthorized access denied; server-only signed URLs; database/quota race cleanup; explicit local mode. No live Supabase requests made.')
  } finally {
    await fs.rm(directory, { recursive: true, force: true })
    Module._load = originalLoad
    Module._resolveFilename = originalResolve
    if (originalTypeScript) require.extensions['.ts'] = originalTypeScript
    else delete require.extensions['.ts']
    global.fetch = originalFetch
  }
}
verify().catch(error => { console.error(error); process.exitCode = 1 })
