import type { Lang } from './i18n'

export type TopicKey =
  | 'finance' | 'security' | 'agriculture' | 'youth' | 'education'
  | 'health' | 'women' | 'infrastructure' | 'power' | 'governance' | 'other'

export type Tone = 'violet' | 'amber' | 'plum' | 'sky' | 'blue' | 'leaf' | 'mint' | 'steel'

type Topic = { key: TopicKey; label: Record<Lang, string>; ask: Record<Lang, string>; tone: Tone; icon: string }

/** The tiles under "Popular Topics", in display order. Each fills the question box with its question. */
export const POPULAR: Topic[] = [
  { key: 'finance', tone: 'violet', icon: 'finance',
    label: { en: 'Finance', ha: 'Kuɗin Jiha' },
    ask: { en: 'How will Niger State fund itself?', ha: 'Ta yaya Jihar Neja za ta ciyar da kanta?' } },
  { key: 'security', tone: 'amber', icon: 'security',
    label: { en: 'Security', ha: 'Tsaro' },
    ask: { en: 'What will you do about insecurity?', ha: 'Me za ka yi game da rashin tsaro?' } },
  { key: 'agriculture', tone: 'leaf', icon: 'agriculture',
    label: { en: 'Agriculture', ha: 'Noma' },
    ask: { en: 'What is your plan for agriculture?', ha: 'Menene shirinka na noma?' } },
  { key: 'youth', tone: 'blue', icon: 'jobs',
    label: { en: 'Youth and Jobs', ha: 'Matasa da Ayyukan Yi' },
    ask: { en: 'What is your plan for young people and jobs?', ha: 'Menene shirinka ga matasa da ayyukan yi?' } },
  { key: 'education', tone: 'plum', icon: 'education',
    label: { en: 'Education', ha: 'Ilimi' },
    ask: { en: 'What is your plan for education?', ha: 'Menene shirinka na ilimi?' } },
  { key: 'health', tone: 'sky', icon: 'health',
    label: { en: 'Healthcare', ha: 'Kiwon Lafiya' },
    ask: { en: 'What is your plan for healthcare?', ha: 'Menene shirinka na kiwon lafiya?' } },
  { key: 'women', tone: 'mint', icon: 'women',
    label: { en: 'Rural Women', ha: 'Matan Karkara' },
    ask: { en: 'What will you do for rural women?', ha: 'Me za ka yi wa matan karkara?' } },
  { key: 'infrastructure', tone: 'steel', icon: 'infrastructure',
    label: { en: 'Infrastructure', ha: 'Ababen More Rayuwa' },
    ask: { en: 'What will you do about roads and infrastructure?', ha: 'Me za ka yi game da hanyoyi da ababen more rayuwa?' } },
]

/** Choices in the suggestion box's topic list, and the topics an answer can be filed under. */
export const SUGGEST_TOPICS: { key: TopicKey; label: Record<Lang, string> }[] = [
  ...POPULAR.map(({ key, label }) => ({ key, label })),
  { key: 'power', label: { en: 'Power and Water', ha: 'Wutar Lantarki da Ruwa' } },
  { key: 'governance', label: { en: 'Governance', ha: 'Shugabanci' } },
]

export const TOPIC_KEYS: TopicKey[] = [...SUGGEST_TOPICS.map((t) => t.key), 'other']

export function topicLabel(key: string, lang: Lang): string {
  return SUGGEST_TOPICS.find((t) => t.key === key)?.label[lang] ?? ''
}
