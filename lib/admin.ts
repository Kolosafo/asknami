import 'server-only'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

/*
 * The team dashboard is protected by one shared password (ADMIN_PASSWORD).
 * A successful sign-in sets a signed, http-only cookie valid for 12 hours.
 * Changing the password signs everyone out.
 */

const COOKIE = 'an_admin'
const HOURS = 12

export function adminConfigured(): boolean {
  return (process.env.ADMIN_PASSWORD ?? '').length >= 12
}

function key(): Buffer {
  return createHash('sha256').update(`asknami-admin:${process.env.ADMIN_PASSWORD ?? ''}`).digest()
}

function sign(value: string): string {
  return createHmac('sha256', key()).update(value).digest('hex')
}

function same(a: string, b: string): boolean {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export function passwordMatches(input: string): boolean {
  if (!adminConfigured()) return false
  // Compare digests so the comparison takes the same time whatever the input length.
  const a = createHash('sha256').update(input).digest('hex')
  const b = createHash('sha256').update(process.env.ADMIN_PASSWORD ?? '').digest('hex')
  return same(a, b)
}

export async function startSession() {
  const expires = Date.now() + HOURS * 3600 * 1000
  const value = `${expires}.${sign(String(expires))}`
  ;(await cookies()).set(COOKIE, value, {
    httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: HOURS * 3600,
  })
}

export async function endSession() {
  ;(await cookies()).delete(COOKIE)
}

export async function isAdmin(): Promise<boolean> {
  if (!adminConfigured()) return false
  const value = (await cookies()).get(COOKIE)?.value ?? ''
  const [expires, mac] = value.split('.')
  if (!expires || !mac || Number(expires) < Date.now()) return false
  return same(mac, sign(expires))
}

/* Sign-in attempts: at most 8 per address per 15 minutes, held in memory. */
const attempts = new Map<string, number[]>()
export function allowAttempt(ip: string): boolean {
  const now = Date.now()
  const recent = (attempts.get(ip) ?? []).filter((t) => now - t < 15 * 60 * 1000)
  if (recent.length >= 8) { attempts.set(ip, recent); return false }
  recent.push(now)
  attempts.set(ip, recent)
  return true
}
