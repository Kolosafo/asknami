import 'server-only'
import { askClaude } from './claude'
import { citationFor, type Citation } from './corpus'
import { t, type Lang } from './i18n'
import { similarity } from './match'
import { aiAnswers, dailyLimit, ipDailyLimit } from './site'
import { hashKey, lagosDay, newRef, pruneQuota, read, write, type StoredAnswer, type StoredQuestion } from './store'
import type { AnswerSource, AnswerView } from './types'

export type Quota = { left: number; limit: number }

/** Admission is rechecked in the committed database write across app instances. */
export class QuestionQuotaError extends Error {
  constructor(readonly reason: 'device' | 'network') {
    super('The daily question allowance has been used.')
    this.name = 'QuestionQuotaError'
  }
}

/** The same uploaded video was already recorded as a question (a repeated completion request). */
export class DuplicateVideoError extends Error {
  constructor(readonly ref: string) {
    super('This video has already been sent.')
    this.name = 'DuplicateVideoError'
  }
}

/** answer_id is set only for a published answer, which has its own page to share; report is the question's reference. */
export type AskResponse = AnswerView & { quota: Quota }

export async function quotaFor(deviceId: string | null): Promise<Quota> {
  const limit = dailyLimit()
  if (!deviceId) return { left: limit, limit }
  return read((db) => {
    const used = db.quota[lagosDay()]?.[`d:${hashKey(db.salt, deviceId)}`] ?? 0
    return { left: Math.max(0, limit - used), limit }
  })
}

/** Whether this device and network may ask now. Does not count the question. */
export async function mayAsk(deviceId: string, ip: string): Promise<'ok' | 'device' | 'network'> {
  return read((db) => {
    const day = db.quota[lagosDay()] ?? {}
    if ((day[`d:${hashKey(db.salt, deviceId)}`] ?? 0) >= dailyLimit()) return 'device'
    if (ip && (day[`i:${hashKey(db.salt, ip)}`] ?? 0) >= ipDailyLimit()) return 'network'
    return 'ok'
  })
}

async function findApproved(question: string, lang: Lang): Promise<StoredAnswer | null> {
  // Only a near-identical question reuses an answer: anything more specific
  // (a place, a group, a detail) deserves its own answer from the team.
  const threshold = 0.8
  return read((db) => {
    let best: StoredAnswer | null = null
    let score = 0
    for (const a of db.answers) {
      if (!a.published || a.lang !== lang) continue
      const s = similarity(question, a.question)
      if (s > score || (s === score && best && a.source === 'bank' && best.source !== 'bank')) { best = a; score = s }
    }
    return score >= threshold ? best : null
  })
}

type Outcome = {
  kind: StoredQuestion['kind']
  answer: string
  citations: string[]
  topic: string
  approved: StoredAnswer | null
}

async function decide(question: string, lang: Lang): Promise<Outcome> {
  const approved = await findApproved(question, lang)
  if (approved) {
    return { kind: 'bank', answer: approved.answer, citations: approved.citations, topic: approved.topic, approved }
  }
  if (!aiAnswers()) {
    // Team answering: stored as waiting, answered from /admin.
    return { kind: 'refused', answer: '', citations: [], topic: 'other', approved: null }
  }
  try {
    const v = await askClaude(question, lang)
    if (v.status === 'answered') return { kind: 'generated', answer: v.answer, citations: v.citations, topic: v.topic, approved: null }
    if (v.status === 'personal') return { kind: 'personal', answer: '', citations: [], topic: v.topic, approved: null }
    if (v.status === 'declined') return { kind: 'declined', answer: '', citations: [], topic: v.topic, approved: null }
    return { kind: 'refused', answer: '', citations: [], topic: v.topic, approved: null }
  } catch (error) {
    console.error('Answer service failed:', error instanceof Error ? `${error.name}: ${error.message}` : 'unknown error')
    return { kind: 'unavailable', answer: '', citations: [], topic: 'other', approved: null }
  }
}

/** Answer one question, record it, count it against the allowance, and build the page's response. */
export async function answerQuestion(question: string, lang: Lang, deviceId: string, ip: string): Promise<AskResponse> {
  const started = Date.now()
  const outcome = await decide(question, lang)
  const latency = Date.now() - started
  const passedOn = outcome.kind === 'refused' || outcome.kind === 'personal' || outcome.kind === 'unavailable'

  const saved = await write((db) => {
    pruneQuota(db)
    const day = (db.quota[lagosDay()] ??= {})
    const dKey = `d:${hashKey(db.salt, deviceId)}`
    const iKey = ip ? `i:${hashKey(db.salt, ip)}` : ''
    if ((day[dKey] ?? 0) >= dailyLimit()) throw new QuestionQuotaError('device')
    if (iKey && (day[iKey] ?? 0) >= ipDailyLimit()) throw new QuestionQuotaError('network')
    day[dKey] = (day[dKey] ?? 0) + 1
    if (iKey) day[iKey] = (day[iKey] ?? 0) + 1

    let answerId: number | null = outcome.approved?.id ?? null
    if (outcome.kind === 'generated') {
      answerId = db.next_answer_id++
      db.answers.push({
        id: answerId, question, answer: outcome.answer, lang, topic: outcome.topic, citations: outcome.citations,
        source: 'generated', published: false, created_at: new Date().toISOString(), up: 0, down: 0,
      })
    }
    const ref = newRef(new Set(db.questions.map((q) => q.ref)))
    const now = new Date().toISOString()
    db.questions.push({
      ref, question, lang, kind: outcome.kind,
      status: passedOn ? 'pending' : outcome.kind === 'declined' ? 'declined' : 'answered_auto',
      answer_id: answerId, topic: outcome.topic, contact_email: '', contact_whatsapp: '',
      created_at: now, answered_at: passedOn ? '' : now, latency_ms: latency,
    })
    const used = day[dKey]
    return { ref, answerId, left: Math.max(0, dailyLimit() - used) }
  })

  const teamMode = !aiAnswers()
  const source: AnswerSource = outcome.kind === 'bank' ? (outcome.approved?.source === 'bank' ? 'bank' : 'official')
    : outcome.kind === 'refused' && teamMode ? 'received' : outcome.kind
  const text =
    outcome.kind === 'refused' ? t(lang, teamMode ? 'answer.received' : 'answer.refused')
    : outcome.kind === 'personal' ? t(lang, 'answer.personal')
    : outcome.kind === 'declined' ? t(lang, 'answer.declined')
    : outcome.kind === 'unavailable' ? t(lang, 'answer.unavailable')
    : outcome.answer

  // Hausa answers written by the model from English passages say so; campaign-published Hausa does not need to.
  const usesEnglishOnly = outcome.citations.some((id) => !citationFor(id, 'ha') || citationFor(id, 'ha')?.text === citationFor(id, 'en')?.text)
  const notice = lang === 'ha' && outcome.kind === 'generated' && usesEnglishOnly ? t(lang, 'mt.notice') : null

  return {
    source,
    refused: passedOn || outcome.kind === 'declined',
    answer: text,
    citations: outcome.citations.map((id) => citationFor(id, lang)).filter((c): c is Citation => c !== null),
    answer_id: outcome.approved?.published ? outcome.approved.id : null,
    report: saved.ref,
    escalation: passedOn ? saved.ref : null,
    notice,
    lang,
    latency_ms: latency,
    quota: { left: saved.left, limit: dailyLimit() },
  }
}

/** Record a video question: always passed to the team, and counted against the same daily allowance. */
export async function recordVideoQuestion(
  note: string, lang: Lang, video: { file: string; mime: string; bytes: number; seconds: number }, deviceId: string, ip: string,
): Promise<AskResponse> {
  const saved = await write((db) => {
    pruneQuota(db)
    const day = (db.quota[lagosDay()] ??= {})
    const dKey = `d:${hashKey(db.salt, deviceId)}`
    const iKey = ip ? `i:${hashKey(db.salt, ip)}` : ''
    if ((day[dKey] ?? 0) >= dailyLimit()) throw new QuestionQuotaError('device')
    if (iKey && (day[iKey] ?? 0) >= ipDailyLimit()) throw new QuestionQuotaError('network')
    day[dKey] = (day[dKey] ?? 0) + 1
    const existing = db.questions.find((q) => q.video?.file === video.file)
    if (existing) throw new DuplicateVideoError(existing.ref)
    if (iKey) day[iKey] = (day[iKey] ?? 0) + 1
    const ref = newRef(new Set(db.questions.map((q) => q.ref)))
    db.questions.push({
      ref, question: note, lang, kind: 'video', status: 'pending', answer_id: null, topic: 'other',
      contact_email: '', contact_whatsapp: '', created_at: new Date().toISOString(), answered_at: '', latency_ms: 0, video,
    })
    return { ref, left: Math.max(0, dailyLimit() - day[dKey]) }
  })
  return {
    source: 'video', refused: true, answer: t(lang, 'answer.video'), citations: [], answer_id: null,
    report: saved.ref, escalation: saved.ref, notice: null, lang, latency_ms: 0,
    quota: { left: saved.left, limit: dailyLimit() },
  }
}
