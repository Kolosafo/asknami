import { isLang, t } from '@/lib/i18n'
import { deviceId, noStore, readForm, sameOrigin, storageErrorResponse } from '@/lib/request'
import { hashKey, lagosDay, normaliseRef, pruneQuota, write } from '@/lib/store'

export const runtime = 'nodejs'

/** "Was this answer helpful?" One vote per device per answer per day. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden' }, { status: 403, headers: noStore })
  const form = await readForm(request)
  const lang = isLang(form?.lang) ? form.lang : 'en'
  const vote = form?.vote === 'up' ? 'up' : form?.vote === 'down' ? 'down' : null
  const answerId = Number(form?.a)
  const ref = normaliseRef(form?.t ?? '')
  if (!vote || (!ref && !Number.isInteger(answerId))) return Response.json({ ok: false }, { status: 400, headers: noStore })

  try {
    const device = (await deviceId(true))!
    await write((db) => {
      pruneQuota(db)
      const id = Number.isInteger(answerId) && answerId > 0 ? answerId : db.questions.find((q) => q.ref === ref)?.answer_id
      const answer = db.answers.find((a) => a.id === id)
      if (!answer) return
      const seen = (db.votes[lagosDay()] ??= [])
      const mark = hashKey(db.salt, `${device}:${answer.id}`)
      if (seen.includes(mark)) return
      seen.push(mark)
      answer[vote] += 1
    })
    return Response.json({ ok: true, message: t(lang, 'feedback.thanks') }, { headers: noStore })
  } catch (error) {
    return storageErrorResponse(error, lang)
  }
}
