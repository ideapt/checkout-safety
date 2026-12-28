import type { ModelCoverageRow } from '@/lib/views'
import { Icon } from './Icons'

/**
 * 점검표 페이지의 「AI 서비스별 언급 비교」 — 이 질문 하나에서 서비스마다
 * 안전 항목 몇 개를 말했는지 막대로 비교한다. (서버 컴포넌트)
 */
export function ModelCoverageStrip({
  rows,
  topicsCount,
  sourceUrl,
  sourceName,
}: {
  rows: ModelCoverageRow[]
  topicsCount: number
  /** 이 질문의 GenRank.com 원문 주소 */
  sourceUrl?: string
  sourceName?: string
}) {
  if (rows.length === 0) return null
  const answered = rows.filter((r) => r.answered)
  const sorted = [...rows].sort((a, b) => b.mentioned - a.mentioned || a.modelName.localeCompare(b.modelName, 'ko'))
  const best = answered[0] ?? null
  const worst = answered.length > 0 ? answered[answered.length - 1] : null
  const topMention = best?.mentioned ?? 0

  return (
    <section className="coverage-strip" aria-labelledby="coverage-title">
      <div className="coverage-head">
        <div>
          <p className="eyebrow">AI 서비스별 언급 비교</p>
          <h2 className="coverage-title" id="coverage-title">
            이 질문에서 서비스마다 몇 개를 말했나
          </h2>
        </div>
        <p className="coverage-sub">
          안전 항목 {topicsCount}개 기준 · 답변 {answered.length}곳
        </p>
      </div>
      <ul className="coverage-list">
        {sorted.map((r) => {
          const width = r.topics > 0 ? (r.mentioned / r.topics) * 100 : 0
          return (
            <li key={r.modelId} className={`coverage-row${r.answered ? '' : ' is-unanswered'}`}>
              <span className="coverage-name">{r.modelName}</span>
              <span className="coverage-bar" aria-hidden="true">
                <span style={{ width: `${width}%` }} />
              </span>
              <span className="coverage-count">
                {r.answered ? (
                  <>
                    <strong>{r.mentioned}</strong>/{r.topics}
                    {r.negated > 0 ? <small> · 부정 {r.negated}</small> : null}
                  </>
                ) : (
                  '답변 없음'
                )}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="coverage-note">
        {topMention === 0
          ? `AI ${answered.length}곳 모두 이 질문에서 안전 항목을 하나도 언급하지 않았습니다.`
          : `가장 많이 말한 서비스는 ${best?.modelName}(${best?.mentioned}/${best?.topics}), 가장 적게 말한 서비스는 ${worst?.modelName}(${worst?.mentioned}/${worst?.topics})입니다.`}{' '}
        ‘없다·불가’ 같은 부정 언급은 언급으로 세지 않았습니다. 이 수치는 답변 원문에 항목 키워드가 나왔는지만 뜻합니다.
        {sourceUrl ? (
          <>
            {' '}
            출처:{' '}
            <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="genrank-inline">
              GenRank.com{sourceName ? ` ‘${sourceName}’` : ''} 원문 <Icon name="arrow-up-right" size={11} />
            </a>
          </>
        ) : null}
      </p>
    </section>
  )
}
