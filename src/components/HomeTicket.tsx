import Link from 'next/link'
import { buildQuestionCard, cardItemSource, cardTitle, choiceQuery, type CardChoice } from '@/lib/question-card'
import type { SafetyReportSnapshot } from '@/lib/safety-report'
import { RowSource } from './ui'

const EXAMPLE: CardChoice = { places: ['stay'], who: ['kid'] }

/** 홈의 질문 카드 미리 보기. 오른쪽(휴대폰은 아래) 절취선 너머에서 누구와 가는지 고른다. */
export function HomeTicket({ snapshot }: { snapshot: SafetyReportSnapshot }) {
  const card = buildQuestionCard(snapshot, EXAMPLE)
  return (
    <section className="ticket ticket-home" aria-labelledby="home-ticket-title">
      <div className="ticket-main">
        <h2 className="ticket-title" id="home-ticket-title">
          <Link href={`/card?${choiceQuery(EXAMPLE)}`}>
            {cardTitle(card)} 물어볼 {card.items.length}가지
          </Link>
        </h2>
        <ol className="ticket-short">
          {card.items.map((i) => {
            const src = cardItemSource(i)
            return (
              <li key={i.topicId}>
                <span>{i.label}</span>
                <span className="ticket-short-side">
                  <span className="ticket-short-num">
                    AI 답변 {i.answers}건 중 <strong>{i.mentioned}건</strong>에 나옴
                  </span>
                  <RowSource href={src.href} what={src.what} />
                </span>
              </li>
            )
          })}
        </ol>
      </div>
      <nav className="ticket-pick" aria-label="함께 가는 사람을 골라 질문 카드 만들기">
        <p>누구와 가세요?</p>
        <Link href="/card?t=stay&w=kid">아이</Link>
        <Link href="/card?t=stay&w=parent">부모님</Link>
        <Link href="/card?t=stay&w=kid,parent">둘 다</Link>
      </nav>
    </section>
  )
}
