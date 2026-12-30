import Link from 'next/link'
import type { EmptyCopy } from '@/lib/empty-state'

/**
 * 빈 결과(Empty State) 화면. API가 빈 배열이나 0건을 돌려준 자리에 그린다.
 * 라벨 뱃지, 상황 한 줄, 이유, 다음에 누를 곳 순서로 적는다. 문구는 lib/empty-state.ts 에 있다.
 */
export function EmptyState({ copy, compact = false }: { copy: EmptyCopy; compact?: boolean }) {
  return (
    <div className={`empty-state${compact ? ' is-compact' : ''}`} role="status" data-empty={copy.badge}>
      <p className="empty-title">
        <span className="label-badge">{copy.badge}</span> <strong>{copy.title}</strong>
      </p>
      <p className="empty-body">{copy.body}</p>
      <p className="empty-actions">
        {copy.actions.map((a) => (
          <Link key={a.href} href={a.href}>
            {a.label}
          </Link>
        ))}
      </p>
    </div>
  )
}
