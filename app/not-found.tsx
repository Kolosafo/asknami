import Link from 'next/link'
import { cookies } from 'next/headers'
import { isLang, t } from '@/lib/i18n'
import { PageShell } from './components/Chrome'

export default async function NotFound() {
  const c = (await cookies()).get('an_lang')?.value
  const lang = isLang(c) ? c : 'en'
  return (
    <PageShell lang={lang}>
      <div className="page-intro">
        <h1>{t(lang, 'notfound.title')}</h1>
        <p className="thesis">{t(lang, 'notfound.text')}</p>
      </div>
      <p className="page-back"><Link href="/">{t(lang, 'page.back')}</Link></p>
    </PageShell>
  )
}
