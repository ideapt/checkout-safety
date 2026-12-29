import type { MetadataRoute } from 'next'

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3100').replace(/\/$/, '')

export default function robots(): MetadataRoute.Robots {
  // 공유 이미지(/api/og, /api/card)는 SNS 미리보기 봇이 읽을 수 있게 연다
  return {
    rules: [{ userAgent: '*', allow: ['/', '/api/og', '/api/card'], disallow: ['/api/'] }],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  }
}
