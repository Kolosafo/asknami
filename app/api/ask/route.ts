import { answerQuestion, mayAsk, quotaFor, QuestionQuotaError } from '@/lib/engine'
import { isLang, t } from '@/lib/i18n'
import { tooThin } from '@/lib/match'
import { clientIp, deviceId, noStore, readForm, sameOrigin, storageErrorResponse } from '@/lib/request'
import { MAX_QUESTION } from '@/lib/site'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden' }, { status: 403, headers: noStore })
  const form = await readForm(request)
  const lang = isLang(form?.lang) ? form.lang : 'en'
  const question = (form?.question ?? '').replace(/\s+/g, ' ').trim()

  if (Array.from(question).length > MAX_QUESTION) {
    return Response.json({ error: t(lang, 'error.long', { n: MAX_QUESTION }) }, { status: 400, headers: noStore })
  }
  if (tooThin(question)) {
    return Response.json({ error: t(lang, 'error.short') }, { status: 400, headers: noStore })
  }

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
  
    const result = await answerQuestion(question, lang, device, ip)
    return Response.json(result, { headers: noStore })
  } catch (error) {
    if (error instanceof QuestionQuotaError) {
      try {
        return Response.json({ error: t(lang, error.reason === 'device' ? 'quota.none' : 'error.busy'), browse: '/faq', quota: await quotaFor(await deviceId(false)) }, { status: 429, headers: noStore })
      } catch (storageError) { return storageErrorResponse(storageError, lang) }
    }
    return storageErrorResponse(error, lang)
  }
}
