import { DuplicateVideoError, QuestionQuotaError, recordVideoQuestion } from '@/lib/engine'
import { isLang, t } from '@/lib/i18n'
import { clientIp, deviceId, noStore, readForm, sameOrigin, storageErrorResponse } from '@/lib/request'
import { MAX_QUESTION, videoMaxMb, videoMaxSeconds } from '@/lib/site'
import { readTicket } from '@/lib/upload-ticket'
import { deleteVideo, inspectUpload, mimeFor, renameUpload } from '@/lib/video'

export const runtime = 'nodejs'

/**
 * Step 2 of a video question: after the browser has uploaded straight to Storage, check the
 * stored file is a real video within the limit, then record the question for the team.
 * Anything that fails is deleted, so no unrecorded video is kept.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden' }, { status: 403, headers: noStore })
  const form = await readForm(request)
  const lang = isLang(form?.lang) ? form.lang : 'en'
  const note = Array.from((form?.note ?? '').replace(/\s+/g, ' ').trim()).slice(0, MAX_QUESTION).join('')
  const seconds = Math.min(videoMaxSeconds() + 5, Math.max(0, Math.round(Number(form?.seconds) || 0)))
  const device = await deviceId(false)
  const issued = device ? readTicket(form?.ticket ?? '', device) : null
  if (!device || !issued) return Response.json({ error: t(lang, 'video.failed') }, { status: 400, headers: noStore })

  let file = issued
  try {
    const stored = await inspectUpload(file)
    if (!stored) return Response.json({ error: t(lang, 'video.failed') }, { status: 400, headers: noStore })
    if (stored.bytes > videoMaxMb() * 1024 * 1024) {
      await deleteVideo(file)
      return Response.json({ error: t(lang, 'video.too_big', { mb: videoMaxMb() }) }, { status: 413, headers: noStore })
    }
    if (!stored.ext) {
      await deleteVideo(file)
      return Response.json({ error: t(lang, 'video.bad_type') }, { status: 415, headers: noStore })
    }
    file = await renameUpload(file, stored.ext)
    const result = await recordVideoQuestion(note, lang, { file, mime: mimeFor(stored.ext), bytes: stored.bytes, seconds }, device, await clientIp())
    return Response.json(result, { headers: noStore })
  } catch (error) {
    if (error instanceof DuplicateVideoError) {
      // Already recorded (the request was repeated): keep the file, it belongs to that question.
      return Response.json({ error: t(lang, 'video.failed'), reference: error.ref }, { status: 409, headers: noStore })
    }
    await deleteVideo(file).catch(() => undefined)
    if (error instanceof QuestionQuotaError) {
      return Response.json({ error: t(lang, error.reason === 'device' ? 'quota.none' : 'error.busy'), browse: '/faq' }, { status: 429, headers: noStore })
    }
    return storageErrorResponse(error, lang)
  }
}
