# Ask Nami — asknami.ng

A citizen engagement platform for **Muhammad Mamman Nami**, PDP candidate for Governor of Niger State (election 6 February 2027), modelled on [askatiku.ng](https://askatiku.ng/). Run by **ButanShayiBoys Vanguard**, credited in the footer and named in the terms and privacy notice (`lib/site.ts`).

People ask a question (typed, by voice, or by video) in English or Hausa. Typed and spoken questions get an answer in his voice that shows the published passages it comes from. Video questions, and questions the published material does not cover, go to the team with a reference number. The team answers them from a dashboard within 72 hours, and askers check back with their reference.

## Run locally

Requires Node.js 20.9+.

```sh
npm ci
cp .env.example .env.local   # then fill in the values
npm run dev
```

Production: `npm run build && npm start`.

## How answers work

**Default: the team answers.** Every question is stored, gets a reference (for example `NM-7K3Q9P`), and appears in `/admin` under *Waiting for an answer* and *All questions*. The team writes the answer there, optionally publishes it, and the asker sees it by tracking their reference (and can leave an email or WhatsApp number to be told). The only instant answers are for questions that nearly exactly match an approved answer or one of the campaign's own published statements (for example the Popular Topics questions), and those are stored and listed too.

**Optional: Claude answers as well.** With `ASKNAMI_AI_ANSWERS=on` and `ANTHROPIC_API_KEY` both set, questions without an approved answer go to Claude (`claude-opus-5-5`) with the source passages in `lib/corpus.ts`. The prompt allows only facts in those passages and requires citations; an answer citing nothing valid is rejected and sent to the team. Computer-prepared answers are labelled as such, and the site's wording, terms and privacy notice switch to say so. Questions Claude can't answer from the sources still go to the team.

### Video questions

"Ask by Video" lets people choose a clip from their phone or record one (phones offer the camera from the file picker). The optional text box becomes a note.

- **Limits:** up to `VIDEO_MAX_SECONDS` (default 60, shown on the button as "max 1 min") and `VIDEO_MAX_MB` (default 50). Length and size are checked in the browser before upload, again before an upload link is issued, by the storage bucket itself, and on the stored file before the question is recorded. Supabase's Free plan caps any file at 50 MB; to allow 75 MB, upgrade to Pro, raise the global file size limit in Storage settings, raise the `asknami-videos` bucket limit, and set `VIDEO_MAX_MB=75`.
- **Formats:** MP4, MOV, WebM and 3GP, identified from the file's own header bytes, so a renamed file is refused.
- **Upload (Supabase):** the browser asks `/api/video/start` for a one-time signed upload link (the daily allowance and size are checked first), uploads the file straight to the private bucket with a progress bar, then calls `/api/video/complete`. That step checks the stored file's real size and format, renames it if the format differs from what the phone reported, and records the question; anything invalid is deleted. A signed ticket ties the two calls to the same device and file. The file never passes through the website's server, so Vercel's 4.5 MB request limit does not apply. Uploads started but never completed are deleted after three hours.
- **Upload (local storage):** the video is posted as the raw body to `/api/video` and streamed to disk. Either way it counts as the person's question for the day.
- **Privacy:** files are stored privately in `<data>/videos`. Only the signed-in team can play them, at `/admin/video/<reference>`. They are never published, and are deleted when the question is answered or closed.
- **Answering:** the team writes the question down (required if there is no note), and only that text can be published.
- **Two settings must stay as they are:** `proxy.ts` must keep skipping `/api`, because Next.js buffers proxied bodies and cuts them at 10 MB. And any reverse proxy in front of the app must accept large bodies (nginx: `client_max_body_size 60m;`).

### The source material

`lib/corpus.ts` holds 26 passages copied word for word from **muhammadnami.com** (retrieved 28 November 2026): the four vision commitments (finance, security, agriculture, youth), the Nami 2027 page, biography, FIRS record, projects, the Nigersouth Foundation, and press statements. Where the campaign publishes Hausa versions, those are included.

**When the manifesto is published** (the official site says it is being finalised), add its sections as new passages. That is the single biggest improvement to answer coverage. Never change an existing passage `id`, because stored answers cite it.

`lib/seed.ts` holds ten answers available from day one: the vision statements and the manifesto status, in English and Hausa. They are the campaign's exact published wording.

## Team dashboard — `/admin`

Set `ADMIN_PASSWORD` (12+ characters). From the dashboard the team can:

- answer questions waiting for the team (watching video questions in the page), and optionally publish them to the answered-questions page;
- tell askers who left contact details (prefilled email or WhatsApp links), then delete those details;
- publish, unpublish or edit any answer (editing a computer-prepared answer marks it "Checked and approved");
- read ideas sent from the home page and handle reported answers.

## Pages

| Path | What it is |
|---|---|
| `/` | Hero, question box, answer card, ideas box, topics, search, track |
| `/faq` | Search and browse published answers, filtered by topic |
| `/a/[id]` | Shareable page for one published answer |
| `/track` | Check a question by its reference |
| `/terms`, `/privacy` | Terms of use and privacy notice |
| `/wa` | WhatsApp notice (only when `WHATSAPP_NUMBER` is set) |
| `/admin` | Team dashboard |
| `/admin/video/<ref>` | A video question, for the signed-in team only |

Language: add `?lang=ha` or `?lang=en` to any URL; the choice is remembered in a cookie.

## Data and deployment

Questions, answers, ideas, contacts and counters are stored in one private JSON file (`asknami.json`, permissions 0600) in `.data/`, or in the folder named by `ASKNAMI_DATA_DIR`. Writes are atomic and serialised.

**Host on a single Node.js server with a persistent disk** (a VPS, Render, Railway or Fly with a volume). Point `ASKNAMI_DATA_DIR` outside the release folder and back it up; it contains contact details. This store does **not** suit serverless hosts like Vercel, whose disks are wiped. That would need a database (for example Supabase, as nami2027 uses).

The domain still needs DNS pointed at the host.

## Brand images

`npm run brand` rebuilds the logo, social card, icons and candidate cut-out from `docs/brand-source/` (macOS with Google Chrome required). The cut-out was made from the official portrait on muhammadnami.com/media with `scripts/cutout.swift`, which uses macOS's subject lifting. Photo credit requested by the campaign: *Nami 2027 Campaign*.

## Before launch — please confirm

- **Authorisation and voice.** Answers speak in Muhammad Nami's first person, as askatiku.ng does for Atiku. This should run with the campaign's approval. Once it is official, `site.tagline` in `lib/site.ts` can say "Official Citizen Engagement Platform".
- **Contact email** (`CONTACT_EMAIL`) for the privacy notice. The operator is set to ButanShayiBoys Vanguard, linked to nami2027.com. Have the legal pages reviewed.
- **Hausa.** Interface text follows askatiku.ng's Hausa, adapted; policy text uses the campaign's own Hausa pages, which the campaign marks as drafts awaiting review. Ask a native speaker to check both.
- **WhatsApp.** Set `WHATSAPP_NUMBER` only for a number staffed to answer questions. The support number on muhammadnami.com is for volunteers, so it is not used here.
- **Daily allowance.** `QUESTIONS_PER_DAY=1` matches askatiku.ng.

## Not included (askatiku.ng has these)

- Cloudflare Turnstile bot check: there is a per-device and per-network daily limit instead.
- Server-side voice transcription and spoken answers in the candidate's voice: voice input uses the browser's speech recognition, and "Listen" uses the device's voice.
- Instagram share images, the "Talk to Atiku" call list, the demographic survey, and SMS verification.
- Automatic email or WhatsApp delivery of team answers: the dashboard gives prefilled links to send them by hand.

## Checks

```sh
npx tsc --noEmit
npx eslint
npm run build
```
