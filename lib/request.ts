import 'server-only'
import { randomBytes } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { isLang, t, type Lang } from './i18n'
import { StorageUnavailableError } from './supabase'

export const DEVICE_COOKIE = 'an_dev'
export const LANG_COOKIE = 'an_lang'
const YEAR = 60 * 60 * 24 * 365

/** The random id that carries the daily allowance. Created on first question. */
export async function deviceId(create: boolean): Promise<string | null> {
  const jar = await cookies()
  const existing = jar.get(DEVICE_COOKIE)?.value
  if (existing && /^[a-f0-9]{32}$/.test(existing)) return existing
  if (!create) return null
  const id = randomBytes(16).toString('hex')
  jar.set(DEVICE_COOKIE, id, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: YEAR, path: '/' })
  return id
}

export async function clientIp(): Promise<string> {
  const h = await headers()
  return (h.get('x-forwarded-for')?.split(',')[0] || h.get('x-real-ip') || '').trim()
}

/** Language from ?lang=, then the cookie the proxy sets from it, then English. */
export async function pageLang(searchParams?: Promise<Record<string, string | string[] | undefined>>): Promise<Lang> {
  const sp = searchParams ? await searchParams : {}
  const q = Array.isArray(sp.lang) ? sp.lang[0] : sp.lang
  if (isLang(q)) return q
  const c = (await cookies()).get(LANG_COOKIE)?.value
  return isLang(c) ? c : 'en'
}

export async function readForm(request: Request): Promise<Record<string, string> | null> {
  try {
    const type = request.headers.get('content-type') || ''
    const raw = type.includes('application/json') ? await request.json() : Object.fromEntries(await request.formData())
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
    const out: Record<string, string> = {}
    for (const [k, v] of Object.entries(raw)) if (typeof v === 'string') out[k] = v
    return out
  } catch {
    return null
  }
}

/** Reject posts from other sites: a browser always sends Origin on a cross-site POST. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    return new URL(origin).host === new URL(request.url).host || new URL(origin).host === request.headers.get('host')
  } catch {
    return false
  }
}

export const noStore = { 'Cache-Control': 'no-store' }

/** A failed storage operation never reports a successful form submission. */
export function storageErrorResponse(error: unknown, lang: Lang): Response {
  if (!(error instanceof StorageUnavailableError)) throw error
  console.error('Ask Nami storage unavailable:', error.name)
  return Response.json({ ok: false, error: t(lang, 'error.network') }, { status: 503, headers: noStore })
}
