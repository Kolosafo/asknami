/*
 * Public settings for Ask Nami. Anything a deployment might change lives here
 * or in an environment variable, not in page code.
 */

export const site = {
  name: 'Ask Nami',
  // The address people use; asknami.ng redirects here. Override with SITE_URL for previews.
  url: process.env.SITE_URL || 'https://www.asknami.ng',
  candidate: 'Muhammad Mamman Nami',
  shortName: 'Nami',
  office: 'Governor of Niger State',
  party: 'PDP',
  // Change to 'Official Citizen Engagement Platform' only once the campaign has authorised this platform.
  tagline: 'Citizen Engagement Platform',
  // Who runs the platform: credited in the footer and named in the terms and privacy notice.
  operator: 'ButanShayiBoys Vanguard',
  operatorAbout: 'a supporter community backing Muhammad Mamman Nami’s candidacy',
  operatorUrl: 'https://nami2027.com',
  officialSite: 'https://muhammadnami.com',
  electionDate: '6 February 2027',
  contactEmail: process.env.CONTACT_EMAIL || '',
  legalUpdated: '28 November 2026',
} as const

export const MAX_QUESTION = 500
export const MAX_SUGGESTION = 600

/** Largest video question accepted, in megabytes (VIDEO_MAX_MB, default 50). */
export function videoMaxMb(): number {
  const n = Number(process.env.VIDEO_MAX_MB ?? 50)
  return Number.isFinite(n) && n >= 1 && n <= 500 ? Math.floor(n) : 50
}
/** Longest video question, in seconds, checked in the browser before upload (VIDEO_MAX_SECONDS, default 60). Short clips keep files small. */
export function videoMaxSeconds(): number {
  const n = Number(process.env.VIDEO_MAX_SECONDS ?? 60)
  return Number.isFinite(n) && n >= 10 && n <= 900 ? Math.floor(n) : 60
}

/** Questions a device may ask per day (Nigerian calendar day). askatiku.ng uses 1. */
export function dailyLimit(): number {
  const n = Number(process.env.QUESTIONS_PER_DAY ?? 1)
  return Number.isInteger(n) && n > 0 && n <= 50 ? n : 1
}

/** A second, looser ceiling per network address, so clearing cookies does not reset the allowance. */
export function ipDailyLimit(): number {
  const n = Number(process.env.QUESTIONS_PER_IP_PER_DAY ?? 20)
  return Number.isInteger(n) && n > 0 ? n : 20
}

/** The WhatsApp number that answers questions, in international form without "+". Hidden when unset. */
export function whatsappNumber(): string {
  const raw = (process.env.WHATSAPP_NUMBER || '').replace(/\D/g, '')
  return raw.length >= 10 ? raw : ''
}

export function claudeConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN)
}

/**
 * Automatic AI answers (Claude, writing from Nami's published statements). Off unless
 * ASKNAMI_AI_ANSWERS=on and a Claude key are both set. Off, every question is stored and
 * waits in /admin for the team; only a question matching a published statement is answered at once.
 */
export function aiAnswers(): boolean {
  return process.env.ASKNAMI_AI_ANSWERS === 'on' && claudeConfigured()
}
