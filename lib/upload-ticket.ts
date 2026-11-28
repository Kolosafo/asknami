import 'server-only'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

/*
 * A direct video upload happens in two requests: /api/video/start issues an upload link and
 * this ticket; /api/video/complete records the question. The ticket ties the second request
 * to the file and the device of the first, and expires with the upload link (two hours).
 * It is signed with a server-only key, so a browser can neither forge one nor change it.
 */

const LIFETIME_MS = 2 * 60 * 60 * 1000

function key(): Buffer {
  const secret = process.env.NAMI_SUPABASE_SECRET_KEY || process.env.ADMIN_PASSWORD || ''
  if (secret.length < 12) throw new Error('No server secret for upload tickets')
  return createHash('sha256').update(`asknami-upload-ticket:${secret}`).digest()
}

const deviceTag = (deviceId: string) => createHash('sha256').update(deviceId).digest('hex').slice(0, 24)

export function issueTicket(file: string, deviceId: string): string {
  const body = Buffer.from(JSON.stringify({ f: file, d: deviceTag(deviceId), e: Date.now() + LIFETIME_MS })).toString('base64url')
  const mac = createHmac('sha256', key()).update(body).digest('base64url')
  return `${body}.${mac}`
}

/** The file a ticket was issued for, or null when it is forged, expired, or from another device. */
export function readTicket(ticket: string, deviceId: string): string | null {
  const [body, mac] = ticket.split('.')
  if (!body || !mac) return null
  const expected = createHmac('sha256', key()).update(body).digest()
  const given = Buffer.from(mac, 'base64url')
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as { f?: unknown; d?: unknown; e?: unknown }
    if (typeof data.f !== 'string' || data.d !== deviceTag(deviceId) || typeof data.e !== 'number' || data.e < Date.now()) return null
    return data.f
  } catch {
    return null
  }
}
