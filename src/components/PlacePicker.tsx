import Link from 'next/link'
import { PlaceTypeIcon } from './Icons'
import { PLACE_TYPES } from '@/lib/place-types'

/**
 * 장소 유형 8개. 누르면 빠른 점검표가 바로 열린다.
 * - grid: 홈·설명서의 큰 4×2 카드 (모바일 2×4) — 부드러운 파스텔 아이콘 배지
 * - pills: 점검표 위쪽의 가로 스크롤 전환 칩
 */
export function PlacePicker({ current, variant = 'grid' }: { current?: string; variant?: 'grid' | 'pills' }) {
  const pills = variant === 'pills'
  return (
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
  )
}
