import type { Metadata } from 'next'
import Link from 'next/link'
import { adminConfigured, isAdmin } from '@/lib/admin'
import { PASSAGE_BY_ID } from '@/lib/corpus'
import { aiAnswers, site } from '@/lib/site'
import { lagosDay, read, type StoredQuestion } from '@/lib/store'
import { SUGGEST_TOPICS, topicLabel } from '@/lib/topics'
import { answerPending, clearContact, closePending, editAnswer, login, logout, resolveReport, retryVideoCleanup, setPublished } from './actions'

export const metadata: Metadata = { title: 'Team dashboard', robots: { index: false, follow: false } }

const TABS = [
  ['pending', 'Waiting for an answer'],
  ['all', 'All questions'],
  ['answered', 'Answered by the team'],
  ['answers', 'All answers'],
  ['suggestions', 'Ideas'],
  ['reports', 'Reports'],
] as const

const when = (iso: string) => new Date(iso).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' })

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="portal-wrap">
      <main className="portal admin" id="main">{children}</main>
    </div>
  )
}

function Contact({ q, tab }: { q: StoredQuestion; tab: string }) {
  if (!q.contact_email && !q.contact_whatsapp) return null
  const link = `${site.url}/track?ref=${q.ref}`
  const msg = `Thank you for your question to Muhammad Nami. Your answer is ready: ${link}`
  const phone = q.contact_whatsapp.replace(/^0/, '234').replace(/^\+/, '')
  return (
    <div className="card-row">
      <span className="muted">Wants to be told:</span>
      {q.contact_email && <a href={`mailto:${q.contact_email}?subject=${encodeURIComponent('Your question to Muhammad Nami')}&body=${encodeURIComponent(msg)}`}>{q.contact_email}</a>}
      {q.contact_whatsapp && <a href={`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener">WhatsApp {q.contact_whatsapp}</a>}
      {q.status === 'answered' && (
        <form action={clearContact}><input type="hidden" name="ref" value={q.ref} /><input type="hidden" name="tab" value={tab} />
          <button className="btn btn-quiet" type="submit">Told them — delete contact details</button></form>
      )}
    </div>
  )
}

export default async function Admin(props: PageProps<'/admin'>) {
  const sp = await props.searchParams
  if (!adminConfigured()) {
    return <Shell><h1>Team dashboard</h1><p>Set <code>ADMIN_PASSWORD</code> (at least 12 characters) in the server environment to turn on the dashboard.</p></Shell>
  }
  if (!(await isAdmin())) {
    return (
      <Shell>
        <h1>Team dashboard</h1>
        <p className="muted">For the campaign team only.</p>
        {sp.err === 'bad' && <p className="flash is-bad">That password is not right.</p>}
        {sp.err === 'wait' && <p className="flash is-bad">Too many attempts. Wait 15 minutes and try again.</p>}
        <form action={login} className="admin-login">
          <label htmlFor="pw">Password</label>
          <input id="pw" name="password" type="password" autoComplete="current-password" required />
          <button className="btn btn-primary" type="submit">Sign in</button>
        </form>
      </Shell>
    )
  }

  const tab = TABS.some(([k]) => k === sp.tab) ? String(sp.tab) : 'pending'
  const data = await read((db) => {
    const today = lagosDay()
    const asked = db.questions.filter((q) => lagosDay(Date.parse(q.created_at)) === today).length
    return {
      stats: {
        today: asked,
        total: db.questions.length,
        cleanup: db.questions.filter((q) => q.status !== 'pending' && q.video).map((q) => q.ref),
      pending: db.questions.filter((q) => q.status === 'pending').length,
        auto: db.questions.filter((q) => q.status === 'answered_auto').length,
        suggestions: db.suggestions.length,
        reports: db.reports.filter((r) => !r.resolved).length,
      },
      cleanup: db.questions.filter((q) => q.status !== 'pending' && q.video).map((q) => q.ref),
      pending: db.questions.filter((q) => q.status === 'pending').sort((a, b) => a.created_at.localeCompare(b.created_at)),
      all: [...db.questions].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 300),
      answered: db.questions.filter((q) => q.status === 'answered').sort((a, b) => b.answered_at.localeCompare(a.answered_at)).slice(0, 100),
      answers: [...db.answers].sort((a, b) => b.id - a.id).slice(0, 200),
      askedFor: new Map(db.questions.map((q) => [q.answer_id, q.ref])),
      suggestions: [...db.suggestions].reverse().slice(0, 300),
      reports: db.reports.filter((r) => !r.resolved).reverse(),
      answerById: new Map(db.answers.map((a) => [a.id, a])),
    }
  })

  return (
    <Shell>
      <div className="card-row" style={{ justifyContent: 'space-between' }}>
        <div>
          <h1>Team dashboard</h1>
          <p className="muted">{aiAnswers()
            ? 'Automatic AI answers are on: Claude answers from Nami’s published statements, and the rest come here.'
            : 'Every question is stored here for the team to answer. Only a question matching one of Nami’s published statements is answered at once.'}</p>
        </div>
        <form action={logout}><button className="btn btn-quiet" type="submit">Sign out</button></form>
      </div>

      <div className="stats">
        <div className="stat"><b>{data.stats.today}</b><span>questions today</span></div>
        <div className="stat"><b>{data.stats.pending}</b><span>waiting for the team</span></div>
        <div className="stat"><b>{data.stats.auto}</b><span>answered automatically</span></div>
        <div className="stat"><b>{data.stats.total}</b><span>questions in total</span></div>
        <div className="stat"><b>{data.stats.suggestions}</b><span>ideas</span></div>
        <div className="stat"><b>{data.stats.reports}</b><span>open reports</span></div>
      </div>

      {typeof sp.msg === 'string' && <p className="flash" role="status">{sp.msg}</p>}

      {data.cleanup.length > 0 && (
        <section className="card" aria-labelledby="video-cleanup-heading">
          <h2 id="video-cleanup-heading">Video cleanup pending</h2>
          <p>The answer or closure was saved. These private videos still need to be removed.</p>
          {data.cleanup.map((ref) => (
            <form key={ref} action={retryVideoCleanup} className="card-row">
              <span className="ref">{ref}</span><input type="hidden" name="ref" value={ref} />
              <button className="btn" type="submit">Remove video</button>
            </form>
          ))}
        </section>
      )}

      <nav className="admin-tabs topic-chips" aria-label="Sections">
        {TABS.map(([k, label]) => <Link key={k} className={`chip${tab === k ? ' is-on' : ''}`} href={`/admin?tab=${k}`}>{label}</Link>)}
      </nav>

      {tab === 'pending' && (
        <section>
          <p className="muted">Questions the published material did not cover, oldest first. Write the answer in Muhammad Nami’s voice. The asker sees it when they track their reference.</p>
          {data.pending.length === 0 && <p>Nothing waiting. </p>}
          {data.pending.map((q) => (
            <div className="card" key={q.ref} id={q.ref}>
              <div className="card-meta">
                <span className="ref">{q.ref}</span><span>{when(q.created_at)}</span><span>{q.lang === 'ha' ? 'Hausa' : 'English'}</span>
                <span>{q.kind === 'video' ? `Video question${q.video?.seconds ? ` · ${Math.floor(q.video.seconds / 60)}:${String(q.video.seconds % 60).padStart(2, '0')}` : ''}${q.video ? ` · ${(q.video.bytes / 1048576).toFixed(1)} MB` : ''}` : q.kind === 'personal' ? 'Personal question' : q.kind === 'unavailable' ? 'Answer service was down' : 'Not in published material'}</span>
              </div>
              {q.video && <video controls preload="metadata" playsInline src={`/admin/video/${q.ref}`} />}
              {q.question ? <p className="card-q">{q.kind === 'video' ? `Their note: ${q.question}` : q.question}</p> : q.kind === 'video' && <p className="muted">No note with this video.</p>}
              <Contact q={q} tab="pending" />
              <form action={answerPending}>
                <input type="hidden" name="ref" value={q.ref} />
                <label className="muted" htmlFor={`q-${q.ref}`}>
                  {q.kind === 'video'
                    ? 'Write the question as asked in the video (required). The video itself is never published, and it is deleted when you save or close.'
                    : 'Question as it will be published (tidy spelling, remove personal details)'}
                </label>
                <input type="text" id={`q-${q.ref}`} name="question" defaultValue={q.kind === 'video' ? '' : q.question} required={q.kind === 'video'} />
                <label className="muted" htmlFor={`a-${q.ref}`}>Answer</label>
                <textarea id={`a-${q.ref}`} name="answer" required minLength={20} placeholder={q.lang === 'ha' ? 'Rubuta amsa a nan…' : 'Write the answer here…'} />
                <div className="card-row">
                  <select name="topic" defaultValue={q.topic !== 'other' ? q.topic : ''} aria-label="Topic">
                    <option value="other">Topic…</option>
                    {SUGGEST_TOPICS.map((t) => <option key={t.key} value={t.key}>{t.label.en}</option>)}
                  </select>
                  <label><input type="checkbox" name="publish" defaultChecked /> Publish on the answered-questions page</label>
                  <button className="btn btn-primary" type="submit">Save answer</button>
                </div>
              </form>
              <form action={closePending} className="card-row"><input type="hidden" name="ref" value={q.ref} /><button className="btn btn-quiet" type="submit">Close without answering</button></form>
            </div>
          ))}
        </section>
      )}

      {tab === 'all' && (
        <section>
          <p className="muted">Every question that has come in, newest first (up to 300).</p>
          {data.all.length === 0 && <p>No questions yet.</p>}
          {data.all.map((q) => {
            const a = q.answer_id ? data.answerById.get(q.answer_id) : undefined
            const status = q.status === 'pending' ? 'Waiting for the team'
              : q.status === 'answered' ? 'Answered by the team'
              : q.status === 'answered_auto' ? (q.kind === 'generated' ? 'Answered by AI' : 'Answered at once (published statement)')
              : q.status === 'closed' ? 'Closed without an answer' : 'Declined'
            return (
              <div className="card" key={q.ref}>
                <div className="card-meta">
                  <span className="ref">{q.ref}</span><span>{when(q.created_at)}</span><span>{q.lang === 'ha' ? 'Hausa' : 'English'}</span>
                  <span>{q.kind === 'video' ? 'Video question · ' : ''}{status}</span>
                  {q.status === 'pending' && <Link href={`/admin?tab=pending#${q.ref}`}>Answer it →</Link>}
                  {a?.published && <Link href={`/a/${a.id}`}>Published answer</Link>}
                </div>
                <p className="card-q">{q.question || (q.kind === 'video' ? 'Video question (no note)' : '')}</p>
                {a && <p className="card-answer">{a.answer}</p>}
                <Contact q={q} tab="all" />
              </div>
            )
          })}
        </section>
      )}

      {tab === 'answered' && (
        <section>
          <p className="muted">Questions the team has answered. Tell anyone who left a contact, then delete their details.</p>
          {data.answered.map((q) => {
            const a = q.answer_id ? data.answerById.get(q.answer_id) : undefined
            return (
              <div className="card" key={q.ref}>
                <div className="card-meta"><span className="ref">{q.ref}</span><span>asked {when(q.created_at)}</span><span>answered {when(q.answered_at)}</span>{a?.published && <Link href={`/a/${a.id}`}>Published answer</Link>}</div>
                <p className="card-q">{q.question}</p>
                {a && <p className="card-answer">{a.answer}</p>}
                <Contact q={q} tab="answered" />
              </div>
            )
          })}
        </section>
      )}

      {tab === 'answers' && (
        <section>
          <p className="muted">Every stored answer, newest first. Computer-prepared answers are kept unpublished until the team publishes them; editing one marks it “Checked and approved”.</p>
          {data.answers.map((a) => (
            <div className="card" key={a.id}>
              <div className="card-meta">
                <span>#{a.id}</span>
                <span>{a.source === 'bank' ? 'Checked and approved' : a.source === 'official' ? 'Official wording' : 'Computer-prepared'}</span>
                <span>{a.lang === 'ha' ? 'Hausa' : 'English'}</span>
                <span>{topicLabel(a.topic, 'en') || a.topic}</span>
                <span>👍 {a.up} · 👎 {a.down}</span>
                {data.askedFor.get(a.id) && <span className="ref">{data.askedFor.get(a.id)}</span>}
                {a.published ? <Link href={`/a/${a.id}`}>Published</Link> : <span>Not published</span>}
              </div>
              {a.citations.length > 0 && <p className="muted">Sources: {a.citations.map((id) => PASSAGE_BY_ID.get(id)?.section ?? id).join(' · ')}</p>}
              <details>
                <summary className="card-q">{a.question}</summary>
                <form action={editAnswer}>
                  <input type="hidden" name="id" value={a.id} />
                  <input type="text" name="question" defaultValue={a.question} aria-label="Question" />
                  <textarea name="answer" defaultValue={a.answer} aria-label="Answer" />
                  <div className="card-row"><button className="btn" type="submit">Save changes</button></div>
                </form>
              </details>
              <form action={setPublished} className="card-row">
                <input type="hidden" name="id" value={a.id} /><input type="hidden" name="on" value={a.published ? '0' : '1'} /><input type="hidden" name="tab" value="answers" />
                <button className={`btn ${a.published ? 'btn-quiet' : 'btn-primary'}`} type="submit">{a.published ? 'Unpublish' : 'Publish'}</button>
              </form>
            </div>
          ))}
        </section>
      )}

      {tab === 'suggestions' && (
        <section>
          <p className="muted">Ideas sent from the home page, newest first.</p>
          {data.suggestions.length === 0 && <p>No ideas yet.</p>}
          {data.suggestions.map((s) => (
            <div className="card" key={s.id}>
              <div className="card-meta"><span>{when(s.created_at)}</span><span>{topicLabel(s.topic, 'en') || 'No topic'}</span><span>{s.lang === 'ha' ? 'Hausa' : 'English'}</span></div>
              <p className="card-answer">{s.text}</p>
            </div>
          ))}
        </section>
      )}

      {tab === 'reports' && (
        <section>
          <p className="muted">Answers people reported. Fix or unpublish the answer under “All answers”, then mark the report handled.</p>
          {data.reports.length === 0 && <p>No open reports.</p>}
          {data.reports.map((r) => {
            const a = r.answer_id ? data.answerById.get(r.answer_id) : undefined
            return (
              <div className="card" key={r.id}>
                <div className="card-meta"><span>{when(r.created_at)}</span><span>{r.reason.replace('_', ' ')}</span>{r.ref && <span className="ref">{r.ref}</span>}{a && <span>Answer #{a.id}</span>}</div>
                {a && <><p className="card-q">{a.question}</p><p className="card-answer">{a.answer}</p></>}
                {r.note && <p><b>Note:</b> {r.note}</p>}
                <form action={resolveReport} className="card-row"><input type="hidden" name="id" value={r.id} /><button className="btn" type="submit">Mark handled</button></form>
              </div>
            )
          })}
        </section>
      )}
    </Shell>
  )
}
