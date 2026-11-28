'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { allowAttempt, endSession, isAdmin, passwordMatches, startSession } from '@/lib/admin'
import { clientIp } from '@/lib/request'
import { normaliseRef, read, write, StorageUnavailableError } from '@/lib/store'
import { TOPIC_KEYS, type TopicKey } from '@/lib/topics'
import { deleteVideo } from '@/lib/video'

function field(form: FormData, name: string): string {
  const v = form.get(name)
  return typeof v === 'string' ? v : ''
}

async function guard() {
  if (!(await isAdmin())) redirect('/admin')
}

function back(tab: string, msg: string): never {
  revalidatePath('/admin')
  redirect(`/admin?tab=${tab}&msg=${encodeURIComponent(msg)}`)
}

export async function login(form: FormData) {
  if (!allowAttempt(await clientIp())) redirect('/admin?err=wait')
  if (!passwordMatches(field(form, 'password'))) redirect('/admin?err=bad')
  await startSession()
  redirect('/admin')
}

export async function logout() {
  await endSession()
  redirect('/admin')
}

/** Keep a durable reference until the private object has actually been removed. */
async function removeCompletedVideo(ref: string, file: string | undefined) {
  if (!file) return
  await deleteVideo(file)
  await write((db) => {
    const q = db.questions.find((entry) => entry.ref === ref)
    if (q && q.status !== 'pending' && q.video?.file === file) delete q.video
  })
}

export async function retryVideoCleanup(form: FormData) {
  await guard()
  const ref = normaliseRef(field(form, 'ref'))
  const file = await read((db) => db.questions.find((q) => q.ref === ref && q.status !== 'pending')?.video?.file)
  try { await removeCompletedVideo(ref, file) }
  catch (error) {
    if (!(error instanceof StorageUnavailableError)) throw error
    back('pending', 'The video could not be removed yet. Its reference is retained; try Remove video again.')
  }
  back('pending', `Private video for ${ref} removed.`)
}

/** Answer a question that was passed to the team. Optionally publish it on the answered-questions page. */
export async function answerPending(form: FormData) {
  await guard()
  const ref = normaliseRef(field(form, 'ref'))
  const answer = field(form, 'answer').replace(/\r/g, '').trim()
  const question = field(form, 'question').replace(/\s+/g, ' ').trim()
  const topic = TOPIC_KEYS.includes(field(form, 'topic') as TopicKey) ? field(form, 'topic') : 'other'
  const publish = field(form, 'publish') === 'on'
  if (!ref || answer.length < 20) back('pending', 'Write an answer of at least a sentence before saving.')
  const result = await write((db) => {
    const q = db.questions.find((x) => x.ref === ref)
    if (!q || q.status !== 'pending') return 'missing' as const
    const text = question || q.question
    // A video question has no words to publish until the team writes down what was asked.
    if (!text) return 'needs-question' as const
    const id = db.next_answer_id++
    const now = new Date().toISOString()
    db.answers.push({
      id, question: text, answer, lang: q.lang, topic, citations: [],
      source: 'bank', published: publish, created_at: now, up: 0, down: 0,
    })
    q.status = 'answered'
    q.answer_id = id
    q.answered_at = now
    q.topic = topic
    if (!q.question) q.question = text
    const file = q.video?.file
    return { file }
  })
  if (result === 'needs-question') back('pending', `Write the question from the video for ${ref} first.`)
  if (result === 'missing') back('pending', `Question ${ref} was not found.`)
  try { await removeCompletedVideo(ref, result.file) }
  catch (error) {
    if (!(error instanceof StorageUnavailableError)) throw error
    back('pending', `Answered ${ref}. The private video still needs removal; use the video cleanup button.`)
  }
  back('pending', `Answered ${ref}${publish ? ' and published' : ''}.`)
}

export async function closePending(form: FormData) {
  await guard()
  const ref = normaliseRef(field(form, 'ref'))
  const file = await write((db) => {
    const q = db.questions.find((x) => x.ref === ref)
    if (!q || q.status !== 'pending') return undefined
    q.status = 'closed'
    const f = q.video?.file
    return f
  })
  try { await removeCompletedVideo(ref, file) }
  catch (error) {
    if (!(error instanceof StorageUnavailableError)) throw error
    back('pending', `Closed ${ref}. The private video still needs removal; use the video cleanup button.`)
  }
  back('pending', `Closed ${ref}.`)
}

/** After the asker has been told, delete their contact details, as the privacy notice promises. */
export async function clearContact(form: FormData) {
  await guard()
  const ref = normaliseRef(field(form, 'ref'))
  await write((db) => { const q = db.questions.find((x) => x.ref === ref); if (q) { q.contact_email = ''; q.contact_whatsapp = '' } })
  back(field(form, 'tab') || 'answered', `Contact details for ${ref} deleted.`)
}

export async function setPublished(form: FormData) {
  await guard()
  const id = Number(field(form, 'id'))
  const on = field(form, 'on') === '1'
  await write((db) => { const a = db.answers.find((x) => x.id === id); if (a) a.published = on })
  back(field(form, 'tab') || 'answers', `Answer ${id} ${on ? 'published' : 'unpublished'}.`)
}

/** Edit an answer's wording. A computer-prepared answer edited by the team becomes "Checked and approved". */
export async function editAnswer(form: FormData) {
  await guard()
  const id = Number(field(form, 'id'))
  const answer = field(form, 'answer').replace(/\r/g, '').trim()
  const question = field(form, 'question').replace(/\s+/g, ' ').trim()
  if (answer.length < 20 || question.length < 5) back('answers', 'The question and answer cannot be empty.')
  await write((db) => {
    const a = db.answers.find((x) => x.id === id)
    if (!a) return
    a.answer = answer
    a.question = question
    if (a.source === 'generated') a.source = 'bank'
  })
  back('answers', `Answer ${id} saved.`)
}

export async function resolveReport(form: FormData) {
  await guard()
  const id = Number(field(form, 'id'))
  await write((db) => { const r = db.reports.find((x) => x.id === id); if (r) r.resolved = true })
  back('reports', 'Report marked as handled.')
}
