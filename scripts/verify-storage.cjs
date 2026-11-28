/* eslint-disable @typescript-eslint/no-require-imports */
// SDK double only: this test never loads .env files or contacts a live project.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const Module = require('node:module')
const root = path.resolve(__dirname, '..')
const ts = require('typescript')
const originalLoad = Module._load
const originalResolve = Module._resolveFilename
const originalLoader = require.extensions['.ts']
const keys = ['ASKNAMI_STORAGE_DRIVER', 'ASKNAMI_DATA_DIR', 'NAMI_SUPABASE_URL', 'NAMI_SUPABASE_SECRET_KEY', 'SUPABASE_URL', 'SUPABASE_SECRET_KEY']
const environment = Object.fromEntries(keys.map(key => [key, process.env[key]]))
let state = null
let calls = 0
let creates = 0
let conflicts = 0
let updates = 0
let denyRead = false
let denyWrite = false
let neverCommit = false
let throwNetwork = false

class Query {
  constructor(table) { assert.equal(table, 'asknami_state'); this.action = 'select'; this.filters = []; calls++ }
  select(fields) { assert.equal(fields, 'id,revision,data,updated_at'); return this }
  eq(field, value) { this.filters.push([field, value]); return this }
  insert(value) { this.action = 'insert'; this.value = value; return this }
  update(value) { this.action = 'update'; this.value = value; return this }
  single() { return this.run() }
  maybeSingle() { return this.run() }
  async run() {
    await new Promise(resolve => setTimeout(resolve, Math.floor(Math.random() * 4)))
    if (throwNetwork) throw new Error('A raw SDK error must not escape')
    if (this.action === 'select') {
      if (denyRead) return { data: null, error: { code: '42P01', message: 'private database details' } }
      return { data: structuredClone(state), error: null }
    }
    if (denyWrite) return { data: null, error: { code: '42501', message: 'private database details' } }
    if (this.action === 'insert') {
      if (state) return { data: null, error: { code: '23505' } }
      assert.equal(this.value.id, 'main')
      assert.equal(this.value.revision, 0)
      state = { ...structuredClone(this.value), updated_at: new Date().toISOString() }
      creates++
      return { data: structuredClone(state), error: null }
    }
    updates++
    assert(this.filters.some(([key, value]) => key === 'id' && value === 'main'))
    const expected = this.filters.find(([key]) => key === 'revision')?.[1]
    assert(Number.isSafeInteger(expected), 'A cloud write must compare the current revision')
    if (neverCommit || state.revision !== expected) { conflicts++; return { data: null, error: null } }
    assert.equal(this.value.revision, expected + 1)
    state = { ...state, ...structuredClone(this.value) }
    return { data: structuredClone(state), error: null }
  }
}
const client = { from: table => new Query(table) }
Module._load = function(name, ...rest) {
  if (name === 'server-only') return {}
  if (name === '@supabase/supabase-js') return { createClient(url, key, options) {
    assert.equal(url, 'https://fixture.invalid')
    assert.equal(key, 'sb_secret_fixture_only')
    assert.equal(options.auth.persistSession, false)
    assert.equal(options.auth.autoRefreshToken, false)
    return client
  } }
  return originalLoad.call(this, name, ...rest)
}
Module._resolveFilename = function(name, parent, ...rest) {
  return originalResolve.call(this, name.startsWith('@/') ? path.join(root, name.slice(2)) : name, parent, ...rest)
}
require.extensions['.ts'] = function(module, filename) {
  module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText, filename)
}

async function verify() {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'asknami-storage-'))
  const privatePath = path.join(temporary, 'local')
  process.env.ASKNAMI_DATA_DIR = privatePath
  delete process.env.ASKNAMI_STORAGE_DRIVER
  delete process.env.NAMI_SUPABASE_URL
  delete process.env.NAMI_SUPABASE_SECRET_KEY
  process.env.SUPABASE_URL = 'https://inherited.invalid'
  process.env.SUPABASE_SECRET_KEY = 'sb_secret_inherited'
  try {
    const storage = require(path.join(root, 'lib/store.ts'))
    const config = require(path.join(root, 'lib/supabase.ts'))
    const { validState, freshState } = storage
    assert.equal(config.getStorageDriver(), 'supabase')
    await assert.rejects(storage.read(() => null), config.StorageConfigurationError)
    assert.equal(calls, 0, 'Missing Nami credentials must not use generic inherited credentials')
    assert(!fs.existsSync(privatePath), 'Supabase failures must not initialize a local fallback')
    process.env.NAMI_SUPABASE_URL = 'https://fixture.invalid'
    process.env.NAMI_SUPABASE_SECRET_KEY = `a.${Buffer.from(JSON.stringify({role:'anon'})).toString('base64url')}.c`
    await assert.rejects(storage.read(() => null), config.StorageConfigurationError)
    process.env.NAMI_SUPABASE_SECRET_KEY = 'sb_secret_fixture_only'

    const initialized = await Promise.all(Array.from({length: 24}, () => storage.read(db => ({ salt: db.salt, count: db.answers.length }))))
    assert.equal(creates, 1, 'Concurrent initialization must preserve one seed state and salt')
    assert(initialized.every(item => item.count === 10 && item.salt === state.data.salt))
    assert(validState(state.data))

    const results = await Promise.all(Array.from({length: 30}, (_, index) => storage.write(db => {
      const id = db.next_id++
      db.suggestions.push({ id, text: `Concurrent fixture ${index}`, topic: '', lang: 'en', created_at: new Date().toISOString() })
      return { id, text: `Concurrent fixture ${index}` }
    })))
    assert.equal(state.data.suggestions.length, 30, 'Concurrent writes must preserve every submission')
    assert.equal(new Set(results.map(value => value.id)).size, 30, 'Returned IDs must describe the committed callback execution')
    for (const result of results) assert(state.data.suggestions.some(value => value.id === result.id && value.text === result.text))
    assert(conflicts > 0, 'The test must actually exercise CAS conflicts')

    // Represent a write by another app instance. The next read must observe it.
    state.data.suggestions.push({ id: state.data.next_id++, text: 'Other instance', topic: '', lang: 'ha', created_at: new Date().toISOString() })
    state.revision++
    assert.equal(await storage.read(db => db.suggestions.at(-1).text), 'Other instance')
    await storage.read(db => { db.suggestions.length = 0 })
    assert.equal(state.data.suggestions.length, 31, 'A read callback must not mutate persisted state')

    const beforeThrow = JSON.stringify(state)
    await assert.rejects(storage.write(() => { throw new Error('callback fixture') }), /callback fixture/)
    assert.equal(JSON.stringify(state), beforeThrow)
    await assert.rejects(storage.write(async db => { db.suggestions.length = 0; return true }), /must be synchronous/)
    await assert.rejects(storage.write(async () => { throw new Error('async callback fixture') }), /must be synchronous/)
    assert.equal(JSON.stringify(state), beforeThrow)
    await new Promise(resolve => setImmediate(resolve))

    const intact = structuredClone(state)
    state.data.next_id = 1
    const corrupted = JSON.stringify(state)
    await assert.rejects(storage.read(db => db.questions), config.StorageUnavailableError)
    await assert.rejects(storage.write(() => true), config.StorageUnavailableError)
    assert.equal(JSON.stringify(state), corrupted, 'Invalid data must never be overwritten or silently reseeded')
    state = structuredClone(intact)
    denyRead = true
    await assert.rejects(storage.read(() => null), config.StorageUnavailableError)
    denyRead = false
    denyWrite = true
    await assert.rejects(storage.write(db => { db.next_id++; return 'must not be returned' }), config.StorageUnavailableError)
    denyWrite = false
    assert.deepEqual(state, intact)
    throwNetwork = true
    await assert.rejects(storage.read(() => null), error => error instanceof config.StorageUnavailableError && !error.message.includes('raw SDK'))
    throwNetwork = false
    neverCommit = true
    const previousUpdates = updates
    await assert.rejects(storage.write(() => 'must not be returned'), config.StorageUnavailableError)
    assert.equal(updates - previousUpdates, 32, 'Unbounded contention must fail after a finite retry budget')
    neverCommit = false
    assert.deepEqual(state, intact)
    state.revision = Number.MAX_SAFE_INTEGER
    await assert.rejects(storage.write(() => true), config.StorageUnavailableError)
    state = structuredClone(intact)
    assert(!fs.existsSync(privatePath), 'No cloud path may write to disk')

    // Corrupt graph relationships and duplicate IDs are rejected before writes.
    const broken = freshState()
    broken.answers.push(structuredClone(broken.answers[0]))
    assert.equal(validState(broken), false)
    const brokenQuota = freshState()
    brokenQuota.quota['not-a-day'] = { counter: 1 }
    assert.equal(validState(brokenQuota), false)

    process.env.ASKNAMI_STORAGE_DRIVER = 'local'
    assert.equal(await storage.read(db => db.answers.length), 10)
    await storage.write(db => {
      db.suggestions.push({ id: db.next_id++, text: 'Local fixture', topic: '', lang: 'en', created_at: new Date().toISOString() })
    })
    const file = path.join(privatePath, 'asknami.json')
    assert.equal(fs.statSync(privatePath).mode & 0o777, 0o700)
    assert.equal(fs.statSync(file).mode & 0o777, 0o600)
    globalThis.__asknamiLocalStores.clear()
    assert.equal(await storage.read(db => db.suggestions[0].text), 'Local fixture', 'Explicit local state must survive a fresh load')
    assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).suggestions.length, 1)
    process.env.ASKNAMI_STORAGE_DRIVER = 'unsupported'
    await assert.rejects(storage.read(() => null), config.StorageConfigurationError)
    console.log('PASS: configuration isolation; concurrent singleton initialization; 30 conflicting CAS writes without lost forms or incorrect IDs; cross-instance freshness; immutable reads; callback failure/async rejection; corrupt state preservation; sanitized SDK errors; bounded retries; no cloud fallback; explicit local persistence and private permissions. No live project contacted.')
  } finally {
    for (const key of keys) {
      if (environment[key] === undefined) delete process.env[key]
      else process.env[key] = environment[key]
    }
    Module._load = originalLoad
    Module._resolveFilename = originalResolve
    if (originalLoader) require.extensions['.ts'] = originalLoader
    else delete require.extensions['.ts']
    fs.rmSync(temporary, { recursive: true, force: true })
  }
}
verify().catch(error => { console.error(error); process.exitCode = 1 })
