'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { Citation } from '@/lib/corpus'
import type { AnswerView, Strings } from '@/lib/types'
import { Icon } from './Icons'

function headLabel(d: AnswerView, S: Strings) {
  if (d.source === 'video') return S['head.video']
  if (d.source === 'received') return S['head.received']
  if (d.source === 'personal') return S['head.personal']
  if (d.source === 'declined') return S['head.declined']
  if (d.refused) return S['head.refused']
  if (d.source === 'bank') return S['head.bank']
  return d.source === 'official' ? S['head.official'] : S['head.generated']
}

function Slip({ c, S }: { c: Citation; S: Strings }) {
  return (
    <details className="slip">
      <summary>
        <span className="tag">{c.doc}</span>
        <span className="section">{c.section || S['cite.fallback']}</span>
        {c.date && <span className="date">{c.date}</span>}
        <span className="chevron" aria-hidden="true">›</span>
      </summary>
      <div className="passage">{c.text}</div>
      <a className="open-src" href={c.url} target="_blank" rel="noopener">{S['sources.open']} ↗</a>
    </details>
  )
}

function Escalation({ reference, lang, S }: { reference: string; lang: string; S: Strings }) {
  const contact = (field: 'email' | 'whatsapp', type: string, placeholder: string, button: string, autoComplete: string) => (
    <ContactForm field={field} type={type} placeholder={placeholder} button={button} autoComplete={autoComplete} reference={reference} lang={lang} S={S} />
  )
  return (
    <div className="escalate">
      <p className="escalate-lead">
        {S['escalate.reference']} <a className="ref" href={`/track?ref=${encodeURIComponent(reference)}`}>{reference}</a>
      </p>
      {contact('email', 'email', S['escalate.email'], S['escalate.email_send'], 'email')}
      {contact('whatsapp', 'tel', S['escalate.whatsapp'], S['escalate.whatsapp_send'], 'tel')}
    </div>
  )
}

function ContactForm(p: { field: string; type: string; placeholder: string; button: string; autoComplete: string; reference: string; lang: string; S: Strings }) {
  const [value, setValue] = useState('')
  const [status, setStatus] = useState<{ text: string; bad: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  return (
    <form
      className="escalate-form"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!value.trim()) return
        setBusy(true)
        try {
          const body = new FormData()
          body.set('reference', p.reference)
          body.set('lang', p.lang)
          body.set(p.field, value)
          const r = await fetch('/api/escalate', { method: 'POST', body })
          const d = await r.json()
          setStatus({ text: d.message || d.error || '', bad: !d.ok })
          if (d.ok) setDone(true)
        } catch {
          setStatus({ text: p.S['escalate.failed'], bad: true })
        } finally {
          setBusy(false)
        }
      }}
    >
      <div className="escalate-row">
        <input className="escalate-contact" type={p.type} placeholder={p.placeholder} aria-label={p.placeholder} autoComplete={p.autoComplete}
          value={value} onChange={(e) => setValue(e.target.value)} disabled={done} />
        <button className="btn" type="submit" disabled={busy || done}>{p.button}</button>
      </div>
      <p className={`escalate-status${status?.bad ? ' is-bad' : ''}`} role="status">{status?.text}</p>
    </form>
  )
}

const noSubscribe = () => () => {}

export function ShareBar({ answerId, question, S, lang }: { answerId: number | null; question?: string; S: Strings; lang: string }) {
  const [hint, setHint] = useState('')
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => '')
  const url = answerId ? `${origin}/a/${answerId}${lang !== 'en' ? `?lang=${lang}` : ''}` : `${origin}/`
  const text = answerId && question ? `${question} — Muhammad Nami answers on Ask Nami` : 'Ask Muhammad Nami your question on Ask Nami'
  const enc = encodeURIComponent
  return (
    <div className="share">
      <span className="share-label">{answerId ? S['share.answer'] : S['share.invite']}</span>
      <div className="share-buttons">
        <a className="share-btn share-whatsapp" href={`https://wa.me/?text=${enc(`${text} ${url}`)}`} target="_blank" rel="noopener nofollow"><Icon name="whatsapp" small /> <span>WhatsApp</span></a>
        <a className="share-btn" href={`https://x.com/intent/post?text=${enc(text)}&url=${enc(url)}`} target="_blank" rel="noopener nofollow"><Icon name="x" small /> <span>X</span></a>
        <a className="share-btn" href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`} target="_blank" rel="noopener nofollow"><Icon name="facebook" small /> <span>Facebook</span></a>
        <button type="button" className="share-btn" onClick={async () => {
          try { await navigator.clipboard.writeText(url); setHint(S['share.copied']) } catch { setHint(url) }
        }}><Icon name="link" small /> <span>{S['share.copy']}</span></button>
      </div>
      {hint && <p className="share-hint" role="status">{hint}</p>}
    </div>
  )
}

function findVoice(lang: string): SpeechSynthesisVoice | undefined {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined
  const voices = window.speechSynthesis.getVoices()
  const want = lang === 'ha' ? ['ha'] : ['en-NG', 'en-GB', 'en']
  return want.map((w) => voices.find((x) => x.lang.toLowerCase().startsWith(w.toLowerCase()))).find(Boolean)
}
function subscribeVoices(fn: () => void) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return () => {}
  window.speechSynthesis.addEventListener('voiceschanged', fn)
  return () => window.speechSynthesis.removeEventListener('voiceschanged', fn)
}

function Listen({ text, lang, S }: { text: string; lang: string; S: Strings }) {
  // A voice for this language on this device, by name: speech is offered only when one exists.
  const voiceName = useSyncExternalStore(subscribeVoices, () => findVoice(lang)?.name ?? '', () => '')
  const [speaking, setSpeaking] = useState(false)
  useEffect(() => () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel() }, [])
  if (!voiceName) return null
  return (
    <div className="listen">
      <button type="button" className="btn btn-quiet" onClick={() => {
        const synth = window.speechSynthesis
        if (speaking) { synth.cancel(); setSpeaking(false); return }
        const voice = findVoice(lang)
        if (!voice) return
        const u = new SpeechSynthesisUtterance(text)
        u.voice = voice
        u.lang = voice.lang
        u.onend = () => setSpeaking(false)
        u.onerror = () => setSpeaking(false)
        synth.cancel()
        synth.speak(u)
        setSpeaking(true)
      }}><Icon name="speaker" small /> {speaking ? S['listen.stop'] : S['listen.button']}</button>
      <span className="hint">{S['listen.notice']}</span>
    </div>
  )
}

function Followups({ d, S, onAskAnother }: { d: AnswerView; S: Strings; onAskAnother?: () => void }) {
  const [vote, setVote] = useState<'up' | 'down' | null>(null)
  const [voteMsg, setVoteMsg] = useState('')
  const [showReport, setShowReport] = useState(false)
  const [reportMsg, setReportMsg] = useState('')
  const canRate = !d.refused && (d.answer_id || d.report)
  const canReport = !d.refused && (d.report || d.answer_id)
  const target = (body: FormData) => {
    if (d.answer_id) body.set('a', String(d.answer_id))
    if (d.report) body.set('t', d.report)
    body.set('lang', d.lang)
  }
  return (
    <div className="followups">
      {canRate && (
        <form className="feedback-form" onSubmit={(e) => e.preventDefault()}>
          <span className="feedback-ask">{S['feedback.ask']}</span>
          <span className="feedback-choices">
            {(['up', 'down'] as const).map((v) => (
              <button key={v} type="button" className={`btn btn-quiet feedback-btn${vote === v ? ' chosen' : ''}`} disabled={vote !== null}
                onClick={async () => {
                  setVote(v)
                  const body = new FormData(); target(body); body.set('vote', v)
                  try { const r = await fetch('/api/feedback', { method: 'POST', body }); const j = await r.json(); setVoteMsg(j.message || '') } catch { /* the vote is optional */ }
                }}>{v === 'up' ? S['feedback.yes'] : S['feedback.no']}</button>
            ))}
          </span>
          {voteMsg && <span className="feedback-status" role="status">{voteMsg}</span>}
        </form>
      )}
      <div className="followup-buttons">
        {onAskAnother
          ? <button type="button" className="btn btn-quiet" onClick={onAskAnother}>{S['followup.another']}</button>
          : <Link className="btn btn-quiet" href="/">{S['followup.another']}</Link>}
        {canReport && <button type="button" className="btn btn-quiet" aria-expanded={showReport} onClick={() => setShowReport((s) => !s)}>{S['followup.report']}</button>}
      </div>
      {showReport && (
        <form className="report-form" onSubmit={async (e) => {
          e.preventDefault()
          const body = new FormData(e.currentTarget); target(body)
          try {
            const r = await fetch('/api/report', { method: 'POST', body })
            const j = await r.json()
            setReportMsg(j.message || S['error.network'])
          } catch { setReportMsg(S['error.network']) }
        }}>
          <fieldset>
            <legend>{S['report.legend']}</legend>
            {(['wrong', 'off_point', 'offensive', 'other'] as const).map((r) => (
              <label key={r}><input type="radio" name="reason" value={r} required /> {S[`report.${r}`]}</label>
            ))}
          </fieldset>
          <label className="visually-hidden" htmlFor={`rn-${d.report}`}>{S['report.note']}</label>
          <textarea id={`rn-${d.report}`} name="note" maxLength={300} rows={2} placeholder={S['report.note']} />
          <button type="submit" className="btn" disabled={Boolean(reportMsg)}>{S['report.send']}</button>
          {reportMsg && <p className="report-status" role="status">{reportMsg}</p>}
        </form>
      )}
    </div>
  )
}

export default function AnswerCard({ d, S, question, onAskAnother, focusOnMount }: {
  d: AnswerView; S: Strings; question?: string; onAskAnother?: () => void; focusOnMount?: boolean
}) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => { if (focusOnMount) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, [focusOnMount])
  const shareable = !d.refused && d.source !== 'unavailable'
  return (
    <article className={`answer${d.refused ? ' is-refused' : ''}`} ref={ref} lang={d.lang}>
      <div className="answer-head"><span className="dot" />{headLabel(d, S)}</div>
      <div className="answer-cols">
        <div className="answer-main">
          {question && <h1 className="answer-question">{question}</h1>}
          <div className="answer-body">
            {d.answer.split(/\n{2,}/).filter((p) => p.trim()).map((p, i) => <p key={i}>{p.trim()}</p>)}
          </div>
          {d.notice && <p className="mt-notice">{d.notice}</p>}
          {!d.refused && <Listen text={d.answer} lang={d.lang} S={S} />}
        </div>
        <div className="answer-side">
          {d.citations.length > 0 ? (
            <div className="sources">
              <h2>{S['sources.heading']}</h2>
              <div className="slips">{d.citations.map((c) => <Slip key={c.id} c={c} S={S} />)}</div>
            </div>
          ) : d.escalation ? (
            <Escalation reference={d.escalation} lang={d.lang} S={S} />
          ) : null}
          {shareable && <ShareBar answerId={d.answer_id} question={question} S={S} lang={d.lang} />}
        </div>
      </div>
      {d.source !== 'unavailable' && <Followups d={d} S={S} onAskAnother={onAskAnother} />}
      <div className="meta">
        {d.latency_ms >= 100 && <span>{(d.latency_ms / 1000).toFixed(1)}s</span>}
        {d.source === 'generated' && <span>{S['meta.ai']}</span>}
      </div>
    </article>
  )
}
