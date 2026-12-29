import Link from 'next/link'
import { Icon, PlaceTypeIcon } from './Icons'
import { RowSource } from './ui'
import { PLACE_TYPES } from '@/lib/place-types'
import { genrankCategoryLink, genrankHomeLink } from '@/lib/genrank-links'

/**
 * 장소 유형 8개. 누르면 빠른 점검표가 바로 열린다.
 * - grid: 홈·설명서의 큰 4×2 카드 (모바일 4×2 표) — v7.2: 칸마다 오른쪽 아래에 그 유형의
 *   GenRank.com 카테고리 원문 링크(「GenRank 원문 ↗」)가 숫자 바로 아래에 붙는다
 * - pills: 점검표 위쪽의 가로 스크롤 전환 칩
 * - silent: AI가 한 번도 말하지 않은 항목 수를 카드에 함께 적는다 (홈)
 * - sourceRow: 카드 바로 아래 컴팩트한 GenRank.com 원문 링크 줄 (장소 유형마다 그 카테고리 원문 페이지로)
 */
export function PlacePicker({
  current,
  variant = 'grid',
  sourceRow = false,
  silent,
}: {
  current?: string
  variant?: 'grid' | 'pills'
  sourceRow?: boolean
  silent?: { id: string; silent: number; total: number }[]
}) {
  const pills = variant === 'pills'
  return (
    <>
      <nav className={`place-picker place-picker-${variant}`} aria-label="점검할 장소 고르기">
        {PLACE_TYPES.map((p) => {
          const gap = silent?.find((s) => s.id === p.id)
          const href = `/quick/${p.id}`
          if (pills) {
            return (
              <Link
                key={p.id}
                href={href}
                className={`place-pill place-tone-${p.id}`}
                aria-current={p.id === current ? 'page' : undefined}
              >
                <span className="place-icon">
                  <PlaceTypeIcon id={p.id} size={18} />
                </span>
                <span className="place-label">{p.label.split(/[·\s]/)[0]}</span>
              </Link>
            )
          }
          return (
            <div key={p.id} className={`place-cell place-tone-${p.id}`}>
              <Link
                href={href}
                className={`place-card place-tone-${p.id}`}
                aria-current={p.id === current ? 'page' : undefined}
              >
                <span className="place-icon">
                  <PlaceTypeIcon id={p.id} size={26} />
                </span>
                <span className="place-label">{p.label.split(/[·\s]/)[0]}</span>
                {gap ? (
                  <span className="place-gap">
                    <span className="sr-only">AI 답변에서 빠진 항목 </span>
                    <strong>{gap.silent}</strong>/{gap.total}
                  </span>
                ) : null}
              </Link>
              {/* 데이터 옆 원문 링크(v7.2): 이 칸의 숫자가 나온 장소 유형 카테고리 페이지로 바로 간다 */}
              <RowSource
                href={genrankCategoryLink(p.categoryKey)}
                what={`${p.label} 카테고리`}
                short
                label="원문"
                className="place-src"
              />
            </div>
          )
        })}
      </nav>
      {sourceRow ? <GenrankRow /> : null}
    </>
  )
}

/** 장소 유형마다 그 카테고리의 GenRank.com 원문으로 가는 링크 줄 */
export function GenrankRow() {
  return (
        <p className="genrank-row" aria-label="장소 유형별 GenRank.com 원문 링크">
          <span className="genrank-row-tag">
            출처:{' '}
            <a href={genrankHomeLink()} target="_blank" rel="noopener noreferrer">
              <strong>GenRank.com</strong> <Icon name="arrow-up-right" size={11} />
            </a>
          </span>
          {PLACE_TYPES.map((p) => (
            <a
              key={p.id}
              className="genrank-chip"
              href={genrankCategoryLink(p.categoryKey)}
              target="_blank"
              rel="noopener noreferrer"
              title={`GenRank.com ${p.label} 원문 보기`}
            >
              {p.label.split(/[·\s]/)[0]}
              <Icon name="arrow-up-right" size={10} />
            </a>
          ))}
        </p>
  )
}
