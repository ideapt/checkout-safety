import Link from 'next/link'
import { PlaceTypeIcon } from './Icons'
import { PLACE_TYPES } from '@/lib/place-types'

/** 장소 유형 8개. 누르면 빠른 점검표가 바로 열린다. */
export function PlacePicker({ current }: { current?: string }) {
  return (
    <nav className="place-picker" aria-label="점검할 장소 고르기">
      {PLACE_TYPES.map((p) => (
        <Link key={p.id} href={`/quick/${p.id}`} aria-current={p.id === current ? 'page' : undefined}>
          <PlaceTypeIcon id={p.id} size={28} />
          {p.label.split('·')[0]}
        </Link>
      ))}
    </nav>
  )
}
