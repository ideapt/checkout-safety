import Link from 'next/link'
import { Icon } from './Icons'
import type { SafetyReportHero, SafetyReportSnapshot } from '@/lib/safety-report'
import { genrankHomeLink, genrankQuestionLink, representativeQuestionForTopic } from '@/lib/genrank-links'

/**
 * 홈 첫 화면의 「실측 사각지대 미니 비교 바」.
 *
 * 흔한 문구 배지 대신, 8개 장소 유형 모두에 똑같이 적용되는 세 안전 항목
 * (비상구 · 위생 · 주차)의 GenRank.com AI 답변 언급률을 얇은 막대로 나란히 보여 준다.
 * 각 줄 오른쪽 ‘GenRank 원문 ↗’은 그 항목을 가장 많이 빠뜨린 실제 질문의 GenRank.com 페이지로 간다.
 */
export function BlindSpotBar({
  hero,
  snapshot,
}: {
  hero: SafetyReportHero
  snapshot: Pick<SafetyReportSnapshot, 'byPlaceType'>
}) {
  const total = hero.answersTotal
  const rows = hero.universalTopics
  return (
    <section className="blindbar" aria-label="이번 주 AI 답변의 실측 사각지대">
      <div className="blindbar-head">
        <p className="blindbar-title">
          AI가 말하지 않은 안전 항목 <span className="blindbar-sub">· AI 답변 {total.toLocaleString('ko-KR')}건 실측</span>
        </p>
        <Link href="/report" className="blindbar-more">
          리포트 <Icon name="arrow-right" size={13} />
        </Link>
      </div>
      <ul className="blindbar-rows">
        {rows.map((t) => {
          const ex = representativeQuestionForTopic(snapshot, t.topicId)
          const rate = Math.max(0, Math.min(1, t.mentionRate))
          const pct = (rate * 100).toFixed(1)
          return (
            <li key={t.topicId} className={`blindbar-row${t.mentioned === 0 ? ' is-zero' : ''}`}>
              <span className="blindbar-label">{t.labelShort}</span>
              <span className="blindbar-track" aria-hidden="true">
                <span style={{ width: t.mentioned === 0 ? 0 : `${Math.max(4, Math.round(rate * 100))}%` }} />
              </span>
              <span className="blindbar-value" aria-label={`${t.label} ${pct}% · ${t.mentioned}/${t.assessed}`}>
                <strong>{pct}%</strong>
                <small>
                  {t.mentioned}/{t.assessed}
                </small>
              </span>
              <a
                className="blindbar-src"
                href={ex ? genrankQuestionLink(ex.slug) : genrankHomeLink()}
                target="_blank"
                rel="noopener noreferrer"
                title={ex ? `GenRank.com 원문 질문: “${ex.text}”` : 'GenRank.com에서 보기'}
                aria-label={ex ? `GenRank.com “${ex.text}” 질문 원문 보기` : 'GenRank.com에서 보기'}
              >
                GenRank 원문 <Icon name="arrow-up-right" size={11} />
              </a>
            </li>
          )
        })}
      </ul>
      <p className="blindbar-foot">
        출처:{' '}
        <a href={genrankHomeLink()} target="_blank" rel="noopener noreferrer">
          GenRank.com <Icon name="arrow-up-right" size={11} />
        </a>{' '}
        · 8개 장소 유형 질문 78개에 대한 AI 답변에서 각 항목의 단어가 나온 답변 비율
      </p>
    </section>
  )
}
