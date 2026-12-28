import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PlacePicker } from '@/components/PlacePicker'
import { QuickCheck } from '@/components/QuickCheck'
import { SourceLine } from '@/components/ui'
import { VerifyLinks } from '@/components/VerifyLinks'
import reportJson from '@/data/safety-report.json'
import { PLACE_TYPES, placeTypeById } from '@/lib/place-types'
import { quickItems } from '@/lib/quick-check'
import type { SafetyReportSnapshot } from '@/lib/safety-report'
import { breadcrumbJsonLd, jsonLdString } from '@/lib/seo'

const snapshot = reportJson as unknown as SafetyReportSnapshot

export const dynamicParams = false

export function generateStaticParams() {
  return PLACE_TYPES.map((p) => ({ type: p.id }))
}

type Props = { params: Promise<{ type: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { type } = await params
  const place = placeTypeById(type)
  if (!place) return {}
  const title = `${place.label} 안전 점검표`
  const description = `${place.label}에 가기 전에 확인할 안전 항목 ${place.topicIds.length}개. AI 답변이 적게 말한 순서로 보여 주고, 모르는 항목은 업체에 물어볼 글로 만들어 줍니다. 데이터 출처: GenRank.com`
  return {
    title,
    description,
    alternates: { canonical: `/quick/${type}` },
    openGraph: { title: `${title} · 퇴실 전 체크`, description, url: `/quick/${type}`, images: ['/og-image.png'] },
  }
}

export default async function QuickPage({ params }: Props) {
  const { type } = await params
  const place = placeTypeById(type)
  const row = snapshot.byPlaceType.find((p) => p.id === type)
  if (!place || !row) notFound()
  const items = quickItems(snapshot, type)
  const shortLabel = place.label.split('·')[0]
  const crumbs = breadcrumbJsonLd([
    { name: '홈', path: '/' },
    { name: `${place.label} 안전 점검표`, path: `/quick/${type}` },
  ])

  return (
    <div className="wrap quick-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(crumbs) }} />
      <h1 className="page-title quick-title">{shortLabel} 안전 점검</h1>
      <PlacePicker current={type} variant="pills" />
      <QuickCheck key={type} placeId={type} placeLabel={place.label} items={items} />

      <section>
        <details className="quick-fold quick-fold-page">
          <summary>공공 정보로 직접 확인하기</summary>
          <div className="quick-fold-body">
            <VerifyLinks placeTypeId={type} />
          </div>
        </details>
      </section>
      <section aria-labelledby="quick-more">
        <h2 className="section-title" id="quick-more">AI는 실제로 뭐라고 했나요?</h2>
        <p className="page-lede">
          항목 순서는 {place.label} 질문 {row.questionCount}개에 AI {snapshot.models.length}곳이 남긴 답변 {row.answersOk}건에서
          나왔습니다. 가장 적게 말한 항목이 맨 위입니다. 단어가 나왔는지만 본 것이며, 시설이 안전하거나 위험하다는 뜻은 아닙니다.
        </p>
        <ul className="quick-questions">
          {row.questions.slice(0, 3).map((q) => (
            <li key={q.slug}>
              <Link href={`/check/${q.slug}`}>“{q.text}” 답변 보기</Link>
            </li>
          ))}
          <li>
            <Link href={`/c/${place.categoryKey}`}>{place.label} 질문 모두 보기</Link>
          </li>
          <li>
            <Link href="/report">AI 안전 사각지대 리포트</Link>
          </li>
        </ul>
        <SourceLine weekStart={snapshot.weekStart} href={`https://www.genrank.com/ko-kr/c/${place.categoryKey}`} mode="live" />
      </section>
      <p className="method-note">
        이 점검표는 확인을 돕는 도구이며 시설의 안전을 보증하지 않습니다. 업체의 답은 현장에서 한 번 더 확인하세요. 불이 나거나
        사람이 다치면 119에 먼저 전화하세요.
      </p>
    </div>
  )
}
