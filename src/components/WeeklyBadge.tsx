import { weekLabel } from '@/lib/format'

/**
 * 「매주 갱신 · 현재 2026-53주 실측」 배지 + 다음 주에 다시 볼 이유 한 줄.
 * GenRank.com 한국어 지수는 매주 일요일 00:00 KST 에 새 측정 주로 바뀐다.
 */
export function WeeklyBadge({
  weekStart,
  line = true,
  className = '',
}: {
  weekStart?: string | null
  line?: boolean
  className?: string
}) {
  const w = weekLabel(weekStart)
  return (
    <div className={`weekly${className ? ` ${className}` : ''}`}>
      <p className="weekly-badge">
        <span className="weekly-dot" aria-hidden="true" />
        매주 갱신 · 현재 <strong>{w} 실측</strong>
      </p>
      {line ? (
        <p className="weekly-line">
          AI 답변과 질문은 매주 일요일 새로 측정됩니다. 다음 주에 다시 열면 바뀐 항목과 새로 생긴 질문을 이 점검표에서 바로 확인할 수 있어요.
        </p>
      ) : null}
    </div>
  )
}
