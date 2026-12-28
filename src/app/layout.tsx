import type { Metadata, Viewport } from 'next'
import './globals.css'
import { SiteHeader, SiteFooter } from '@/components/ui'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3100'

const defaultTitle = '퇴실 전 체크 — AI가 추천한 곳의 빠진 안전을 확인합니다'
const defaultDescription =
  '예약 버튼을 누르기 직전, AI가 추천한 숙소·식당·시설의 답변에서 빠진 안전·위생·대피 항목을 공공 기준과 대조해 현장 점검표로 저장·공유합니다. 데이터 출처: GenRank.com'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: '%s · 퇴실 전 체크',
  },
  description: defaultDescription,
  applicationName: '퇴실 전 체크',
  keywords: ['AI 추천', '안전 점검표', '숙소 안전', '비상구', '완강기', '위생', 'GenRank.com', '퇴실 전 체크'],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: '퇴실 전 체크',
    url: '/',
    title: defaultTitle,
    description: defaultDescription,
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: '퇴실 전 체크 — 예약 버튼 10분 전, AI가 말하지 않은 안전을 확인합니다',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: defaultTitle,
    description: defaultDescription,
    images: ['/og-image.png'],
  },
  robots: { index: true, follow: true },
  icons: { icon: [{ url: '/icon.svg', type: 'image/svg+xml' }] },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#F6F3EC',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  )
}
