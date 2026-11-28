import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { clientStrings, t } from '@/lib/i18n'
import { pageLang } from '@/lib/request'
import { read } from '@/lib/store'
import { excerpt, viewOf } from '@/lib/views'
import AnswerCard from '../../components/AnswerCard'
import { PageShell } from '../../components/Chrome'

async function load(id: string) {
  const n = Number(id)
  if (!Number.isInteger(n) || n < 1) return null
  return read((db) => db.answers.find((a) => a.id === n && a.published) ?? null)
}

export async function generateMetadata(props: PageProps<'/a/[id]'>): Promise<Metadata> {
  const a = await load((await props.params).id)
  if (!a) return { title: 'Answer not found' }
  return {
    title: a.question,
    description: excerpt(a.answer),
    alternates: { canonical: `/a/${a.id}` },
    openGraph: { title: `${a.question} — Muhammad Nami answers`, description: excerpt(a.answer), type: 'article' },
  }
}

export default async function AnswerPage(props: PageProps<'/a/[id]'>) {
  const lang = await pageLang(props.searchParams)
  const a = await load((await props.params).id)
  if (!a) notFound()
  return (
    <PageShell lang={lang} wide>
      <div className="answer-page">
        <AnswerCard d={viewOf(a, lang)} S={clientStrings(a.lang === 'ha' ? 'ha' : lang)} question={a.question} />
      </div>
      <p className="page-back"><Link href="/">{t(lang, 'page.back')}</Link> · <Link href="/faq">{t(lang, 'faq.title')}</Link></p>
    </PageShell>
  )
}
