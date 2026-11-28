import { isLang, t } from '@/lib/i18n'
import { noStore, readForm, sameOrigin, storageErrorResponse } from '@/lib/request'
import { normaliseRef, write } from '@/lib/store'

export const runtime = 'nodejs'

/** An optional email or WhatsApp number on a question passed to the team. Typing it and pressing the button is the consent. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden' }, { status: 403, headers: noStore })
  const form = await readForm(request)
  const lang = isLang(form?.lang) ? form.lang : 'en'
  const ref = normaliseRef(form?.reference ?? '')
  const email = (form?.email ?? '').trim()
  const phone = (form?.whatsapp ?? '').replace(/[\s()-]/g, '')

  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))) {
    return Response.json({ ok: false, error: t(lang, 'escalate.bad_email') }, { status: 400, headers: noStore })
  }
  if (phone && !/^(\+?234|0)[789][01]\d{8}$|^\+\d{10,15}$/.test(phone)) {
    return Response.json({ ok: false, error: t(lang, 'escalate.bad_phone') }, { status: 400, headers: noStore })
  }
  if (!ref || (!email && !phone)) return Response.json({ ok: false, error: t(lang, 'escalate.failed') }, { status: 400, headers: noStore })

  try {
    const ok = await write((db) => {
      const q = db.questions.find((x) => x.ref === ref && x.status === 'pending')
      if (!q) return false
      if (email && !q.contact_email) q.contact_email = email
      if (phone && !q.contact_whatsapp) q.contact_whatsapp = phone
      return true
    })
    return ok
      ? Response.json({ ok: true, message: t(lang, 'escalate.saved') }, { headers: noStore })
      : Response.json({ ok: false, error: t(lang, 'escalate.failed') }, { status: 404, headers: noStore })
  } catch (error) {
    return storageErrorResponse(error, lang)
  }
}
