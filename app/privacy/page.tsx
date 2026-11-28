import type { Metadata } from 'next'
import Link from 'next/link'
import { t } from '@/lib/i18n'
import { pageLang } from '@/lib/request'
import { aiAnswers, site } from '@/lib/site'
import { PageShell } from '../components/Chrome'

export const metadata: Metadata = { title: 'Privacy notice', alternates: { canonical: '/privacy' } }

export default async function Privacy(props: PageProps<'/privacy'>) {
  const lang = await pageLang(props.searchParams)
  const contact = site.contactEmail
  return (
    <PageShell lang={lang}>
      <article className="legal">
        <div className="page-intro">
          <h1>Privacy notice</h1>
          <p className="legal-meta">Last updated {site.legalUpdated} · Prepared with the Nigeria Data Protection Act 2023 in mind</p>
        </div>

        <h2>Who is responsible</h2>
        <p>Ask Nami is run by <a href={site.operatorUrl}>{site.operator}</a>, {site.operatorAbout}. It decides how the information described here is used.</p>

        <h2>What we collect, and why</h2>
        <dl>
          <dt>Your question</dt>
          <dd>The text you send, its language and the time. Used to answer you, to show you the answer again if you track it, and to count which topics people ask about. Please leave out names, phone numbers and other personal details.</dd>
          <dt>Video questions</dt>
          <dd>If you ask by video, the video file, its length and any note you add. It is stored privately, watched only by the team to answer you, never published, and deleted once your question is answered or closed. A video shows your face and voice, so send one only if you are comfortable with the team seeing it.</dd>
          <dt>Ideas and suggestions</dt>
          <dd>The text and the topic you choose. Read by the campaign team to inform its plans.</dd>
          <dt>A random device number</dt>
          <dd>A cookie (<code>an_dev</code>) holding a random number, so the platform can apply the daily question allowance. It does not identify you. It lasts one year.</dd>
          <dt>Your network address</dt>
          <dd>Used only to stop one network sending very large numbers of questions. It is stored as a scrambled one-way code, never as the address itself, and the count is deleted after two days. Our hosting provider may keep ordinary server logs for a short time.</dd>
          <dt>Email or WhatsApp number (optional)</dt>
          <dd>Only if you choose to give one after a question is passed to the team. Used only to tell you your answer is ready.</dd>
          <dt>Feedback and reports</dt>
          <dd>Whether an answer helped, and what you report about an answer, so the team can correct it.</dd>
          <dt>Language and display choices</dt>
          <dd>A cookie (<code>an_lang</code>, one year) remembers your language. Your light or dark choice stays on your own device.</dd>
        </dl>

        <h2>Voice and listening</h2>
        <p>“Ask by Voice” uses your browser’s own speech recognition to turn speech into text in the question box; you check the words before sending. Ask Nami never receives a recording. Some browsers send the audio to their maker’s speech service to do this. “Listen” uses your device’s built-in voice; nothing is sent to us.</p>

        <h2>Who else handles it</h2>
        <ul>
          {aiAnswers() && <li>Your question’s text is sent to Anthropic, the company that provides the AI model used to prepare answers from published sources. It is used to produce the answer, not to identify you.</li>}
          <li>Supabase stores questions, answers, optional contact details, suggestions, feedback and reports in a private database, and video questions in private file storage. Our hosting provider runs the website on our behalf.</li>
          <li>We do not sell information, and we use no advertising or tracking cookies.</li>
        </ul>

        <h2>How long it is kept</h2>
        <p>Questions, ideas and contact details are kept while the platform runs for the 2027 election and then deleted or made anonymous. Videos are deleted when the question is answered or closed. Contact details are deleted once you have been told your answer is ready. Daily counters are deleted after two days.</p>

        <h2>Your rights</h2>
        <p>You can ask to see, correct or delete information about you, or object to its use{contact ? <> by writing to <a href={`mailto:${contact}`}>{contact}</a></> : <> through the contact details on <a href={site.officialSite}>{site.officialSite.replace('https://', '')}</a></>}. Give your question reference if you have one. If you are not satisfied, you can complain to the Nigeria Data Protection Commission.</p>
      </article>
      <p className="page-back"><Link href="/">{t(lang, 'page.back')}</Link> · <Link href="/terms">{t(lang, 'legal.terms')}</Link></p>
    </PageShell>
  )
}
