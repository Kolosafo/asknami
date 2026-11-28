import type { Metadata } from 'next'
import Link from 'next/link'
import { t } from '@/lib/i18n'
import { pageLang } from '@/lib/request'
import { aiAnswers, dailyLimit, site } from '@/lib/site'
import { PageShell } from '../components/Chrome'

export const metadata: Metadata = { title: 'Terms of use', alternates: { canonical: '/terms' } }

export default async function Terms(props: PageProps<'/terms'>) {
  const lang = await pageLang(props.searchParams)
  const limit = dailyLimit()
  const ai = aiAnswers()
  return (
    <PageShell lang={lang}>
      <article className="legal">
        <div className="page-intro">
          <h1>Terms of use</h1>
          <p className="legal-meta">Last updated {site.legalUpdated}</p>
        </div>

        <h2>What Ask Nami is</h2>
        <p>Ask Nami ({site.url.replace('https://', '')}) is a public information platform about the plans and record of {site.candidate}, {site.party} candidate for {site.office} in the election on {site.electionDate}. It is run by <a href={site.operatorUrl}>{site.operator}</a>, {site.operatorAbout}. The official campaign website is <a href={site.officialSite}>{site.officialSite.replace('https://', '')}</a>.</p>
        <p>You can ask a question in writing, by voice or by video, send an idea, search questions already answered, and check on a question you sent.</p>

        <h2>How answers are made</h2>
        {ai ? (
          <ul>
            <li>Many answers are prepared by computer, using an AI model, from {site.candidate}’s own published plans, statements and record on <a href={site.officialSite}>{site.officialSite.replace('https://', '')}</a>. Each one shows the passages it comes from, so you can check it.</li>
            <li>Answers marked “Checked and approved” were written or approved by his team.</li>
            <li>When the published material does not answer a question, it is passed to his team with a reference you can use to check on it. The team aims to answer within 72 hours but cannot promise to answer every question.</li>
            <li>Answers explain plans and positions. They are not promises of a particular outcome, and they are not legal, financial or professional advice.</li>
            <li>A computer can get things wrong. If an answer looks wrong, use “Report this answer”. The source passages, and the official campaign website, are the authority.</li>
          </ul>
        ) : (
          <ul>
            <li>Every question is stored and read by the team. A question that matches one of {site.candidate}’s published statements on <a href={site.officialSite}>{site.officialSite.replace('https://', '')}</a> is answered at once with that statement, which shows where it comes from.</li>
            <li>Other questions are answered by the team, with a reference you can use to check on yours. The team aims to answer within 72 hours but cannot promise to answer every question.</li>
            <li>Answers marked “Checked and approved” were written or approved by the team.</li>
            <li>Answers explain plans and positions. They are not promises of a particular outcome, and they are not legal, financial or professional advice.</li>
            <li>If an answer looks wrong, use “Report this answer”. The official campaign website is the authority.</li>
          </ul>
        )}

        <h2>Using the platform fairly</h2>
        <ul>
          <li>Each device can ask {limit === 1 ? 'one question' : `${limit} questions`} a day, so everyone gets a turn.</li>
          <li>Requests for money, jobs, contracts or other personal favours are not answered.</li>
          <li>Do not post abuse, threats, hate, other people’s private details, spam, or automated or bulk submissions.</li>
          <li>Do not include your own sensitive personal details (bank details, identity numbers, health information) in a question.</li>
        </ul>

        <h2>Questions and ideas you send</h2>
        <p>Questions and ideas are used to answer you, to count what people care about, and to inform the campaign. Answered questions may be published on the answered-questions page without your name or contact details.</p>

        <h2>Video questions</h2>
        <ul>
          <li>A video question goes to the team, who watch it and answer in writing. It counts as your question for the day.</li>
          <li>Your video is never published. If your question is published, only its words are, written out by the team without your name or face.</li>
          <li>Only send a video of yourself, or of people who have agreed to appear in it. Do not send abusive, violent or indecent material.</li>
          <li>Videos are deleted once your question is answered or closed.</li>
        </ul>

        <h2>Sharing</h2>
        <p>You are welcome to share answers using the share buttons. Please do not change an answer’s wording when you share it{ai ? ', or present a computer-prepared answer as something he said in person' : ''}.</p>

        <h2>Changes</h2>
        <p>The platform may change, pause or stop at any time. These terms may be updated; the date above shows the latest version.</p>

        <h2>Law</h2>
        <p>These terms are governed by the laws of the Federal Republic of Nigeria. How personal information is handled is set out in the <Link href="/privacy">privacy notice</Link>.</p>
      </article>
      <p className="page-back"><Link href="/">{t(lang, 'page.back')}</Link></p>
    </PageShell>
  )
}
