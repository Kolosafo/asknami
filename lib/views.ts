import 'server-only'
import { citationFor, type Citation } from './corpus'
import type { Lang } from './i18n'
import type { StoredAnswer } from './store'
import type { AnswerView } from './types'

export function viewOf(a: StoredAnswer, lang: Lang): AnswerView {
  return {
    source: a.source,
    refused: false,
    answer: a.answer,
    citations: a.citations.map((id) => citationFor(id, a.lang === 'ha' ? 'ha' : lang)).filter((c): c is Citation => c !== null),
    answer_id: a.published ? a.id : null,
    report: '',
    escalation: null,
    notice: null,
    lang: a.lang === 'ha' ? 'ha' : 'en',
    latency_ms: 0,
  }
}

export function excerpt(s: string, n = 160): string {
  const flat = s.replace(/\s+/g, ' ').trim()
  return flat.length <= n ? flat : `${flat.slice(0, n - 1).replace(/\s+\S*$/, '')}…`
}
