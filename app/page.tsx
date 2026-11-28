import Image from 'next/image'
import { quotaFor } from '@/lib/engine'
import { clientStrings, t } from '@/lib/i18n'
import { deviceId, pageLang } from '@/lib/request'
import { aiAnswers, MAX_QUESTION, MAX_SUGGESTION, videoMaxMb, videoMaxSeconds, whatsappNumber } from '@/lib/site'
import { POPULAR, SUGGEST_TOPICS } from '@/lib/topics'
import { ChannelBar, Tools } from './components/Chrome'
import HomeClient from './components/HomeClient'

export default async function Home(props: PageProps<'/'>) {
  const lang = await pageLang(props.searchParams)
  const quota = await quotaFor(await deviceId(false))
  return (
    <div className="portal-wrap">
      <main className="portal" id="main">
        <header className="hero">
          <div className="hero-figure">
            <picture>
              <source srcSet="/img/candidate.webp" type="image/webp" />
              <img src="/img/candidate.png" alt="" aria-hidden="true" width={439} height={620} decoding="async" />
            </picture>
          </div>
          <div className="hero-brand">
            <Image src="/brand/asknami-logo.png" alt={t(lang, 'hero.alt')} width={800} height={285} priority />
          </div>
          <div className="hero-tools"><Tools lang={lang} /></div>
        </header>

        <HomeClient
          lang={lang}
          S={clientStrings(lang)}
          topics={POPULAR.map((p) => ({ key: p.key, label: p.label[lang], ask: p.ask[lang], tone: p.tone, icon: p.icon }))}
          suggestTopics={SUGGEST_TOPICS.map((s) => ({ key: s.key, label: s.label[lang] }))}
          quota={quota}
          max={MAX_QUESTION}
          maxSuggestion={MAX_SUGGESTION}
          whatsapp={Boolean(whatsappNumber())}
          aiAnswers={aiAnswers()}
          videoMaxMb={videoMaxMb()}
          videoMaxSeconds={videoMaxSeconds()}
        />

        <ChannelBar lang={lang} />
      </main>
    </div>
  )
}
