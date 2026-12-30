import currentJson from '@/data/safety-report.json'
import previousJson from '@/data/safety-report.prev.json'
import { weekLabel } from '@/lib/format'
import type { SafetyReportSnapshot } from '@/lib/safety-report'
import { weekChange } from '@/lib/week-change'

const current = currentJson as unknown as SafetyReportSnapshot
const change = weekChange(previousJson as unknown as SafetyReportSnapshot | null, current)
const pct = (rate: number) => `${(rate * 100).toFixed(1)}%`

/**
 * 측정 주 배지와, 지난 측정 주와 달라진 항목.
 * 앞 주 집계(safety-report.prev.json)가 없으면 달라졌다고 쓰지 않는다.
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
  if (weekStart === null) return null
  return (
    <div className={`weekly${className ? ` ${className}` : ''}`}>
      <p className="weekly-badge">
        <span className="weekly-dot" aria-hidden="true" />
        GenRank.com 매주 측정 · 이번 주 <strong>{weekLabel(weekStart)} 집계</strong>
      </p>
      {line ? (
        <p className="weekly-line">
          {change.kind === 'changed' && change.rows.length > 0 ? (
            <>
              지난주 대비 변동:{' '}
              {change.rows.map((r) => `${r.label} ${pct(r.before)} → ${pct(r.after)}`).join(', ')}
            </>
          ) : null}
          {change.kind === 'changed' && change.rows.length === 0 ? '지난주와 항목별 언급률 동일' : null}
          {change.kind === 'method' ? '측정 방법 변경 · 지난주와 단순 비교 안 함' : null}
          {change.kind === 'first'
            ? 'GenRank.com 매주 일요일 갱신 · 다음 주부터 전주 대비 변동 항목 표시'
            : null}
        </p>
      ) : null}
    </div>
  )
}
