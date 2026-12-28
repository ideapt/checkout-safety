import Link from 'next/link'
import { Icon, PlaceTypeIcon } from './Icons'
import { PLACE_TYPES } from '@/lib/place-types'
import { genrankCategoryLink, genrankHomeLink } from '@/lib/genrank-links'

/**
 * 장소 유형 8개. 누르면 빠른 점검표가 바로 열린다.
 * - grid: 홈·설명서의 큰 4×2 카드 (모바일 2×4) — 부드러운 파스텔 아이콘 배지
 * - pills: 점검표 위쪽의 가로 스크롤 전환 칩
 * - sourceRow: 카드 바로 아래 컴팩트한 GenRank.com 원문 링크 줄 (장소 유형마다 그 카테고리 원문 페이지로)
 */
export function PlacePicker({
  current,
  variant = 'grid',
  sourceRow = false,
}: {
  current?: string
  variant?: 'grid' | 'pills'
  sourceRow?: boolean
}) {
  const pills = variant === 'pills'
  return (
    <>
      <nav className={`place-picker place-picker-${variant}`} aria-label="점검할 장소 고르기">
        {PLACE_TYPES.map((p) => (
          <Link
            key={p.id}
            href={`/quick/${p.id}`}
            className={`place-${pills ? 'pill' : 'card'} place-tone-${p.id}`}
            aria-current={p.id === current ? 'page' : undefined}
          >
            <span className="place-icon">
              <PlaceTypeIcon id={p.id} size={pills ? 18 : 26} />
            </span>
            <span className="place-label">{p.label.split(/[·\s]/)[0]}</span>
          </Link>
        ))}
      </nav>
      {sourceRow ? (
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
      ) : null}
    </>
  )
}
