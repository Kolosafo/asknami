import type { Metadata } from 'next'
import Link from 'next/link'
import { citationFor } from '@/lib/corpus'
import { t } from '@/lib/i18n'
import { searchScore } from '@/lib/match'
import { pageLang } from '@/lib/request'
import { read } from '@/lib/store'
import { SUGGEST_TOPICS, topicLabel } from '@/lib/topics'
import { Icon } from '../components/Icons'
import { PageShell } from '../components/Chrome'

export const metadata: Metadata = { title: 'Answered questions', alternates: { canonical: '/faq' } }

export default async function Faq(props: PageProps<'/faq'>) {
  const lang = await pageLang(props.searchParams)
  const sp = await props.searchParams
  const q = (typeof sp.q === 'string' ? sp.q : '').trim().slice(0, 200)
  const topic = typeof sp.topic === 'string' ? sp.topic : ''

  const all = await read((db) => db.answers.filter((a) => a.published && a.lang === lang))
  let list = topic ? all.filter((a) => a.topic === topic) : all
  if (q) {
    list = list
      .map((a) => ({ a, s: searchScore(q, a.question, a.answer) }))
      .filter((x) => x.s >= 0.25)
      .sort((x, y) => y.s - x.s)
      .map((x) => x.a)
  } else {
    // Team-checked answers first, newest first; then the published platform statements.
    list = [...list].sort((x, y) => Number(y.source === 'bank') - Number(x.source === 'bank') || y.id - x.id)
  }
  const usedTopics = new Set(all.map((a) => a.topic))

  return (
    <PageShell lang={lang}>
      <div className="page-intro">
        <h1>{t(lang, 'faq.title')}</h1>
        <p className="thesis">{t(lang, 'faq.thesis')}</p>
      </div>

      <div className="page-panel">
        <form method="get" action="/faq" className="search-row" role="search">
          <label className="visually-hidden" htmlFor="faq-q">{t(lang, 'search.label')}</label>
          <input type="search" id="faq-q" name="q" defaultValue={q} placeholder={t(lang, 'search.placeholder')} />
          {topic && <input type="hidden" name="topic" value={topic} />}
          <button type="submit" className="search-go" aria-label={t(lang, 'search.go')}><Icon name="search" /></button>
        </form>
        <div className="topic-chips">
          <Link className={`chip${topic ? '' : ' is-on'}`} href={q ? `/faq?q=${encodeURIComponent(q)}` : '/faq'}>{t(lang, 'faq.all')}</Link>
          {SUGGEST_TOPICS.filter((s) => usedTopics.has(s.key)).map((s) => (
            <Link key={s.key} className={`chip${topic === s.key ? ' is-on' : ''}`} href={`/faq?topic=${s.key}${q ? `&q=${encodeURIComponent(q)}` : ''}`}>{s.label[lang]}</Link>
          ))}
        </div>
      </div>

      <p className="result-count">{list.length === 1 ? t(lang, 'faq.count_one') : t(lang, 'faq.count', { n: list.length })}</p>

      {list.length === 0 ? (
        <p className="empty-faq">{t(lang, 'faq.none')} <Link href="/">{t(lang, 'faq.ask')}</Link></p>
      ) : (
        <div className="faq-list">
          {list.map((a, i) => (
            <details key={a.id} className="faq-item" open={Boolean(q) && i === 0}>
              <summary>
                <span>{a.question}{a.source === 'bank' && <span className="pill-human">{t(lang, 'head.bank')}</span>}</span>
              </summary>
              <div className="faq-answer">
                {a.answer.split(/\n{2,}/).map((p, j) => <p key={j}>{p}</p>)}
                {(a.citations.length > 0 || a.topic) && (
                  <div className="faq-source">
                    {a.citations.map((id) => { const c = citationFor(id, lang); return c && <span key={id}><span className="tag">{c.doc}</span> {c.section}</span> })}
                    {a.citations.length === 0 && topicLabel(a.topic, lang) && <span className="tag">{topicLabel(a.topic, lang)}</span>}
                  </div>
                )}
                <div className="faq-links"><Link href={`/a/${a.id}`}>{t(lang, 'share.answer')} →</Link></div>
              </div>
            </details>
          ))}
        </div>
      )}

      <p className="page-back"><Link href="/">{t(lang, 'page.back')}</Link></p>
    </PageShell>
  )
}
