import { randomBytes, randomInt, createHash } from 'node:crypto'
import path from 'node:path'
import { SEED_ANSWERS } from './seed'

export type AnswerSource = 'official' | 'bank' | 'generated'
export type StoredAnswer = {
  id: number; question: string; answer: string; lang: string; topic: string; citations: string[]
  source: AnswerSource; published: boolean; created_at: string; up: number; down: number
}
export type QuestionStatus = 'answered_auto' | 'pending' | 'answered' | 'closed' | 'declined'
export type StoredQuestion = {
  ref: string; question: string; lang: string
  kind: 'bank' | 'generated' | 'refused' | 'personal' | 'declined' | 'unavailable' | 'video'
  video?: { file: string; mime: string; bytes: number; seconds: number }
  status: QuestionStatus; answer_id: number | null; topic: string
  contact_email: string; contact_whatsapp: string; created_at: string; answered_at: string; latency_ms: number
}
export type StoredSuggestion = { id: number; text: string; topic: string; lang: string; created_at: string }
export type StoredReport = { id: number; ref: string; answer_id: number | null; reason: string; note: string; created_at: string; resolved: boolean }
export type Db = {
  version: 1; next_answer_id: number; next_id: number
  answers: StoredAnswer[]; questions: StoredQuestion[]; suggestions: StoredSuggestion[]; reports: StoredReport[]
  quota: Record<string, Record<string, number>>; votes: Record<string, string[]>; salt: string
}

export function dataDir(): string {
  return path.resolve(/* turbopackIgnore: true */ process.env.ASKNAMI_DATA_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), '.data'))
}

export function freshState(): Db {
  const now = new Date().toISOString()
  return {
    version: 1, next_answer_id: SEED_ANSWERS.length + 1, next_id: 1,
    answers: structuredClone(SEED_ANSWERS).map((s, i) => ({ ...s, id: i + 1, published: true, created_at: now, up: 0, down: 0 })),
    questions: [], suggestions: [], reports: [], quota: {}, votes: {}, salt: randomBytes(16).toString('hex'),
  }
}

const record = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value))
const texts = (value: Record<string, unknown>, names: string[]) => names.every((name) => typeof value[name] === 'string')
const positive = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0
const natural = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const timestamp = (value: unknown): value is string => typeof value === 'string' && Number.isFinite(Date.parse(value))
const language = (value: unknown) => value === 'en' || value === 'ha'
const reference = /^NM-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/
const dayPattern = /^\d{4}-\d{2}-\d{2}$/
const videoName = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(mp4|mov|webm|3gp)$/i
const videoMime: Record<string, string> = { mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', '3gp': 'video/3gpp' }

/** Reject a damaged or incompatible snapshot instead of replacing it with empty data. */
export function validState(value: unknown): value is Db {
  if (!record(value) || value.version !== 1 || !positive(value.next_answer_id) || !positive(value.next_id)
    || typeof value.salt !== 'string' || !/^[a-f0-9]{32}$/.test(value.salt)
    || !Array.isArray(value.answers) || !Array.isArray(value.questions) || !Array.isArray(value.suggestions) || !Array.isArray(value.reports)
    || !record(value.quota) || !record(value.votes)) return false
  const answerIds = new Set<number>()
  for (const answer of value.answers) {
    if (!record(answer) || !positive(answer.id) || answer.id >= value.next_answer_id || answerIds.has(answer.id)
      || !texts(answer, ['question', 'answer', 'lang', 'topic', 'created_at']) || !language(answer.lang) || !timestamp(answer.created_at)
      || !['official', 'bank', 'generated'].includes(String(answer.source)) || typeof answer.published !== 'boolean'
      || !natural(answer.up) || !natural(answer.down) || !Array.isArray(answer.citations) || !answer.citations.every((id) => typeof id === 'string')) return false
    answerIds.add(answer.id)
  }
  const refs = new Set<string>()
  const videos = new Set<string>()
  for (const question of value.questions) {
    if (!record(question) || !texts(question, ['ref', 'question', 'lang', 'topic', 'contact_email', 'contact_whatsapp', 'created_at', 'answered_at'])
      || typeof question.ref !== 'string' || !reference.test(question.ref) || refs.has(question.ref) || !language(question.lang)
      || !['bank', 'generated', 'refused', 'personal', 'declined', 'unavailable', 'video'].includes(String(question.kind))
      || !['answered_auto', 'pending', 'answered', 'closed', 'declined'].includes(String(question.status))
      || !timestamp(question.created_at) || (question.answered_at !== '' && !timestamp(question.answered_at))
      || !natural(question.latency_ms) || (question.answer_id !== null && (!positive(question.answer_id) || !answerIds.has(question.answer_id)))) return false
    if (question.video !== undefined) {
      const video = question.video
      if (!record(video) || typeof video.file !== 'string' || !videoName.test(video.file) || videos.has(video.file)
        || video.mime !== videoMime[video.file.split('.').pop()!.toLowerCase()] || !positive(video.bytes)
        || typeof video.seconds !== 'number' || !Number.isFinite(video.seconds) || video.seconds < 0 || question.kind !== 'video') return false
      videos.add(video.file)
    }
    refs.add(question.ref)
  }
  const entryIds = new Set<number>()
  for (const suggestion of value.suggestions) {
    if (!record(suggestion) || !positive(suggestion.id) || suggestion.id >= value.next_id || entryIds.has(suggestion.id)
      || !texts(suggestion, ['text', 'topic', 'lang', 'created_at']) || !language(suggestion.lang) || !timestamp(suggestion.created_at)) return false
    entryIds.add(suggestion.id)
  }
  for (const report of value.reports) {
    if (!record(report) || !positive(report.id) || report.id >= value.next_id || entryIds.has(report.id)
      || !texts(report, ['ref', 'reason', 'note', 'created_at']) || !timestamp(report.created_at) || typeof report.resolved !== 'boolean'
      || (report.ref !== '' && (typeof report.ref !== 'string' || !refs.has(report.ref)))
      || (report.answer_id !== null && (!positive(report.answer_id) || !answerIds.has(report.answer_id)))) return false
    entryIds.add(report.id)
  }
  for (const [day, counters] of Object.entries(value.quota)) {
    if (!dayPattern.test(day) || !record(counters) || Object.values(counters).some((count) => !natural(count))) return false
  }
  for (const [day, votes] of Object.entries(value.votes)) {
    if (!dayPattern.test(day) || !Array.isArray(votes) || !votes.every((vote) => typeof vote === 'string')) return false
  }
  return true
}

/** Today's date in Nigeria (UTC+1, no daylight saving), as YYYY-MM-DD. */
export function lagosDay(at = Date.now()): string {
  return new Date(at + 60 * 60 * 1000).toISOString().slice(0, 10)
}
const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export function newRef(existing: Set<string>): string {
  for (;;) {
    let value = ''
    for (let i = 0; i < 6; i++) value += REF_ALPHABET[randomInt(REF_ALPHABET.length)]
    const ref = `NM-${value}`
    if (!existing.has(ref)) return ref
  }
}
export function normaliseRef(input: string): string {
  const clean = input.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const body = clean.startsWith('NM') ? clean.slice(2) : clean
  return body.length === 6 ? `NM-${body}` : ''
}
export function hashKey(salt: string, value: string): string {
  return createHash('sha256').update(`${salt}:${value}`).digest('hex').slice(0, 24)
}
export function pruneQuota(db: Db) {
  const keep = new Set([lagosDay(), lagosDay(Date.now() - 86400000)])
  for (const day of Object.keys(db.quota)) if (!keep.has(day)) delete db.quota[day]
  for (const day of Object.keys(db.votes)) if (!keep.has(day)) delete db.votes[day]
}
