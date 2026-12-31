import type { MetadataRoute } from 'next'
import { PLACE_TYPES } from '@/lib/place-types'
import { PREVIEW_QUESTIONS, PREVIEW_REGIONS } from '@/lib/preview'

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3100').replace(/\/$/, '')
// 키가 연결된 배포에서는 예시 슬러그를 사이트맵에 넣지 않는다
const previewEnabled = !process.env.GENRANK_API_KEY

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  const entries: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${siteUrl}/report`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${siteUrl}/search`, lastModified: now, changeFrequency: 'weekly', priority: 0.5 },
  ]
  entries.push({ url: `${siteUrl}/card`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 })
  entries.push({ url: `${siteUrl}/alarm`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 })
  entries.push({ url: `${siteUrl}/night`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 })
  entries.push({ url: `${siteUrl}/camp`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 })
  entries.push({ url: `${siteUrl}/guide`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 })
  for (const pt of PLACE_TYPES) {
    entries.push({ url: `${siteUrl}/quick/${pt.id}`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 })
    entries.push({ url: `${siteUrl}/c/${pt.categoryKey}`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 })
  }
  if (!previewEnabled) return entries
  for (const r of PREVIEW_REGIONS) {
    entries.push({ url: `${siteUrl}/r/${r.slug}`, lastModified: now, changeFrequency: 'weekly', priority: 0.4 })
    for (const pt of PLACE_TYPES) {
      entries.push({ url: `${siteUrl}/c/${pt.categoryKey}/r/${r.slug}`, lastModified: now, changeFrequency: 'weekly', priority: 0.3 })
    }
  }
  for (const q of PREVIEW_QUESTIONS) {
    entries.push({ url: `${siteUrl}/check/${q.slug}`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 })
  }
  entries.push({ url: `${siteUrl}/p/example-stay-a`, lastModified: now, changeFrequency: 'weekly', priority: 0.3 })
  entries.push({ url: `${siteUrl}/p/example-stay-b`, lastModified: now, changeFrequency: 'weekly', priority: 0.3 })
  return entries
}
