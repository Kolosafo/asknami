import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export class StorageUnavailableError extends Error {
  constructor() {
    super('Question storage is temporarily unavailable. Please try again.')
    this.name = 'StorageUnavailableError'
  }
}
export class StorageConfigurationError extends StorageUnavailableError {
  constructor() {
    super()
    this.name = 'StorageConfigurationError'
    this.message = 'Question storage is not configured yet. Please try again later.'
  }
}

let cached: { url: string; key: string; client: SupabaseClient } | undefined

/** Only server modules may use the shared Nami project's privileged credential. */
export function getSupabase(): SupabaseClient {
  const url = process.env.NAMI_SUPABASE_URL?.trim()
  const key = process.env.NAMI_SUPABASE_SECRET_KEY?.trim()
  if (!url || !key || typeof window !== 'undefined') throw new StorageConfigurationError()
  try {
    const parsed = new URL(url)
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname)
    if (parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:')) throw new Error()
    if (parsed.username || parsed.password || parsed.search || parsed.hash || parsed.pathname !== '/') throw new Error()
    if (!key.startsWith('sb_secret_')) {
      const payload = JSON.parse(Buffer.from(key.split('.')[1] || '', 'base64url').toString('utf8')) as { role?: string }
      if (payload.role !== 'service_role') throw new Error()
    }
  } catch {
    throw new StorageConfigurationError()
  }
  if (!cached || cached.url !== url || cached.key !== key) {
    cached = {
      url, key,
      client: createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
      }),
    }
  }
  return cached.client
}

export function getStorageDriver(): 'supabase' | 'local' {
  const driver = process.env.ASKNAMI_STORAGE_DRIVER || 'supabase'
  if (driver !== 'supabase' && driver !== 'local') throw new StorageConfigurationError()
  return driver
}
