import { isLang, t } from '@/lib/i18n'
import { noStore, readForm, sameOrigin, storageErrorResponse } from '@/lib/request'
import { normaliseRef, write } from '@/lib/store'

export const runtime = 'nodejs'

const REASONS = new Set(['wrong', 'off_point', 'offensive', 'other'])

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden' }, { status: 403, headers: noStore })
  const form = await readForm(request)
  const lang = isLang(form?.lang) ? form.lang : 'en'
  const ref = normaliseRef(form?.t ?? '')
  const answerId = Number(form?.a)
  const reason = form?.reason ?? ''
  const note = (form?.note ?? '').trim().slice(0, 300)
  if (!REASONS.has(reason) || (!ref && !Number.isInteger(answerId))) return Response.json({ ok: false }, { status: 400, headers: noStore })

  try {
    const ok = await write((db) => {
      const q = ref ? db.questions.find((x) => x.ref === ref) : undefined
      const id = q?.answer_id ?? (Number.isInteger(answerId) ? answerId : null)
      if (!q && !db.answers.some((a) => a.id === id)) return false
      if (db.reports.filter((r) => !r.resolved).length > 5000) return false
      db.reports.push({ id: db.next_id++, ref: q?.ref ?? '', answer_id: id ?? null, reason, note, created_at: new Date().toISOString(), resolved: false })
      return true
    })
    return ok
      ? Response.json({ ok: true, message: t(lang, 'report.thanks') }, { headers: noStore })
      : Response.json({ ok: false }, { status: 404, headers: noStore })
  } catch (error) {
    return storageErrorResponse(error, lang)
  }
}
