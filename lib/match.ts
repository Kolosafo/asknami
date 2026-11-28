/*
 * Plain word matching, used for two jobs that need no model:
 * finding an approved answer to the same question, and searching the
 * answered questions. English and Hausa share one tokeniser.
 */

const STOP = new Set(
  (
    // English
    'a an and are as at be been by can could do does did for from has have how i if in into is it its me my of on or ' +
    'our please sir so that the their them there these they this those to us was we were what when where which who whom ' +
    'why will with would you your yours about tell plan plans going do give also any some more much very just like ' +
    // Hausa
    'a da na ta ne ce ka ki ku mu su shi ita ni kai ke ya yi za zai zan zamu zaku game kan wa ga cikin daga don domin ' +
    'me menene mene yaya ta yaya yaushe ina wane wace wanne wadanne shin to amma kuma ko idan sai har tun nan can wannan ' +
    'wancan waɗannan shirinka shirin naka ' +
    // Every question here is about Niger State and its candidate
    'niger state neja jihar jiha nami muhammad mamman governor gwamna'
  ).split(/\s+/),
)

export function normalise(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ɓ]/g, 'b').replace(/[ɗ]/g, 'd').replace(/[ƙ]/g, 'k').replace(/[ƴ]/g, 'y')
    .replace(/[’'`]/g, '')
    .replace(/[^a-z0-9₦\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function stem(w: string): string {
  if (w.length > 5 && w.endsWith('ies')) return w.slice(0, -3) + 'y'
  if (w.length > 4 && w.endsWith('es')) return w.slice(0, -2)
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1)
  return w
}

export function tokens(s: string): string[] {
  return normalise(s).split(' ').filter((w) => w.length > 1 && !STOP.has(w)).map(stem)
}

/** How alike two questions are, 0..1 (Dice coefficient over content words). */
export function similarity(a: string, b: string): number {
  const ta = new Set(tokens(a))
  const tb = new Set(tokens(b))
  if (ta.size === 0 || tb.size === 0) return normalise(a) === normalise(b) ? 1 : 0
  let shared = 0
  for (const w of ta) if (tb.has(w)) shared++
  return (2 * shared) / (ta.size + tb.size)
}

/** A search score for one document against a query: share of query words found, title weighted. */
export function searchScore(query: string, title: string, body: string): number {
  const q = [...new Set(tokens(query))]
  if (q.length === 0) return 0
  const tt = new Set(tokens(title))
  const tb = new Set(tokens(body))
  let score = 0
  for (const w of q) {
    if (tt.has(w)) score += 2
    else if (tb.has(w)) score += 1
    else if ([...tt, ...tb].some((x) => x.length > 3 && (x.startsWith(w) || w.startsWith(x)))) score += 0.5
  }
  return score / (q.length * 2)
}

const GREETING = /^(hi+|hello+|hey+|salam|salaam|assalamu ?alaikum|sannu|ina kwana|ina wuni|good (morning|afternoon|evening)|ok|okay|test|thanks?|thank you|na gode)[\s.!?]*$/i

/** True when the text cannot be a question worth answering: a greeting, a word or two. */
export function tooThin(s: string): boolean {
  const t = s.trim()
  return t.length < 8 || GREETING.test(t) || normalise(t).split(' ').length < 2
}
