import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { t } from '@/lib/i18n'
import { pageLang } from '@/lib/request'
import { whatsappNumber } from '@/lib/site'
import { PageShell } from '../components/Chrome'
import { Icon } from '../components/Icons'

export const metadata: Metadata = { title: 'Ask on WhatsApp', robots: { index: false } }

/* The notice is read before WhatsApp opens. Only ?ok=1 opens the chat, and the number never appears in the page. */
export default async function Wa(props: PageProps<'/wa'>) {
  const number = whatsappNumber()
  if (!number) notFound()
  const sp = await props.searchParams
  if (sp.ok === '1') redirect(`https://wa.me/${number}`)
  const lang = await pageLang(props.searchParams)
  return (
    <PageShell lang={lang}>
      <div className="wa-notice-page">
        <div className="wa-notice-inner">
          <h1 className="wa-notice-title"><Icon name="whatsapp" small /> {t(lang, 'wa.title')}</h1>
          <p className="wa-notice-text">{t(lang, 'wa.text')}</p>
          <div className="wa-notice-actions">
            <a className="btn btn-primary" href="/wa?ok=1" rel="nofollow">{t(lang, 'wa.ok')}</a>
            <Link className="btn btn-quiet" href="/">{t(lang, 'wa.cancel')}</Link>
          </div>
        </div>
      </div>
    </PageShell>
  )
}
