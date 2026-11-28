import type { Citation } from './corpus'

export type AnswerSource = 'official' | 'bank' | 'generated' | 'refused' | 'received' | 'personal' | 'declined' | 'unavailable' | 'video'

/** What the page needs to draw one answer. Sent by /api/ask, and built server-side for answer pages. */
export type AnswerView = {
  source: AnswerSource
  refused: boolean
  answer: string
  citations: Citation[]
  answer_id: number | null
  report: string
  escalation: string | null
  notice: string | null
  lang: 'en' | 'ha'
  latency_ms: number
}

export type Strings = Record<string, string>

export function fmt(s: string, params: Record<string, string | number>): string {
  return Object.entries(params).reduce((acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)), s)
}

/** "2 minutes" / "minti 2": a duration limit as people say it. */
export function durationLabel(lang: string, seconds: number): string {
  if (seconds % 60 === 0) {
    const m = seconds / 60
    return lang === 'ha' ? `minti ${m}` : `${m} minute${m === 1 ? '' : 's'}`
  }
  return lang === 'ha' ? `daƙiƙa ${seconds}` : `${seconds} seconds`
}
