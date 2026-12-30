import Link from 'next/link'
import { PLACE_TYPES } from '@/lib/place-types'
import { genrankCategoryLink, genrankHomeLink } from '@/lib/genrank-links'
import type { SilentRow } from '@/lib/question-card'
import { Icon, PlaceTypeIcon } from './Icons'
import { RowSource } from './ui'

/**
 * 장소 고르기.
 * links: 밑줄 친 장소 이름을 한 줄에 이어 쓴다(홈·설명서).
 * pills: 점검표 위에서 옆으로 넘기는 장소 칩(/quick).
 */
export function PlacePicker({ current, variant = 'links' }: { current?: string; variant?: 'links' | 'pills' }) {
  const pills = variant === 'pills'
  return (
    <nav className={`place-picker-${variant}`} aria-label="점검할 장소 고르기">
      {PLACE_TYPES.map((p) => (
        <Link
          key={p.id}
          href={`/quick/${p.id}`}
          className={pills ? `place-pill place-tone-${p.id}` : 'place-link'}
          aria-current={p.id === current ? 'page' : undefined}
        >
          {pills ? (
            <span className="place-icon">
              <PlaceTypeIcon id={p.id} size={18} />
            </span>
          ) : null}
          <span className="place-label">{p.label.split(/[·\s]/)[0]}</span>
        </Link>
      ))}
    </nav>
  )
}

/**
 * 장소마다 AI 답변에서 한 번도 언급되지 않은 항목을 이름으로 적은 목록.
 * 빠진 비율이 높은 장소부터 적고, 줄마다 그 수치가 나온 GenRank.com 카테고리 원문을 붙인다.
 */
export function PlaceGapList({ rows }: { rows: SilentRow[] }) {
  const sorted = [...rows].sort((a, b) => b.silent / b.total - a.silent / a.total || b.silent - a.silent)
  return (
    <ul className="place-gaps">
      {sorted.map((r) => {
        const p = PLACE_TYPES.find((x) => x.id === r.id)!
        return (
          <li key={r.id}>
            <Link href={`/quick/${r.id}`} className="place-gaps-name">
              {r.label}
            </Link>
            <span className="place-gaps-what">
              {r.names.length > 0 ? r.names.join(', ') : '한 번도 언급되지 않은 항목 없음'}
            </span>
            <span className="place-gaps-num">
              {r.total}개 중 <strong>{r.silent}개</strong>
              <RowSource href={genrankCategoryLink(p.categoryKey)} what={`${p.label} 카테고리`} label="원문" />
            </span>
          </li>
        )
      })}
    </ul>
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
