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
  return (
    <div className={`weekly${className ? ` ${className}` : ''}`}>
      <p className="weekly-badge">
        <span className="weekly-dot" aria-hidden="true" />
        GenRank.com 매주 측정 · 지금 <strong>{weekLabel(weekStart)} 집계</strong>
      </p>
      {line ? (
        <p className="weekly-line">
          {change.kind === 'changed' && change.rows.length > 0 ? (
            <>
              지난주와 달라진 항목:{' '}
              {change.rows.map((r) => `${r.label} ${pct(r.before)}에서 ${pct(r.after)}`).join(', ')}
            </>
          ) : null}
          {change.kind === 'changed' && change.rows.length === 0 ? '지난주와 항목별 언급률이 같습니다.' : null}
          {change.kind === 'method' ? '측정 방법이 바뀌어 지난주와 비교하지 않습니다.' : null}
          {change.kind === 'first'
            ? 'GenRank.com은 매주 일요일에 새로 측정합니다. 다음 집계부터 지난주와 달라진 항목을 여기에 적습니다.'
            : null}
        </p>
      ) : null}
    </div>
  )
}
