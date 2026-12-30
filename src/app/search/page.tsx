import type { Metadata } from 'next'
import Link from 'next/link'
import { ErrorPanel, PreviewBanner, SectionHead } from '@/components/ui'
import { EmptyState } from '@/components/EmptyState'
import { Icon } from '@/components/Icons'
import { searchEmpty, searchEmptyCopy } from '@/lib/empty-state'
import { loadSearchView } from '@/lib/views'
import { genrankCategoryUrl, genrankEntityUrl } from '@/lib/format'
import { ogImageEntry } from '@/lib/og'
import { genrankHomeLink } from '@/lib/genrank-links'

export const revalidate = 600

type Props = { searchParams: Promise<{ q?: string }> }

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams
  const query = (q ?? '').trim()
  const title = query ? `“${query}” 검색` : '장소 유형·장소 찾기'
  const og = ogImageEntry({
    kind: 'search',
    kicker: '질문·장소 찾기',
    title: query ? `“${query}” GenRank.com 검색` : '장소 유형이나 장소 이름으로 찾기',
    stat: '',
    statLabel: '',
    sub: 'GenRank.com 카테고리(장소 유형)와 장소를 이름으로 찾아 AI 답변에서 빠진 안전 항목 점검표로 이동합니다',
    badge: '아이템 8개 유형 · 질문 78개 · AI 6곳',
  })
  return {
    title,
    description: 'GenRank.com 카테고리와 장소를 이름으로 찾아 AI 답변에서 빠진 안전·위생·대피 항목 점검표로 이동합니다.',
    alternates: { canonical: '/search' },
    robots: { index: true, follow: true },
    openGraph: { title: `${title} · 퇴실 전 체크`, description: 'GenRank.com 카테고리와 장소를 이름으로 찾아 AI 답변에서 빠진 안전 항목 점검표로 이동합니다.', url: '/search', images: [og] },
    twitter: { card: 'summary_large_image', title: `${title} · 퇴실 전 체크`, images: [og.url] },
  }
}

export default async function SearchPage({ searchParams }: Props) {
  const { q } = await searchParams
  const query = (q ?? '').trim()
  const view = await loadSearchView(query)
  const empty = searchEmpty({
    query,
    categories: view.categories.length,
    entities: view.entities.length,
    failed: Boolean(view.error),
  })

  return (
    <div className="wrap">
      <header className="page-head">
        <nav className="breadcrumb" aria-label="위치">
          <Link href="/">홈</Link>
          <span aria-hidden="true">/</span>
          <span>찾기</span>
        </nav>
        <p className="eyebrow eyebrow-accent">찾기</p>
        <h1 className="page-title" style={{ marginTop: 8 }}>
          장소 유형이나 장소 이름으로 찾기
        </h1>
        <p className="page-lede">
          GenRank.com 카테고리(호텔·식당·캠핑 등)나 장소 이름을 넣으면 그 지수로 이동합니다.
        </p>
        <form className="search-form" action="/search" method="get" role="search">
          <input type="search" name="q" defaultValue={query} placeholder="예: 호텔, 식당, 캠핑장, 장소 이름" aria-label="검색어" minLength={2} />
          <button type="submit" className="btn btn-primary">
            <Icon name="search" size={17} /> 찾기
          </button>
        </form>
        <p className="source-line">
          <span className="source-name">
            출처: <strong>GenRank.com</strong> (카테고리·장소 검색 API v2)
          </span>
          <span className="dot-sep" aria-hidden="true">·</span>
          <a className="source-link" href={genrankHomeLink()} target="_blank" rel="noopener noreferrer">
            GenRank.com에서 보기 <Icon name="arrow-up-right" size={13} />
          </a>
        </p>
      </header>

      {view.preview ? <PreviewBanner compact /> : null}
      {view.error && !view.preview ? <ErrorPanel error={view.error} /> : null}

      {empty === 'too-short' || empty === 'all' ? <EmptyState copy={searchEmptyCopy(empty, query)} /> : null}

      {query.length >= 2 && !view.error && empty !== 'all' ? (
        <>
          <section style={{ marginTop: 34 }}>
            <SectionHead index="유형" kicker="장소 유형(카테고리)" title={view.categories.length > 0 ? `“${query}” 결과 ${view.categories.length}개` : `“${query}” 결과 0개`} />
            {view.categories.length > 0 ? (
              <ul className="result-list">
                {view.categories.map((c) => (
                  <li className="result-row" key={c.key}>
                    <Link href={`/c/${c.key}`}>{c.name}</Link>
                    <span className="result-meta">
                      질문 {c.questions}개 · 장소 {c.brands.toLocaleString('ko-KR')}곳 · {c.key}
                      {view.mode === 'live' ? (
                        <>
                          {' · '}
                          <a href={genrankCategoryUrl(c.key)} target="_blank" rel="noopener noreferrer">
                            GenRank.com <Icon name="arrow-up-right" size={11} />
                          </a>
                        </>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact copy={searchEmptyCopy('categories', query)} />
            )}
          </section>

          <section style={{ marginTop: 34 }}>
            <SectionHead index="장소" kicker="장소(엔티티)" title={view.entities.length > 0 ? `“${query}” 장소 ${view.entities.length}곳` : `“${query}” 장소 0곳`} />
            {view.entities.length > 0 ? (
              <ul className="result-list">
                {view.entities.map((e) => (
                  <li className="result-row" key={e.slug}>
                    <Link href={`/p/${e.slug}`}>{e.name}</Link>
                    <span className="result-meta">
                      {e.categories.join(' · ') || '분류 없음'}
                      {view.mode === 'live' ? (
                        <>
                          {' · '}
                          <a href={genrankEntityUrl(e.slug)} target="_blank" rel="noopener noreferrer">
                            GenRank.com <Icon name="arrow-up-right" size={11} />
                          </a>
                        </>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState compact copy={searchEmptyCopy('entities', query)} />
            )}
          </section>
        </>
      ) : null}

      {!query ? (
        <section className="section-block" style={{ paddingTop: 34 }}>
          <p className="section-note" style={{ marginTop: 0 }}>자주 찾는 유형으로 바로 가기</p>
          <ul className="result-list">
            <li className="result-row"><Link href="/c/places-accommodations">호텔 및 숙박</Link><span className="result-meta">숙소 · <a href={genrankCategoryUrl('places-accommodations')} target="_blank" rel="noopener noreferrer" className="genrank-inline">GenRank.com 원문 <Icon name="arrow-up-right" size={11} /></a></span></li>
            <li className="result-row"><Link href="/c/places-dining">식당</Link><span className="result-meta">식당 · <a href={genrankCategoryUrl('places-dining')} target="_blank" rel="noopener noreferrer" className="genrank-inline">GenRank.com 원문 <Icon name="arrow-up-right" size={11} /></a></span></li>
            <li className="result-row"><Link href="/c/places-campsites">캠핑장 및 글램핑</Link><span className="result-meta">캠핑 · <a href={genrankCategoryUrl('places-campsites')} target="_blank" rel="noopener noreferrer" className="genrank-inline">GenRank.com 원문 <Icon name="arrow-up-right" size={11} /></a></span></li>
            <li className="result-row"><Link href="/c/places-cafes">카페 및 베이커리</Link><span className="result-meta">카페 · <a href={genrankCategoryUrl('places-cafes')} target="_blank" rel="noopener noreferrer" className="genrank-inline">GenRank.com 원문 <Icon name="arrow-up-right" size={11} /></a></span></li>
          </ul>
        </section>
      ) : null}
    </div>
  )
}
