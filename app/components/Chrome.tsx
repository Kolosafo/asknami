import Image from 'next/image'
import Link from 'next/link'
import { LANG_NAMES, LANGS, t, type Lang } from '@/lib/i18n'
import { site, whatsappNumber } from '@/lib/site'
import { Icon } from './Icons'
import ThemeToggle from './ThemeToggle'
import WaNotice from './WaNotice'

export function themeLabels(lang: Lang) {
  return { group: t(lang, 'theme.group'), auto: t(lang, 'theme.auto'), light: t(lang, 'theme.light'), dark: t(lang, 'theme.dark') }
}

export function LangPicker({ lang }: { lang: Lang }) {
  return (
    <nav className="lang-picker" aria-label={t(lang, 'lang.group')}>
      {LANGS.map((l) => (
        <a key={l} href={`?lang=${l}`} hrefLang={l} lang={l} aria-current={l === lang ? 'true' : undefined}>{LANG_NAMES[l]}</a>
      ))}
    </nav>
  )
}

export function Tools({ lang }: { lang: Lang }) {
  return (
    <>
      <ThemeToggle labels={themeLabels(lang)} />
      <LangPicker lang={lang} />
    </>
  )
}

/** The dark band at the foot of every page: channels, languages, party, legal links. */
export function ChannelBar({ lang }: { lang: Lang }) {
  const wa = whatsappNumber()
  return (
    <footer className="channel-bar">
      <div className="channel-group">
        <Icon name="globe" small />
        <span className="channel-label">{t(lang, 'channels.available')}</span>
        <span className="chan on"><Icon name="monitor" small /> {t(lang, 'channels.web')}</span>
        <span className="chan on"><Icon name="mic" small /> {t(lang, 'channels.voice')}</span>
        <span className="chan on"><Icon name="video" small /> {t(lang, 'channels.video')}</span>
        {wa ? (
          <a className="chan on" href="/wa" rel="nofollow"><Icon name="whatsapp" small /> {t(lang, 'channels.whatsapp')}</a>
        ) : (
          <span className="chan off"><Icon name="whatsapp" small /> {t(lang, 'channels.whatsapp')} <span className="chan-soon">{t(lang, 'channels.soon')}</span></span>
        )}
        {wa && <WaNotice lang={lang} />}
      </div>

      <span className="channel-sep" aria-hidden="true" />

      <div className="channel-group">
        <Icon name="globe" small />
        <span className="channel-label">{t(lang, 'channels.languages')}</span>
        {LANGS.map((l) => (
          <a key={l} className="lang on" href={`?lang=${l}`} lang={l}>{LANG_NAMES[l]}</a>
        ))}
      </div>

      <span className="channel-sep" aria-hidden="true" />

      <a className="party-slot" href={site.officialSite} target="_blank" rel="noopener">
        <span className="party-mark"><Image src="/brand/pdp-logo.png" alt="" width={26} height={26} /></span>
        <span>{site.party} · {t(lang, 'legal.official')}</span>
      </a>

      {/* Who runs the platform, where askatiku.ng credits its operator. */}
      <a className="partner-slot" href={site.operatorUrl} target="_blank" rel="noopener">
        <span className="partner-by">{t(lang, 'credit.by')}</span>
        <span className="partner-mark"><Image src="/brand/butanshayiboys-logo.png" alt={site.operator} width={560} height={123} /></span>
      </a>

      <nav className="legal-links" aria-label={`${t(lang, 'legal.terms')} · ${t(lang, 'legal.privacy')}`}>
        <Link href="/terms">{t(lang, 'legal.terms')}</Link>
        <Link href="/privacy">{t(lang, 'legal.privacy')}</Link>
      </nav>
    </footer>
  )
}

/** Inner pages: the portal card with a compact header, the logo linked home, and the channel bar. */
export function PageShell({ lang, children, wide }: { lang: Lang; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="portal-wrap">
      <div className="portal">
        <header className="page-head">
          <Link href="/" className="page-brand" aria-label="Ask Nami">
            <Image src="/brand/asknami-logo.png" alt={t(lang, 'hero.alt')} width={800} height={285} priority style={{ width: 'auto' }} />
          </Link>
          <div className="page-tools"><Tools lang={lang} /></div>
        </header>
        <main id="main" className={`page-body${wide ? ' wide' : ''}`}>{children}</main>
        <ChannelBar lang={lang} />
      </div>
    </div>
  )
}
