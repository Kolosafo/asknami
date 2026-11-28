import { isLang, t } from '@/lib/i18n'
import { deviceId, noStore, readForm, sameOrigin, storageErrorResponse } from '@/lib/request'
import { MAX_SUGGESTION } from '@/lib/site'
import { hashKey, lagosDay, pruneQuota, write } from '@/lib/store'
import { TOPIC_KEYS, type TopicKey } from '@/lib/topics'

export const runtime = 'nodejs'

const QUESTION_START = /^(what|how|when|why|who|where|which|will|would|can|could|do|does|did|is|are|should|me |mene|menene|yaya|ta yaya|yaushe|wane|wace|wanne|shin|ina )/i
const PER_DAY = 10

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden' }, { status: 403, headers: noStore })
  const form = await readForm(request)
  const lang = isLang(form?.lang) ? form.lang : 'en'
  const text = (form?.text ?? '').replace(/\s+/g, ' ').trim()
  const topic = TOPIC_KEYS.includes(form?.topic as TopicKey) ? (form!.topic as string) : ''

  if (text.length < 12) return Response.json({ error: t(lang, 'suggest.short') }, { status: 400, headers: noStore })
  if (Array.from(text).length > MAX_SUGGESTION) return Response.json({ error: t(lang, 'error.long', { n: MAX_SUGGESTION }) }, { status: 400, headers: noStore })

  // It reads like a question: offer to ask it instead, unless they already chose to keep it.
  if (form?.as_suggestion !== '1' && (text.endsWith('?') || QUESTION_START.test(text))) {
    return Response.json({ ok: false, looks_like_question: true, message: t(lang, 'suggest.question') }, { headers: noStore })
  }

  try {
    const device = (await deviceId(true))!
    const saved = await write((db) => {
      pruneQuota(db)
      const day = (db.quota[lagosDay()] ??= {})
      const key = `s:${hashKey(db.salt, device)}`
      if ((day[key] ?? 0) >= PER_DAY) return false
      day[key] = (day[key] ?? 0) + 1
      db.suggestions.push({ id: db.next_id++, text, topic, lang, created_at: new Date().toISOString() })
      return true
    })
    if (!saved) return Response.json({ error: t(lang, 'error.busy') }, { status: 429, headers: noStore })
    return Response.json({ ok: true, message: t(lang, 'suggest.thanks') }, { headers: noStore })
  } catch (error) {
    return storageErrorResponse(error, lang)
  }
}
