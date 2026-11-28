import type { Metadata } from 'next'
import Link from 'next/link'
import { clientStrings, t } from '@/lib/i18n'
import { pageLang } from '@/lib/request'
import { normaliseRef, read } from '@/lib/store'
import { viewOf } from '@/lib/views'
import AnswerCard from '../components/AnswerCard'
import { PageShell } from '../components/Chrome'

export const metadata: Metadata = { title: 'Track your question', robots: { index: false } }

export default async function Track(props: PageProps<'/track'>) {
  const lang = await pageLang(props.searchParams)
  const sp = await props.searchParams
  const raw = typeof sp.ref === 'string' ? sp.ref : ''
  const ref = normaliseRef(raw)
  const found = ref
    ? await read((db) => {
        const q = db.questions.find((x) => x.ref === ref)
        if (!q) return null
        const a = q.answer_id ? db.answers.find((x) => x.id === q.answer_id) : undefined
        return { q, a: a ?? null }
      })
    : null

  const date = (iso: string) => new Date(iso).toLocaleDateString(lang === 'ha' ? 'ha-NG' : 'en-NG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Lagos' })

  return (
    <PageShell lang={lang}>
      <div className="page-intro">
        <h1>{t(lang, 'track.title')}</h1>
        <p className="thesis">{t(lang, 'track.thesis')}</p>
      </div>

      <form method="get" action="/track" className="page-panel track-form">
        <label className="visually-hidden" htmlFor="ref">{t(lang, 'track.input')}</label>
        <input className="ref-input" id="ref" name="ref" defaultValue={raw} placeholder="NM-XXXXXX" autoComplete="off" spellCheck={false} />
        <button type="submit" className="btn btn-primary">{t(lang, 'track.check')}</button>
      </form>

      {raw && !found && <div className="notice" role="alert">{t(lang, 'track.notfound')}</div>}

      {found && (
        <section aria-live="polite">
          <p className="asked-label">{found.q.kind === 'video' ? t(lang, 'track.video') : t(lang, 'track.asked')} · {t(lang, 'track.received')} {date(found.q.created_at)}</p>
          {found.q.question
            ? <p className="asked">“{found.q.question}”</p>
            : <p className="asked">{t(lang, 'track.video')}</p>}
          {found.a && (found.q.status === 'answered' || found.q.status === 'answered_auto') ? (
            <>
              <p><span className="status-pill is-done">✓ {t(lang, 'track.answered')}{found.q.answered_at ? ` · ${date(found.q.answered_at)}` : ''}</span></p>
              <AnswerCard d={{ ...viewOf(found.a, lang), report: found.q.ref }} S={clientStrings(found.a.lang === 'ha' ? 'ha' : lang)} />
            </>
          ) : found.q.status === 'pending' ? (
            <p><span className="status-pill is-wait">{t(lang, 'track.pending')}</span></p>
          ) : found.q.status === 'declined' ? (
            <p className="empty-faq">{t(lang, 'answer.declined')}</p>
          ) : (
            <p className="empty-faq">{t(lang, 'track.closed')}</p>
          )}
        </section>
      )}

      <p className="page-back"><Link href="/">{t(lang, 'page.back')}</Link></p>
    </PageShell>
  )
}
