/**
 * week-change.ts — 측정 주가 바뀌었을 때 무엇이 달라졌는지 비교하는 순수 함수.
 *
 * scripts/build-safety-report.mjs 가 새 주의 스냅샷을 쓸 때 앞 주를 safety-report.prev.json 으로 남긴다.
 * 앞 주가 없거나 측정 방법이 바뀌었으면 비교하지 않는다.
 */

import type { SafetyReportSnapshot } from './safety-report.ts'

export type WeekChange =
  | { kind: 'first' }
  | { kind: 'method' }
  | { kind: 'changed'; rows: { label: string; before: number; after: number }[] }

export function weekChange(prev: SafetyReportSnapshot | null, cur: SafetyReportSnapshot): WeekChange {
  if (!prev || prev.weekStart >= cur.weekStart) return { kind: 'first' }
  if (prev.methodologyVersion !== cur.methodologyVersion) return { kind: 'method' }
  const rows = cur.byTopic
    .flatMap((t) => {
      const old = prev.byTopic.find((p) => p.topicId === t.topicId)
      if (!old || old.mentionRate === null || t.mentionRate === null) return []
      return [{ label: t.labelShort, before: old.mentionRate, after: t.mentionRate }]
    })
    .filter((r) => r.before !== r.after)
    .sort((a, b) => Math.abs(b.after - b.before) - Math.abs(a.after - a.before))
    .slice(0, 3)
  return { kind: 'changed', rows }
}
