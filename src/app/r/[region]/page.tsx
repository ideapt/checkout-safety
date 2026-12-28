import type { Metadata } from 'next'
import Link from 'next/link'
import { ErrorPanel, PreviewBanner, SectionHead, StatusNotice } from '@/components/ui'
import { Icon } from '@/components/Icons'
import { loadRegionView } from '@/lib/views'
import { genrankCategoryRegionUrl } from '@/lib/format'
import { ogImageEntry } from '@/lib/og'
import { genrankHomeLink, genrankRegionIndexLink } from '@/lib/genrank-links'

export const revalidate = 3600

type Props = { params: Promise<{ region: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { region } = await params
  const view = await loadRegionView(region)
  const title = `${view.name} 지역 AI 추천 안전 점검`
  const description = `${view.name} 지역에서 측정된 GenRank.com 질문을 장소 유형별로 모아, AI 추천 답변에서 빠진 안전·위생·대피 항목을 확인하는 점검표. 데이터 출처: GenRank.com`
  const url = `/r/${region}`
  const og = ogImageEntry({
    kind: 'region',
    kicker: `지역별 질문 · ${view.level === 'sido' ? '시·도' : view.level === 'sigungu' ? '시·군·구' : '지역'}`,
    title: `${view.name}에서 측정된 AI 추천 질문`,
    stat: `${view.leaves.length}`,
    statLabel: `연결된 장소 유형 · 지역 질문 ${view.totalLeafCount}개 업종 중`,
    sub: '유형을 누르면 그 지역의 질문과 AI 답변에서 빠진 안전 항목 점검표가 열립니다',
    badge: '지역 한정 질문 · 전국 순위에 더해지지 않음',
  })
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title: `${title} · 퇴실 전 체크`, description, url, images: [og] },
    twitter: { card: 'summary_large_image', title: `${title} · 퇴실 전 체크`, description, images: [og.url] },
  }
}

export default async function RegionPage({ params }: Props) {
  const { region } = await params
  const view = await loadRegionView(region)

  return (
    <div className="wrap">
      <header className="page-head">
        <nav className="breadcrumb" aria-label="위치">
          <Link href="/">홈</Link>
          <span aria-hidden="true">/</span>
          <span>지역</span>
          <span aria-hidden="true">/</span>
          <span>{view.name}</span>
        </nav>
        <p className="eyebrow eyebrow-accent">지역별 질문 · {view.level === 'sido' ? '시·도' : view.level === 'sigungu' ? '시·군·구' : view.level ?? '지역'}</p>
        <h1 className="page-title" style={{ marginTop: 8 }}>
          {view.name}
        </h1>
        <p className="page-lede">
          이 지역에 한정해 GenRank.com이 측정한 질문이 있는 장소 유형입니다. 유형을 누르면 그 지역의 질문과 AI 답변에서 빠진
          안전 항목을 대조한 점검표가 열립니다.
        </p>
        <p className="source-line">
          <span className="source-name">
            출처: <strong>GenRank.com</strong> (지역 목록 · /regions)
          </span>
          <span className="dot-sep" aria-hidden="true">·</span>
          <span>지역 질문이 있는 유형만 표시</span>
          <span className="dot-sep" aria-hidden="true">·</span>
          <a className="source-link" href={genrankHomeLink()} target="_blank" rel="noopener noreferrer">
            GenRank.com에서 보기 <Icon name="arrow-up-right" size={13} />
          </a>
          <span className="dot-sep" aria-hidden="true">·</span>
          <a className="source-link" href={genrankRegionIndexLink()} target="_blank" rel="noopener noreferrer">
            GenRank.com 지역 지수 <Icon name="arrow-up-right" size={13} />
          </a>
        </p>
      </header>

      {view.preview ? <PreviewBanner /> : null}
      {view.error && !view.preview ? <ErrorPanel error={view.error} /> : null}
      {view.notice && view.preview ? (
        <StatusNotice notice={{ tone: 'warn', title: view.error?.title ?? '지역을 찾을 수 없습니다', body: view.error?.body ?? '', hint: view.error?.hint }} />
      ) : null}

      {!view.error || view.preview ? (
        <>
          <SectionHead
            index="유형"
            kicker="이 지역에서 측정된 질문"
            title="장소 유형 고르기"
            note="GenRank.com /regions 응답의 (leaf, region) 쌍 중, 퇴실 전 체크가 안전 항목을 대조하는 장소 유형과 연결된 것만 보여 줍니다. 지역 결과는 전국 순위에 더해지지 않습니다."
          />
          {view.mode === 'live' && view.totalLeafCount > view.leaves.length ? (
            <p className="section-note" style={{ marginTop: -8 }}>
              GenRank.com이 이 지역에서 측정한 업종 {view.totalLeafCount}개 중, 이 도구의 장소 유형(숙소·식당·카페·캠핑·헬스·스파·병원·반려동물)과 연결된 {view.leaves.length}개만 보여 줍니다.
            </p>
          ) : null}
          {view.leaves.length === 0 ? (
            <p className="page-lede" style={{ marginTop: 0 }}>
              {view.mode === 'live' && view.totalLeafCount > 0
                ? '이 지역에는 이 도구가 다루는 장소 유형(숙소·식당·카페·캠핑·헬스·스파·병원·반려동물)의 지역 질문이 아직 없습니다.'
                : '이 지역에는 아직 측정된 질문이 없습니다.'}
            </p>
          ) : (
            <ul className="leaf-list">
              {view.leaves.map((l) => (
                <li className="leaf-row" key={l.key}>
                  <div>
                    <Link href={`/c/${l.key}/r/${view.slug}`}>{l.name}</Link>
                    <div className="leaf-meta" style={{ whiteSpace: 'normal', marginTop: 4 }}>
                      측정 {l.weeksMeasured}주 · {l.published ? '정식 공개' : '측정 중'} ·{' '}
                      <a href={genrankCategoryRegionUrl(l.key, view.slug)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)' }}>
                        GenRank.com에서 보기 <Icon name="arrow-up-right" size={11} />
                      </a>
                    </div>
                  </div>
                  <span className="leaf-meta">{view.name}</span>
                </li>
              ))}
            </ul>
          )}
          {view.preview ? (
            <p className="method-note">예시 구조 프리뷰에서는 모든 장소 유형을 예시로 보여 줍니다. 실제 지역 목록은 API 키를 연결하면 /regions 응답으로 채워집니다.</p>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
