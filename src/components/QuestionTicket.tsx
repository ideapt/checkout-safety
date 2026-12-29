import { Icon } from './Icons'
import { RowSource } from './ui'
import { cardItemSource, cardTitle, type QuestionCard } from '@/lib/question-card'
import { weekLabel } from '@/lib/format'

/**
 * 「예약 전 질문 카드」 — 여행 티켓 모양.
 * 왼쪽 큰 숫자는 그 항목의 단어가 나온 AI 답변 수 / 고른 장소의 AI 답변 수.
 * 항목 줄마다 그 수치를 만든 GenRank.com 질문 원문 링크가 바로 붙는다(v7.2).
 */
export function QuestionTicket({ card, sources }: { card: QuestionCard; sources: { label: string; href: string }[] }) {
  return (
    <article className="ticket" aria-label={`${cardTitle(card)} 질문 카드`}>
      <header className="ticket-head">
        <h2 className="ticket-title">{cardTitle(card)}</h2>
        <p className="ticket-meta">
          질문 {card.questions}개에 대한 AI 답변 {card.answers}건 · {weekLabel(card.weekStart)} 측정
        </p>
      </header>
      <ol className="ticket-rows">
        {card.items.map((i) => {
          const src = cardItemSource(i)
          return (
            <li key={i.topicId} className="ticket-row">
              <p className="ticket-num" aria-label={`AI 답변 ${i.answers}건 중 ${i.mentioned}건에 ${i.label} 단어가 나옴`}>
                <strong>{i.mentioned}</strong>
                <span>/{i.answers}</span>
              </p>
              <div>
                <p className="ticket-reason">
                  <strong>{i.label}</strong> · {i.reason}
                  {card.placeLabels.length > i.places.length ? ` · ${i.places.join('·')}만 해당` : ''}
                </p>
                <p className="ticket-ask">{i.ask}</p>
                <p className="ticket-source">
                  <RowSource href={src.href} what={src.what} />
                </p>
              </div>
            </li>
          )
        })}
      </ol>
      <footer className="ticket-stub">
        <span>숫자는 굵게 적은 항목의 단어가 나온 AI 답변 수</span>
        <span>
          출처:{' '}
          {sources.map((s, n) => (
            <span key={s.href}>
              {n > 0 ? ', ' : ''}
              <a href={s.href} target="_blank" rel="noopener noreferrer">
                GenRank.com {s.label} <Icon name="arrow-up-right" size={11} />
              </a>
            </span>
          ))}
        </span>
      </footer>
    </article>
  )
}
