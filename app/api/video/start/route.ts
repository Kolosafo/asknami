import { mayAsk, quotaFor } from '@/lib/engine'
import { isLang, t } from '@/lib/i18n'
import { clientIp, deviceId, noStore, readForm, sameOrigin, storageErrorResponse } from '@/lib/request'
import { videoMaxMb, videoMaxSeconds } from '@/lib/site'
import { read } from '@/lib/store'
import { getStorageDriver } from '@/lib/supabase'
import { durationLabel } from '@/lib/types'
import { issueTicket } from '@/lib/upload-ticket'
import { createDirectUpload, sweepAbandonedUploads } from '@/lib/video'

export const runtime = 'nodejs'

/**
 * Step 1 of a video question: check the allowance and size, then hand the browser a one-time
 * link to upload straight to private Storage. With local storage there is no hosting body
 * limit, so the browser posts the video to /api/video instead.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden' }, { status: 403, headers: noStore })
  const form = await readForm(request)
  const lang = isLang(form?.lang) ? form.lang : 'en'
  const bytes = Number(form?.bytes)
  const seconds = Math.max(0, Math.round(Number(form?.seconds) || 0))
  const mb = videoMaxMb()

  if (!Number.isSafeInteger(bytes) || bytes < 1) return Response.json({ error: t(lang, 'video.bad_type') }, { status: 400, headers: noStore })
  if (bytes > mb * 1024 * 1024) return Response.json({ error: t(lang, 'video.too_big', { mb }) }, { status: 413, headers: noStore })
  if (seconds > videoMaxSeconds() + 5) {
    return Response.json({ error: t(lang, 'video.too_long', { s: durationLabel(lang, videoMaxSeconds()) }) }, { status: 413, headers: noStore })
  }

  try {
    if (getStorageDriver() === 'local') return Response.json({ mode: 'server' }, { headers: noStore })
    const device = (await deviceId(true))!
    const ip = await clientIp()
    const allowed = await mayAsk(device, ip)
    if (allowed !== 'ok') {
      return Response.json(
        { error: t(lang, allowed === 'device' ? 'quota.none' : 'error.busy'), browse: '/faq', quota: await quotaFor(device) },
        { status: 429, headers: noStore },
      )
    }
    const upload = await createDirectUpload(form?.type ?? '')
    // Tidy away uploads from earlier visits that were never completed.
    const referenced = await read((db) => new Set(db.questions.flatMap((q) => (q.video?.file ? [q.video.file] : []))))
    await sweepAbandonedUploads(referenced)
    return Response.json(
      { mode: 'direct', url: upload.url, contentType: upload.contentType, ticket: issueTicket(upload.file, device) },
      { headers: noStore },
    )
  } catch (error) {
    return storageErrorResponse(error, lang)
  }
}
