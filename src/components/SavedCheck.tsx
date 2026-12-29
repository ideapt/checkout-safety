import Link from 'next/link'
import reportJson from '@/data/safety-report.json'
import type { ReportQuestionRow, SafetyReportSnapshot } from '@/lib/safety-report'

const snapshot = reportJson as unknown as SafetyReportSnapshot

/** 저장된 주간 집계에서 질문 하나를 찾는다. */
export function findSavedCheck(slug: string): { placeId: string; placeLabel: string; row: ReportQuestionRow } | null {
  for (const p of snapshot.byPlaceType) {
    const row = p.questions.find((q) => q.slug === slug)
    if (row) return { placeId: p.id, placeLabel: p.label, row }
  }
  return null
}

/** GenRank.com API 가 응답하지 않을 때, 저장된 집계로 보여 주는 이 질문의 요약과 다음 행동. */
export function SavedCheck({ slug }: { slug: string }) {
  const saved = findSavedCheck(slug)
  if (!saved) return null
  const { row, placeId, placeLabel } = saved
  return (
    <section className="report-callout" aria-label="저장된 집계">
      <p>
        이 질문은 저장된 집계에 있습니다. AI 답변 {row.answersOk}건에서 안전 항목 {row.topics}개 중 {row.gapCount}개가 확인되지 않았습니다.
      </p>
      <p className="card-next">
        <Link href={`/quick/${placeId}`}>{placeLabel} 점검표 열기</Link>
        <Link href={`/card?t=${placeId}&w=kid`}>질문 카드 만들기</Link>
      </p>
    </section>
  )
}
