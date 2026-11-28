import type { Metadata, Viewport } from 'next'
import { cookies } from 'next/headers'
import { isLang, t } from '@/lib/i18n'
import { site } from '@/lib/site'
import { THEME_BOOT } from './components/ThemeToggle'
import './globals.css'

async function currentLang() {
  const c = (await cookies()).get('an_lang')?.value
  return isLang(c) ? c : 'en'
}

export async function generateMetadata(): Promise<Metadata> {
  const lang = await currentLang()
  const title = t(lang, 'meta.title')
  const description = t(lang, 'meta.description')
  return {
    metadataBase: new URL(site.url),
    title: { default: title, template: `%s · ${site.name}` },
    description,
    alternates: { canonical: '/', languages: { en: '/?lang=en', ha: '/?lang=ha', 'x-default': '/' } },
    openGraph: {
      siteName: site.name,
      type: 'website',
      locale: lang === 'ha' ? 'ha_NG' : 'en_NG',
      title,
      description,
      images: [{ url: '/brand/asknami-og.png', width: 1200, height: 630, alt: t(lang, 'hero.alt') }],
    },
    twitter: { card: 'summary_large_image', title, description, images: ['/brand/asknami-og.png'] },
    robots: { index: true, follow: true },
  }
}

export const viewport: Viewport = {
  themeColor: '#053a1c',
  colorScheme: 'light dark',
  width: 'device-width',
  initialScale: 1,
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const lang = await currentLang()
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>
        <a className="skip-link" href="#main">{lang === 'ha' ? 'Tsallake zuwa abun ciki' : 'Skip to content'}</a>
        {children}
      </body>
    </html>
  )
}
