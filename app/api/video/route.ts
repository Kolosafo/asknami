import { mayAsk, quotaFor, QuestionQuotaError, recordVideoQuestion } from '@/lib/engine'
import { isLang, t } from '@/lib/i18n'
import { clientIp, deviceId, noStore, sameOrigin } from '@/lib/request'
import { MAX_QUESTION, videoMaxMb, videoMaxSeconds } from '@/lib/site'
import { durationLabel } from '@/lib/types'
import { deleteVideo, saveVideo } from '@/lib/video'
import { StorageUnavailableError } from '@/lib/supabase'

export const runtime = 'nodejs'

/* Raw request bodies stream to private Storage. Keep proxy.ts skipping /api so
   the proxy does not buffer and truncate large video questions. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden' }, { status: 403, headers: noStore })
  const lang = isLang(request.headers.get('x-lang')) ? (request.headers.get('x-lang') as 'en' | 'ha') : 'en'
  const maxBytes = videoMaxMb() * 1024 * 1024
  const mb = videoMaxMb()

  if (!(request.headers.get('content-type') || '').startsWith('video/') || !request.body) {
    return Response.json({ error: t(lang, 'video.bad_type') }, { status: 415, headers: noStore })
  }
  const declared = Number(request.headers.get('content-length') || 0)
  if (declared > maxBytes) return Response.json({ error: t(lang, 'video.too_big', { mb }) }, { status: 413, headers: noStore })

  let note = ''
  try { note = decodeURIComponent(request.headers.get('x-note') || '') } catch { note = '' }
  note = Array.from(note.replace(/\s+/g, ' ').trim()).slice(0, MAX_QUESTION).join('')
  const seconds = Math.max(0, Math.round(Number(request.headers.get('x-duration')) || 0))
  if (seconds > videoMaxSeconds() + 5) {
    return Response.json({ error: t(lang, 'video.too_long', { s: durationLabel(lang, videoMaxSeconds()) }) }, { status: 413, headers: noStore })
  }

  let uploaded: string | undefined
  try {
    const device = (await deviceId(true))!
    const ip = await clientIp()
    const allowed = await mayAsk(device, ip)
    if (allowed !== 'ok') {
      return Response.json(
        { error: t(lang, allowed === 'device' ? 'quota.none' : 'error.busy'), browse: '/faq', quota: await quotaFor(device) },
        { status: 429, headers: noStore },
      )
    }

    const saved = await saveVideo(request.body, maxBytes)
    if ('error' in saved) {
      const status = saved.error === 'too_big' ? 413 : 415
      return Response.json({ error: saved.error === 'too_big' ? t(lang, 'video.too_big', { mb }) : t(lang, 'video.bad_type') }, { status, headers: noStore })
    }
    uploaded = saved.file
    const result = await recordVideoQuestion(note, lang, { ...saved, seconds }, device, ip)
    uploaded = undefined
    return Response.json(result, { headers: noStore })
  } catch (error) {
    if (uploaded) {
      try { await deleteVideo(uploaded) } catch { console.error('Unable to remove an unrecorded video question') }
    }
    // A quota race may be reported by the engine after the upload completed.
    if (error instanceof QuestionQuotaError) {
      return Response.json({ error: t(lang, error.reason === 'device' ? 'quota.none' : 'error.busy'), browse: '/faq' }, { status: 429, headers: noStore })
    }
    return Response.json({ error: error instanceof StorageUnavailableError ? error.message : t(lang, 'video.failed') }, { status: 503, headers: noStore })
  }
}
