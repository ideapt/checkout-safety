/**
 * seo.ts — 구조화 데이터(JSON-LD)와 절대 주소 도우미. 서버 컴포넌트에서만 쓴다.
 */

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3100').replace(/\/$/, '')
}

export type Crumb = { name: string; path: string }

/** BreadcrumbList JSON-LD */
export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: `${siteUrl()}${c.path}`,
    })),
  }
}

/** JSON-LD 를 <script> 로 넣을 때 HTML 에서 깨지는 문자를 막는다 */
export function jsonLdString(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}
