import 'server-only'
import { randomUUID } from 'node:crypto'
import { chmod, mkdir, open, readFile, rename, unlink } from 'node:fs/promises'
import path from 'node:path'
import { dataDir, freshState, validState, type Db } from './store-state'
import { StorageUnavailableError } from './supabase'

type Shared = { cache: Db | null; loading: Promise<Db> | null; chain: Promise<unknown> }
const scope = globalThis as typeof globalThis & { __asknamiLocalStores?: Map<string, Shared> }
const stores = scope.__asknamiLocalStores ??= new Map<string, Shared>()
function shared() {
  const location = dataDir()
  let store = stores.get(location)
  if (!store) { store = { cache: null, loading: null, chain: Promise.resolve() }; stores.set(location, store) }
  return store
}
const filename = () => path.join(dataDir(), 'asknami.json')

async function persist(db: Db) {
  await mkdir(dataDir(), { recursive: true, mode: 0o700 })
  const file = filename()
  const temporary = `${file}.${randomUUID()}.tmp`
  try {
    const handle = await open(temporary, 'wx', 0o600)
    try { await handle.writeFile(JSON.stringify(db)); await handle.sync() } finally { await handle.close() }
    await rename(temporary, file)
    await chmod(file, 0o600)
  } catch (error) {
    await unlink(temporary).catch(() => {})
    throw error
  }
}
async function load(store: Shared): Promise<Db> {
  if (store.cache) return store.cache
  if (store.loading) return store.loading
  store.loading = (async () => {
    let db: unknown
    try { db = JSON.parse(await readFile(filename(), 'utf8')) } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      db = freshState()
      await persist(db as Db)
    }
    if (!validState(db)) throw new StorageUnavailableError()
    store.cache = db
    return db
  })()
  try { return await store.loading } finally { store.loading = null }
}

export async function readLocal<T>(fn: (db: Db) => T): Promise<T> {
  const store = shared()
  await store.chain.catch(() => {})
  return fn(structuredClone(await load(store)))
}
export function writeLocal<T>(fn: (db: Db) => T): Promise<T> {
  const store = shared()
  const run = store.chain.catch(() => {}).then(async () => {
    const draft = structuredClone(await load(store))
    const result = fn(draft)
    if (result && typeof (result as { then?: unknown }).then === 'function') {
      void Promise.resolve(result).catch(() => {})
      throw new TypeError('Storage callbacks must be synchronous')
    }
    if (!validState(draft)) throw new StorageUnavailableError()
    await persist(draft)
    store.cache = draft
    return result
  })
  store.chain = run
  return run
}
