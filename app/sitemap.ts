import type { MetadataRoute } from 'next'
import { site } from '@/lib/site'
import { read } from '@/lib/store'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const answers = await read((db) => db.answers.filter((a) => a.published).map((a) => ({ id: a.id, at: a.created_at })))
  return [
    { url: site.url, changeFrequency: 'daily', priority: 1, alternates: { languages: { en: `${site.url}/?lang=en`, ha: `${site.url}/?lang=ha` } } },
    { url: `${site.url}/faq`, changeFrequency: 'daily', priority: 0.8 },
    { url: `${site.url}/terms`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${site.url}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
    ...answers.map((a) => ({ url: `${site.url}/a/${a.id}`, lastModified: a.at, changeFrequency: 'monthly' as const, priority: 0.6 })),
  ]
}
