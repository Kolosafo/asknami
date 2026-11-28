import 'server-only'
import { randomInt } from 'node:crypto'
import { freshState, validState, type Db } from './store-state'
import { readLocal, writeLocal } from './store-local'
import { getStorageDriver, getSupabase, StorageUnavailableError } from './supabase'

export * from './store-state'
export { StorageConfigurationError, StorageUnavailableError } from './supabase'

export const STATE_TABLE = 'asknami_state'
const STATE_FIELDS = 'id,revision,data,updated_at'
const MAX_WRITE_ATTEMPTS = 32

type StateRow = { id: 'main'; revision: number; data: Db; updated_at: string }
function row(value: unknown): StateRow {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new StorageUnavailableError()
  const candidate = value as StateRow
  if (candidate.id !== 'main' || !Number.isSafeInteger(candidate.revision) || candidate.revision < 0
    || typeof candidate.updated_at !== 'string' || !Number.isFinite(Date.parse(candidate.updated_at)) || !validState(candidate.data)) {
    throw new StorageUnavailableError()
  }
  return candidate
}

async function guarded<T>(operation: () => PromiseLike<T>): Promise<T> {
  try { return await operation() } catch (error) {
    if (error instanceof StorageUnavailableError) throw error
    throw new StorageUnavailableError()
  }
}

/** Each cloud read gets the committed database state; no process-local cloud cache. */
async function loadCloud(): Promise<StateRow> {
  const client = getSupabase()
  const selected = await guarded(() => client.from(STATE_TABLE).select(STATE_FIELDS).eq('id', 'main').maybeSingle())
  if (selected.error) throw new StorageUnavailableError()
  if (selected.data) return row(selected.data)

  const initial = { id: 'main', revision: 0, data: freshState() }
  const created = await guarded(() => client.from(STATE_TABLE).insert(initial).select(STATE_FIELDS).single())
  if (!created.error && created.data) return row(created.data)
  if (created.error?.code !== '23505') throw new StorageUnavailableError()
  // Another process initialized the singleton first. Its seed data and salt win.
  const existing = await guarded(() => client.from(STATE_TABLE).select(STATE_FIELDS).eq('id', 'main').maybeSingle())
  if (existing.error || !existing.data) throw new StorageUnavailableError()
  return row(existing.data)
}

/** The callback sees a private snapshot; modifying it cannot change stored data. */
export async function read<T>(fn: (db: Db) => T): Promise<T> {
  if (getStorageDriver() === 'local') return readLocal(fn)
  return fn(structuredClone((await loadCloud()).data))
}

/**
 * A callback may run again after a concurrent write. Keep it synchronous and free
 * of external side effects. Return values are released only after the revision
 * check confirms that the corresponding state was committed by PostgreSQL.
 */
export async function write<T>(fn: (db: Db) => T): Promise<T> {
  if (getStorageDriver() === 'local') return writeLocal(fn)
  for (let attempt = 0; attempt < MAX_WRITE_ATTEMPTS; attempt++) {
    const current = await loadCloud()
    if (current.revision >= Number.MAX_SAFE_INTEGER) throw new StorageUnavailableError()
    const draft = structuredClone(current.data)
    const result = fn(draft)
    if (result && typeof (result as { then?: unknown }).then === 'function') {
      void Promise.resolve(result).catch(() => {})
      throw new TypeError('Storage callbacks must be synchronous')
    }
    if (!validState(draft)) throw new StorageUnavailableError()
    const saved = await guarded(() => getSupabase().from(STATE_TABLE).update({
      data: draft, revision: current.revision + 1, updated_at: new Date().toISOString(),
    }).eq('id', 'main').eq('revision', current.revision).select(STATE_FIELDS).maybeSingle())
    if (saved.error) throw new StorageUnavailableError()
    if (saved.data) {
      const committed = row(saved.data)
      if (committed.revision !== current.revision + 1) throw new StorageUnavailableError()
      return result
    }
    // A failed compare-and-swap is contention, never permission to overwrite a
    // newer snapshot. Retry against that snapshot with a small randomized delay.
    await new Promise((resolve) => setTimeout(resolve, Math.min(50, attempt * 3) + randomInt(1, 16)))
  }
  throw new StorageUnavailableError()
}
