'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { durationLabel, fmt, type AnswerView, type Strings } from '@/lib/types'
import AnswerCard from './AnswerCard'
import { Icon } from './Icons'

type Topic = { key: string; label: string; ask: string; tone: string; icon: string }
type Quota = { left: number; limit: number }

/* --- voice input (the browser's own speech recognition; nothing is recorded or stored) --------- */

type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number
  start(): void; stop(): void; abort(): void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
const noSubscribe = () => () => {}

function recognitionCtor(): (new () => Recognition) | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/** A fresh key for each answer card, so a new answer replaces the old one cleanly. */
let resultKey = 0
const nextResultKey = () => ++resultKey

/** Longest a person can speak in one go. */
export const VOICE_MAX_SECONDS = 60

const joinText = (...parts: string[]) => parts.map((p) => p.trim()).filter(Boolean).join(' ')

/*
 * Browsers end speech recognition on their own: after the first pause when not continuous,
 * after a stretch of silence, or after about a minute. Listening here lasts until the person
 * presses Stop (or the time limit), so each time the browser ends a session, the words heard
 * so far are kept and a new session starts. Android's Chrome repeats earlier words in
 * continuous mode, so there each session is one phrase and the restart joins them up.
 */
function useVoice(lang: string, current: () => string, onText: (text: string) => void, S: Strings) {
  const supported = useSyncExternalStore(noSubscribe, () => recognitionCtor() !== null, () => false)
  const [on, setOn] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [status, setStatus] = useState<{ text: string; bad?: boolean } | null>(null)
  const control = useRef<{ stop(): void; abort(): void } | null>(null)

  useEffect(() => () => control.current?.abort(), [])

  const toggle = useCallback(() => {
    if (control.current) { control.current.stop(); return }
    const Ctor = recognitionCtor()
    if (!Ctor) return
    const android = /Android/i.test(navigator.userAgent)
    const started = Date.now()
    let quickEnds = 0            // sessions that ended at once, hearing nothing: a browser that cannot listen
    let restarts = 0
    let sessionStart = 0
    let sessionHeard = false
    let sessionSilent = false
    let wanted = true
    let ended = false
    let kept = current().trim() // what was in the box before, plus finished sessions
    let heard = ''               // the running session: final and interim words
    let anything = false
    let failure = ''
    let active: Recognition | null = null

    const done = () => {
      if (ended) return
      ended = true
      wanted = false
      clearInterval(timer)
      control.current = null
      setOn(false)
      setStatus(failure ? { text: failure, bad: true } : anything ? { text: S['voice.heard'] } : { text: S['voice.none'], bad: true })
    }
    const stop = () => {
      wanted = false
      try { active?.stop() } catch { done() }
      setTimeout(done, 2500) // some browsers never fire "end" after stop()
    }
    const begin = () => {
      const r = new Ctor()
      r.lang = lang === 'ha' ? 'ha-NG' : 'en-NG'
      r.interimResults = true
      r.continuous = !android
      r.maxAlternatives = 1
      heard = ''
      sessionStart = Date.now()
      sessionHeard = false
      sessionSilent = false
      r.onresult = (e) => {
        let text = ''
        for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript
        heard = text
        if (text.trim()) { anything = true; sessionHeard = true }
        onText(joinText(kept, text))
      }
      r.onerror = (e) => {
        if (e.error === 'no-speech') { sessionSilent = true; return } // silence: keep listening
        if (e.error === 'aborted') return
        failure = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? S['voice.mic']
          : e.error === 'language-not-supported' ? S['voice.lang']
          : e.error === 'network' ? S['voice.network'] : S['voice.failed']
        wanted = false
      }
      r.onend = () => {
        kept = joinText(kept, heard)
        heard = ''
        const now = Date.now()
        const quick = now - sessionStart < 1000 && !sessionHeard && !sessionSilent
        quickEnds = quick ? quickEnds + 1 : 0
        // Restart unless the person stopped, time is up, or the browser keeps ending at once.
        if (wanted && !ended && now - started < VOICE_MAX_SECONDS * 1000 && quickEnds < 3 && restarts < 200) {
          restarts++
          try { begin(); return } catch { failure = failure || S['voice.failed'] }
        }
        if (wanted && quickEnds >= 3) failure = failure || S['voice.failed']
        done()
      }
      active = r
      r.start()
    }
    const timer = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000)
      setElapsed(s)
      if (s >= VOICE_MAX_SECONDS && wanted) stop()
    }, 250)

    control.current = { stop, abort: () => { wanted = false; ended = true; clearInterval(timer); try { active?.abort() } catch { /* already ended */ } } }
    setElapsed(0)
    setOn(true)
    setStatus({ text: S['voice.recording'] })
    try { begin() } catch { failure = S['voice.failed']; done() }
  }, [lang, current, onText, S])

  return { supported, on, elapsed, status, toggle }
}

/* --- the page ---------------------------------------------------------------------------------- */

/* --- video questions ------------------------------------------------------------------------------ */

type PickedVideo = { file: File; url: string; seconds: number }
const VIDEO_EXT = /\.(mp4|m4v|mov|webm|3gp|3gpp)$/i

/** How long a chosen video is, read from the file in the browser. 0 when the browser cannot tell. */
function videoSeconds(url: string): Promise<number> {
  return new Promise((resolve) => {
    const v = document.createElement('video')
    const done = (n: number) => { v.removeAttribute('src'); v.load(); resolve(n) }
    const timer = setTimeout(() => done(0), 5000)
    v.preload = 'metadata'
    v.muted = true
    v.onloadedmetadata = () => { clearTimeout(timer); done(Number.isFinite(v.duration) ? Math.round(v.duration) : 0) }
    v.onerror = () => { clearTimeout(timer); done(0) }
    v.src = url
  })
}

function sizeLabel(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}
/** "1 min" / "minti 1": the length limit, short enough for a button. */
function shortDuration(lang: string, seconds: number) {
  if (seconds % 60 === 0) return lang === 'ha' ? `minti ${seconds / 60}` : `${seconds / 60} min`
  return lang === 'ha' ? `daƙiƙa ${seconds}` : `${seconds} sec`
}
function clock(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function HomeClient(props: {
  lang: 'en' | 'ha'; S: Strings; topics: Topic[]; suggestTopics: { key: string; label: string }[]
  quota: Quota; max: number; maxSuggestion: number; whatsapp: boolean; aiAnswers: boolean; videoMaxMb: number; videoMaxSeconds: number
}) {
  const { lang, S, max } = props
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ data: AnswerView; question: string; n: number } | null>(null)
  const [error, setError] = useState<{ text: string; browse?: string } | null>(null)
  const [quota, setQuota] = useState<Quota>(props.quota)
  const [video, setVideo] = useState<PickedVideo | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const box = useRef<HTMLTextAreaElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const notice = useRef<HTMLDivElement>(null)
  // On a phone the message can be below the fold: bring it into view.
  useEffect(() => { if (error) notice.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }, [error])
  const count = Array.from(question).length
  const maxLabel = durationLabel(lang, props.videoMaxSeconds)

  const dropVideo = () => {
    if (video) URL.revokeObjectURL(video.url)
    setVideo(null)
    if (picker.current) picker.current.value = ''
  }

  async function pickVideo(file: File | undefined) {
    setError(null)
    if (!file) return
    const refuse = (text: string) => { if (picker.current) picker.current.value = ''; setError({ text }) }
    if (!file.type.startsWith('video/') && !VIDEO_EXT.test(file.name)) { refuse(S['video.bad_type']); return }
    if (file.size > props.videoMaxMb * 1024 * 1024) {
      refuse(fmt(S['video.too_big_size'], { size: (file.size / 1024 / 1024).toFixed(1), mb: props.videoMaxMb, s: maxLabel }))
      return
    }
    const url = URL.createObjectURL(file)
    const seconds = await videoSeconds(url)
    if (seconds > props.videoMaxSeconds + 1) {
      URL.revokeObjectURL(url)
      refuse(fmt(S['video.too_long_was'], { len: clock(seconds), s: maxLabel }))
      return
    }
    if (video) URL.revokeObjectURL(video.url)
    setVideo({ file, url, seconds })
    focusBox()
  }

  /*
   * A video question goes in three steps: ask the site for a one-time upload link (it checks the
   * allowance and size), upload the file straight to private storage with a progress bar, then
   * ask the site to record the question. Uploading straight to storage avoids the hosting limit
   * on request size. With local storage the site says so, and the video is posted to it instead.
   */
  async function sendVideo(v: PickedVideo, note: string) {
    setError(null)
    setResult(null)
    setBusy(true)
    setProgress(0)
    const fail = (text: string, browse?: string) => setError({ text, browse })
    const type = v.file.type.startsWith('video/') ? v.file.type : 'video/mp4'
    try {
      const startRes = await fetch('/api/video/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang, bytes: String(v.file.size), seconds: String(v.seconds), type }),
      })
      const start = await startRes.json().catch(() => ({})) as Record<string, unknown>
      if (start.quota) setQuota(start.quota as Quota)
      if (!startRes.ok || start.error) { fail(typeof start.error === 'string' ? start.error : S['video.failed'], start.browse as string | undefined); return }

      let d: Record<string, unknown>
      if (start.mode === 'direct') {
        const put = await upload('PUT', String(start.url), {
          'Content-Type': String(start.contentType), 'x-upsert': 'false', 'cache-control': 'max-age=0',
        }, v.file)
        if (put.status < 200 || put.status >= 300) {
          fail(put.status === 413 ? fmt(S['video.too_big'], { mb: props.videoMaxMb }) : S['video.failed'])
          return
        }
        setProgress(100)
        const doneRes = await fetch('/api/video/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ticket: String(start.ticket), note, lang, seconds: String(v.seconds) }),
        })
        d = await doneRes.json().catch(() => ({})) as Record<string, unknown>
        if (!doneRes.ok) d.error ??= S['video.failed']
      } else {
        const post = await upload('POST', '/api/video', {
          'Content-Type': type, 'X-Lang': lang, 'X-Note': encodeURIComponent(note), 'X-Duration': String(v.seconds),
        }, v.file)
        try { d = JSON.parse(post.text) } catch { d = {} }
        if (post.status !== 200 && !d.error) d.error = post.status === 413 ? fmt(S['video.too_big'], { mb: props.videoMaxMb }) : S['video.failed']
      }
      if (d.quota) setQuota(d.quota as Quota)
      if (d.error) { fail(String(d.error), d.browse as string | undefined); return }
      setResult({ data: d as unknown as AnswerView, question: note, n: nextResultKey() })
      setQuestion('')
      dropVideo()
    } catch {
      fail(S['video.failed'])
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }

  /* XMLHttpRequest rather than fetch, because only it reports upload progress. */
  function upload(method: string, url: string, headers: Record<string, string>, body: Blob): Promise<{ status: number; text: string }> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open(method, url)
      for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v)
      xhr.upload.onprogress = (e) => { if (e.lengthComputable) setProgress(Math.min(99, Math.round((e.loaded / e.total) * 100))) }
      xhr.onload = () => resolve({ status: xhr.status, text: xhr.responseText })
      xhr.onerror = () => reject(new Error('upload failed'))
      xhr.onabort = () => reject(new Error('upload aborted'))
      xhr.send(body)
    })
  }

  const voice = useVoice(lang, useCallback(() => box.current?.value ?? '', []), useCallback((text: string) => setQuestion(text.slice(0, max)), [max]), S)

  const focusBox = () => {
    form.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    box.current?.focus({ preventScroll: true })
  }

  async function submit(e?: React.FormEvent) {
    e?.preventDefault()
    if (busy) return
    const q = question.trim()
    if (video) { sendVideo(video, q); return }
    if (!q) { box.current?.focus(); return }
    setError(null)
    setResult(null)
    setBusy(true)
    try {
      const body = new FormData()
      body.set('question', q)
      body.set('lang', lang)
      const r = await fetch('/api/ask', { method: 'POST', body })
      const d = await r.json()
      if (d.quota) setQuota(d.quota)
      if (!r.ok || d.error) { setError({ text: d.error || S['error.network'], browse: d.browse }); return }
      setResult({ data: d as AnswerView, question: q, n: Date.now() })
    } catch {
      setError({ text: S['error.network'] })
    } finally {
      setBusy(false)
    }
  }

  const askAnother = () => { setResult(null); setQuestion(''); focusBox() }

  return (
    <>
      <section className={`ask-card${result ? ' is-answered' : ''}`} aria-labelledby="ask-h1">
        <h1 id="ask-h1">{S['ask.h1']}</h1>
        <form ref={form} onSubmit={submit} autoComplete="off">
          <label className="visually-hidden" htmlFor="question">{S['ask.label']}</label>
          <div className="field">
            <textarea id="question" ref={box} name="question" maxLength={max} rows={4} lang={lang}
              placeholder={video ? S['video.note'] : S['ask.placeholder']} value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit() }} />
            <span className={`counter${count >= max ? ' limit' : ''}`} aria-hidden="true">{count}/{max}</span>
          </div>

          {video && (
            <div className="video-pick">
              <video src={video.url} muted playsInline controls preload="metadata" aria-label={S['video.attached']} />
              <div className="video-meta">
                <b>{S['video.attached']}</b>
                <span>{[video.seconds ? clock(video.seconds) : '', sizeLabel(video.file.size)].filter(Boolean).join(' · ')}</span>
                {progress !== null ? (
                  <>
                    <span className="progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progress}%` }} /></span>
                    <span>{fmt(S['video.uploading'], { p: progress })}</span>
                  </>
                ) : (
                  <button type="button" className="video-remove" onClick={dropVideo}>{S['video.remove']}</button>
                )}
              </div>
            </div>
          )}

          <input ref={picker} type="file" accept="video/*" hidden onChange={(e) => pickVideo(e.target.files?.[0])} />
          <div className="ask-actions">
            <div className="ask-tools">
              {voice.supported && !video && (
                <button type="button" className="voice-btn" aria-pressed={voice.on} onClick={voice.toggle}>
                  <Icon name="mic" /> <span>{voice.on ? `${S['voice.stop']} · ${clock(voice.elapsed)}` : S['voice.start']}</span>
                </button>
              )}
              {!video && (
                <button type="button" className="voice-btn" onClick={() => picker.current?.click()}>
                  <Icon name="video" /> <span>{S['video.button']}</span>
                  <span className="btn-note">{fmt(S['video.max'], { s: shortDuration(lang, props.videoMaxSeconds) })}</span>
                </button>
              )}
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              <span>{busy ? (progress !== null ? fmt(S['video.uploading'], { p: progress }) : S['ask.busy']) : video ? S['video.send'] : S['ask.submit']}</span>
              {busy ? <span className="spinner" /> : <Icon name={video ? 'video' : 'arrow'} />}
            </button>
          </div>
        </form>
        {error && (
          <div className="notice" role="alert" ref={notice}>
            {error.text}
            {error.browse && <> <a href={error.browse}>{S['quota.browse']}</a></>}
          </div>
        )}
        {video && <p className="video-hint">{fmt(S['video.hint'], { s: maxLabel, mb: props.videoMaxMb })}</p>}
        {voice.status && <p className={`voice-status${voice.status.bad ? ' is-low' : ''}`} aria-live="polite">{voice.status.text}</p>}
        <p className="ask-wait">{S['ask.wait']}</p>
        <p className="ask-disclosure">{S[props.aiAnswers ? 'ask.disclosure' : 'ask.disclosure_team']}</p>
        <p className={`quota${quota.left <= 0 ? ' is-out' : ''}`}>
          <span className="quota-count">{quota.left > 0 ? fmt(S['quota.left'], quota) : S['quota.none']}</span>
        </p>
        {props.whatsapp && (
          <p className="ask-whatsapp"><a className="share-btn share-whatsapp" href="/wa" rel="nofollow"><Icon name="whatsapp" small /> {S['ask.whatsapp']}</a></p>
        )}
      </section>

      <div className="result" aria-live="polite">
        {result && <AnswerCard key={result.n} d={result.data} S={S} onAskAnother={askAnother} focusOnMount />}
      </div>

      <Suggest {...props} onAsk={(text) => { setQuestion(text.slice(0, max)); focusBox() }} />

      <section className="panels">
        <div className="panel panel-topics">
          <h2>{S['topics.h2']}</h2>
          <p className="panel-hint">{S['topics.hint']}</p>
          <div className="topic-grid">
            {props.topics.map((tp) => (
              <button key={tp.key} type="button" className="topic" onClick={() => { setQuestion(tp.ask); focusBox() }}>
                <span className={`topic-tile tone-${tp.tone}`}><Icon name={tp.icon} /></span>
                <span className="topic-label">{tp.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="panel panel-search">
          <h2>{S['search.h2']}</h2>
          <p className="panel-hint">{S['search.hint']}</p>
          <form method="get" action="/faq" className="search-row" role="search">
            <label className="visually-hidden" htmlFor="q">{S['search.label']}</label>
            <input type="search" id="q" name="q" placeholder={S['search.placeholder']} />
            <button type="submit" className="search-go" aria-label={S['search.go']}><Icon name="search" /></button>
          </form>
        </div>

        <div className="panel panel-track">
          <h2>{S['track.h2']}</h2>
          <p className="panel-hint">{S['track.hint']}</p>
          <a className="track-btn" href="/track"><Icon name="doc" /> {S['track.btn']}</a>
        </div>
      </section>
    </>
  )
}

function Suggest(props: { lang: 'en' | 'ha'; S: Strings; suggestTopics: { key: string; label: string }[]; maxSuggestion: number; onAsk: (text: string) => void }) {
  const { lang, S } = props
  const [text, setText] = useState('')
  const [topic, setTopic] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ text: string; bad: boolean } | null>(null)
  const [choice, setChoice] = useState(false)
  const area = useRef<HTMLTextAreaElement>(null)
  const voice = useVoice(lang, useCallback(() => area.current?.value ?? '', []), useCallback((t: string) => setText(t.slice(0, props.maxSuggestion)), [props.maxSuggestion]), S)

  async function send(asSuggestion: boolean) {
    if (!text.trim()) return
    setBusy(true)
    try {
      const body = new FormData()
      body.set('text', text)
      body.set('topic', topic)
      body.set('lang', lang)
      if (asSuggestion) body.set('as_suggestion', '1')
      const r = await fetch('/api/suggest', { method: 'POST', body })
      const d = await r.json()
      if (d.ok) { setStatus({ text: d.message, bad: false }); setText(''); setTopic(''); setChoice(false) }
      else if (d.looks_like_question) { setStatus({ text: d.message, bad: false }); setChoice(true) }
      else setStatus({ text: d.error || S['suggest.failed'], bad: true })
    } catch {
      setStatus({ text: S['suggest.failed'], bad: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel panel-suggest" aria-labelledby="suggest-heading">
      <h2 id="suggest-heading">{S['suggest.h2']}</h2>
      <form onSubmit={(e) => { e.preventDefault(); send(false) }} autoComplete="off">
        <label className="visually-hidden" htmlFor="suggest-text">{S['suggest.label']}</label>
        <textarea id="suggest-text" ref={area} rows={3} maxLength={props.maxSuggestion} lang={lang} placeholder={S['suggest.placeholder']}
          value={text} onChange={(e) => { setText(e.target.value); setChoice(false) }} />
        <div className="suggest-row">
          <label className="visually-hidden" htmlFor="suggest-topic">{S['suggest.topic']}</label>
          <select id="suggest-topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="">{S['suggest.topic']}</option>
            {props.suggestTopics.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
          </select>
          {voice.supported && (
            <button type="button" className="voice-btn" aria-pressed={voice.on} onClick={voice.toggle}>
              <Icon name="mic" /> <span>{voice.on ? `${S['voice.stop']} · ${clock(voice.elapsed)}` : S['suggest.voice']}</span>
            </button>
          )}
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? S['suggest.sending'] : S['suggest.send']}</button>
        </div>
        {voice.status && <p className={`voice-status${voice.status.bad ? ' is-low' : ''}`} aria-live="polite">{voice.status.text}</p>}
        {status && <p className={`suggest-status${status.bad ? ' is-bad' : ''}`} role="status">{status.text}</p>}
        {choice && (
          <div className="suggest-choice">
            <button type="button" className="btn btn-primary" onClick={() => { props.onAsk(text.trim()); setText(''); setChoice(false); setStatus(null) }}>{S['suggest.toAsk']}</button>
            <button type="button" className="btn" onClick={() => send(true)}>{S['suggest.keep']}</button>
          </div>
        )}
      </form>
    </section>
  )
}
