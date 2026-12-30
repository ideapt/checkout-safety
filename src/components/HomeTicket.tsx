import Link from 'next/link'
import { genrankCategoryLink } from '@/lib/genrank-links'
import { placeTypeById } from '@/lib/place-types'
import {
  buildQuestionCard, cardItemSource, cardMessage, cardTitle, choiceQuery, shortPlaceLabel, WHO, type CardChoice,
} from '@/lib/question-card'
import type { SafetyReportSnapshot } from '@/lib/safety-report'
import { CopyAskButton } from './CopyAskButton'
import { RowSource } from './ui'

/** 첫 화면에서 바로 보여 줄 대표 조합. 질문과 수치는 이 조합으로 스냅샷에서 계산한다. */
export const HOME_EXAMPLE: CardChoice = { places: ['stay'], who: ['kid'] }

/** '아이 · 숙소' */
export const homeExampleLabel = [
  ...HOME_EXAMPLE.who.map((id) => WHO[id].label),
  ...HOME_EXAMPLE.places.map(shortPlaceLabel),
].join(' · ')

/**
 * 첫 화면의 질문 미리 보기. 고르기 전에도 업체에 물어볼 질문 문장이 그대로 보인다.
 * 질문마다 답변 수와 그 수치를 만든 GenRank.com 원문 링크를 한 줄에 둔다.
 * 절취선 너머(휴대폰은 아래)에서 함께 가는 사람을 바꾼다.
 */
export function HomeTicket({ snapshot }: { snapshot: SafetyReportSnapshot }) {
  const card = buildQuestionCard(snapshot, HOME_EXAMPLE)
  const path = `/card?${choiceQuery(HOME_EXAMPLE)}`
  const place = placeTypeById(HOME_EXAMPLE.places[0])!
  return (
    <section className="ticket ticket-home" aria-labelledby="home-ticket-title">
      <div className="ticket-main">
        <h2 className="ticket-title" id="home-ticket-title">
          <Link href={path}>
            {cardTitle(card)}, 물어볼 {card.items.length}가지
          </Link>
        </h2>
        <ol className="ticket-short">
          {card.items.map((i) => {
            const src = cardItemSource(i)
            return (
              <li key={i.topicId}>
                <p className="ticket-short-ask">{i.ask}</p>
                <p className="ticket-short-side">
                  <span className="ticket-short-num">
                    {i.label} 언급 <strong>{i.mentioned}</strong>/{i.answers}건
                  </span>
                  <RowSource href={src.href} what={src.what} />
                </p>
              </li>
            )
          })}
        </ol>
        <CopyAskButton
          message={cardMessage(card)}
          title={cardTitle(card)}
          path={path}
          total={card.items.length}
          weekStart={card.weekStart}
        />
        <p className="ticket-short-foot">
          숫자: AI 답변 {card.answers}건 중 그 항목이 나온 답변 ·{' '}
          <RowSource href={genrankCategoryLink(place.categoryKey)} what={`${place.label} 카테고리`} label={`GenRank.com ${shortPlaceLabel(place.id)} 원문`} />
        </p>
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
