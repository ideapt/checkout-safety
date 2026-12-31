import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PlacePicker } from '@/components/PlacePicker'
import { QuickCheck } from '@/components/QuickCheck'
import { DepartureAlarm } from '@/components/DepartureAlarm'
import { WeeklyBadge } from '@/components/WeeklyBadge'
import { SourceLine } from '@/components/ui'
import { VerifyLinks } from '@/components/VerifyLinks'
import { Icon } from '@/components/Icons'
import reportJson from '@/data/safety-report.json'
import { PLACE_TYPES, placeTypeById } from '@/lib/place-types'
import { quickItems } from '@/lib/quick-check'
import type { SafetyReportSnapshot } from '@/lib/safety-report'
import { breadcrumbJsonLd, jsonLdString } from '@/lib/seo'
import { weekLabel } from '@/lib/format'
import { ogImageEntry } from '@/lib/og'
import { genrankCategoryLink, genrankQuestionLink } from '@/lib/genrank-links'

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
  const row = snapshot.byPlaceType.find((p) => p.id === type)
  const title = `${place.label} 안전 점검표`
  const description = `${place.label}에 가기 전에 확인할 안전 항목 ${place.topicIds.length}개. AI 답변에서 언급이 적은 순서로 보여 주고, 모르는 항목은 업체에 물어볼 글로 만들어 줍니다. 데이터 출처: GenRank.com`
  const first = row ? [...row.byTopic].filter((t) => t.assessed > 0).sort((a, b) => (a.mentionRate ?? 0) - (b.mentionRate ?? 0))[0] : null
  const url = `/quick/${type}`
  const og = ogImageEntry({
    kind: 'quick',
    kicker: `${place.label} 안전 점검표`,
    title: first ? `언급이 가장 적은 항목: ${first.label}` : `${place.label} 안전 점검표`,
    stat: first ? `${((first.mentionRate ?? 0) * 100).toFixed(1)}%` : '',
    statLabel: first ? `‘${first.labelShort}’ 언급률 · ${first.mentioned}/${first.assessed}` : '',
    sub: `안전 항목 ${place.topicIds.length}개 · 질문 ${row?.questionCount ?? place.topicIds.length}개 · 출발 전날 알림(.ics) 포함`,
    badge: `매주 측정 · ${weekLabel(snapshot.weekStart)} 실측`,
  })
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title: `${title} · 퇴실 전 체크`, description, url, images: [og] },
    twitter: { card: 'summary_large_image', title: `${title} · 퇴실 전 체크`, description, images: [og.url] },
  }
}

export default async function QuickPage({ params }: Props) {
  const { type } = await params
  const place = placeTypeById(type)
  const row = snapshot.byPlaceType.find((p) => p.id === type)
  if (!place || !row) notFound()
  const items = quickItems(snapshot, type)
  const shortLabel = place.label.split('·')[0]
  const categoryUrl = genrankCategoryLink(place.categoryKey)
  const crumbs = breadcrumbJsonLd([
    { name: '홈', path: '/' },
    { name: `${place.label} 안전 점검표`, path: `/quick/${type}` },
  ])

  return (
    <div className="wrap quick-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(crumbs) }} />
      <h1 className="page-title quick-title">{shortLabel} 안전 점검</h1>
      <p className="quick-source">
        출처:{' '}
        <a href={categoryUrl} target="_blank" rel="noopener noreferrer" className="genrank-inline">
          <strong>GenRank.com</strong> {row.label} 원문 <Icon name="arrow-up-right" size={12} />
        </a>
        <span className="dot-sep" aria-hidden="true">·</span>
        <span>
          질문 {row.questionCount}개 · AI 답변 {row.answersOk}건 분석
        </span>
      </p>
      <PlacePicker current={type} variant="pills" />
      <QuickCheck
        key={type}
        placeId={type}
        placeLabel={place.label}
        items={items}
        sourceUrl={categoryUrl}
        sourceName={row.label}
        weekStart={snapshot.weekStart}
      />
      {type === 'camping' ? (
        <p className="card-next">
          갈 곳을 정하셨다면 <Link href="/camp">캠핑장별 등록된 소화기 개수 보기</Link>
        </p>
      ) : null}
      <p className="card-next">
        가족과 함께 가세요? <Link href={`/card?t=${type}&w=kid`}>아이와 갈 때 물어볼 3가지</Link>
        <Link href={`/card?t=${type}&w=parent`}>부모님과 갈 때 물어볼 3가지</Link>
      </p>
      <DepartureAlarm label={place.label} pagePath={`/quick/${type}`} seed={`quick-${type}`} />

      <section>
        <details className="quick-fold quick-fold-page">
          <summary>공공 정보로 직접 확인하기</summary>
          <div className="quick-fold-body">
            <VerifyLinks placeTypeId={type} />
          </div>
        </details>
      </section>
      <section aria-labelledby="quick-more">
        <h2 className="section-title" id="quick-more">
          AI는 실제로 뭐라고 했나요?
        </h2>
        <p className="page-lede">
          항목 순서는 {place.label} 질문 {row.questionCount}개에 AI {snapshot.models.length}곳이 남긴 답변 {row.answersOk}건에서
          나왔습니다 · 언급이 가장 적은 항목이 맨 위 · 단어가 나왔는지만 본 것이며, 시설의 안전이나 위험을 뜻하지는 않습니다.
        </p>
        <ul className="quick-questions">
          {row.questions.slice(0, 3).map((q) => (
            <li key={q.slug} className="quick-question-row">
              <Link href={`/check/${q.slug}`}>“{q.text}” 답변 보기</Link>
              <a
                className="genrank-inline"
                href={genrankQuestionLink(q.slug)}
                target="_blank"
                rel="noopener noreferrer"
                title={`GenRank.com 원문 질문: “${q.text}”`}
              >
                GenRank.com 원문 <Icon name="arrow-up-right" size={11} />
              </a>
            </li>
          ))}
          <li>
            <Link href={`/c/${place.categoryKey}`}>{place.label} 질문 모두 보기</Link>
          </li>
          <li>
            <Link href="/report">AI 안전 사각지대 리포트</Link>
          </li>
        </ul>
        <SourceLine weekStart={snapshot.weekStart} href={categoryUrl} mode="live" hrefLabel="GenRank.com에서 이 카테고리 보기" />
        <WeeklyBadge weekStart={snapshot.weekStart} />
      </section>
      <p className="method-note">
        이 점검표는 확인을 돕는 도구이며 시설의 안전을 보증하지 않습니다 · 업체의 답은 현장에서 한 번 더 확인하세요 · 불이
        나거나 사람이 다치면 119에 먼저 전화하세요.
      </p>
    </div>
  )
}
