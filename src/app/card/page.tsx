import type { Metadata } from 'next'
import Link from 'next/link'
import { CardActions } from '@/components/CardActions'
import { DepartureAlarm } from '@/components/DepartureAlarm'
import { QuestionTicket } from '@/components/QuestionTicket'
import { WeeklyBadge } from '@/components/WeeklyBadge'
import { SourceLine } from '@/components/ui'
import reportJson from '@/data/safety-report.json'
import { weekLabel } from '@/lib/format'
import { genrankCategoryLink, genrankHomeLink } from '@/lib/genrank-links'
import { ogImageEntry } from '@/lib/og'
import { PLACE_TYPES, placeTypeById } from '@/lib/place-types'
import {
  buildQuestionCard, cardMessage, cardTitle, choiceQuery, parseChoice, shortPlaceLabel, silentTopics,
  togglePlace, toggleWho, WHO,
  type CardChoice, type WhoId,
} from '@/lib/question-card'
import type { SafetyReportSnapshot } from '@/lib/safety-report'

const snapshot = reportJson as unknown as SafetyReportSnapshot

type Props = { searchParams: Promise<{ t?: string | string[]; w?: string | string[] }> }

const pathOf = (c: CardChoice) => `/card?${choiceQuery(c)}`

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { t, w } = await searchParams
  const choice = parseChoice(t, w)
  const card = buildQuestionCard(snapshot, choice)
  const title = `${cardTitle(card)} 물어볼 질문 ${card.items.length}개`
  const quietest = card.items.reduce((a, b) => (b.mentioned / b.answers < a.mentioned / a.answers ? b : a))
  const description = `${card.items.map((i) => i.label).join(', ')}. AI 답변 ${card.answers}건을 세어 고른 예약 전 안전 질문입니다. 글이나 이미지로 바로 보낼 수 있습니다. 데이터 출처: GenRank.com`
  const og = ogImageEntry({
    kind: 'card',
    kicker: '예약 전 질문 카드',
    title,
    stat: `${quietest.mentioned}/${quietest.answers}`,
    statLabel: `AI 답변 중 ‘${quietest.label}’ 언급`,
    sub: card.items.map((i) => i.label).join(' · '),
    badge: `매주 측정 · ${weekLabel(card.weekStart)} 실측`,
  })
  return {
    title,
    description,
    alternates: { canonical: '/card' },
    openGraph: { title: `${title} · 퇴실 전 체크`, description, url: pathOf(choice), images: [og] },
    twitter: { card: 'summary_large_image', title: `${title} · 퇴실 전 체크`, description, images: [og.url] },
  }
}

export default async function CardPage({ searchParams }: Props) {
  const { t, w } = await searchParams
  const choice = parseChoice(t, w)
  const card = buildQuestionCard(snapshot, choice)
  const gaps = silentTopics(snapshot)
  const chosenGaps = choice.places.flatMap((id) => gaps.find((g) => g.id === id) ?? [])
  const sources = choice.places.map((id) => ({
    label: shortPlaceLabel(id),
    href: genrankCategoryLink(placeTypeById(id)!.categoryKey),
  }))

  return (
    <div className="wrap quick-page card-page">
      <h1 className="page-title quick-title">누구와 어디 가세요?</h1>
      <p className="card-lede">결제하기 전에 물어볼 질문 {card.items.length}개를 골라 드립니다.</p>

      {/* 고르기는 링크다. 자바스크립트 없이도 되고, 고른 결과가 그대로 주소가 된다. */}
      <nav className="card-choice" aria-label="함께 가는 사람">
        {(Object.keys(WHO) as WhoId[]).map((id) => (
          <Link
            key={id}
            href={pathOf(toggleWho(choice, id))}
            replace
            scroll={false}
            aria-current={choice.who.includes(id) ? 'true' : undefined}
          >
            {WHO[id].label}
          </Link>
        ))}
      </nav>
      <nav className="card-choice card-choice-places" aria-label="갈 곳, 두 곳까지">
        {PLACE_TYPES.map((p) => (
          <Link
            key={p.id}
            href={pathOf(togglePlace(choice, p.id))}
            replace
            scroll={false}
            aria-current={choice.places.includes(p.id) ? 'true' : undefined}
          >
            {shortPlaceLabel(p.id)}
          </Link>
        ))}
      </nav>
      <p className="card-hint">갈 곳은 두 곳까지 함께 고를 수 있습니다.</p>

      <QuestionTicket card={card} sources={sources} />
      {card.whoWithoutItem.length > 0 ? (
        <p className="card-hint">
          이 장소에는 {card.whoWithoutItem.join('·')} 전용 항목이 없어 AI가 적게 말한 항목으로 채웠습니다.
        </p>
      ) : null}
      <CardActions
        key={choiceQuery(choice)}
        message={cardMessage(card)}
        title={cardTitle(card)}
        path={pathOf(choice)}
        imagePath={`/api/card?${choiceQuery(choice)}`}
        total={card.items.length}
        weekStart={card.weekStart}
      />

      <p className="card-next">
        답을 받으셨나요?{' '}
        {choice.places.map((id) => (
          <Link key={id} href={`/quick/${id}`}>
            {shortPlaceLabel(id)} 점검표에 적기
          </Link>
        ))}
      </p>
      <DepartureAlarm label={cardTitle(card).replace(/ 가기 전$/, '')} pagePath={pathOf(choice)} seed={`card-${choice.places.join('-')}`} />

      <section aria-labelledby="gap-title">
        <h2 className="section-title" id="gap-title">장소마다 AI가 빠뜨리는 것이 다릅니다</h2>
        <p className="page-lede">
          AI가 한 번도 말하지 않은 항목이 {chosenGaps.map((g) => `${g.label} ${g.total}개 중 ${g.silent}개`).join(', ')} 있습니다. 빈 네모가 그 항목입니다.
        </p>
        <ul className="gap-list">
          {gaps.map((g) => (
            <li key={g.id} className={choice.places.includes(g.id) ? 'is-chosen' : undefined}>
              <span className="gap-label">{g.label}</span>
              <span className="gap-boxes" aria-hidden="true">
                {Array.from({ length: g.total }, (_, n) => (
                  <i key={n} className={n < g.silent ? 'is-empty' : undefined} />
                ))}
              </span>
              <span className="gap-num">
                <strong>{g.silent}</strong>/{g.total}
              </span>
            </li>
          ))}
        </ul>
        <p className="card-hint">
          <Link href="/report">항목별 수치는 리포트에서 볼 수 있습니다.</Link>
        </p>
      </section>

      <WeeklyBadge weekStart={snapshot.weekStart} />
      <SourceLine weekStart={snapshot.weekStart} href={genrankHomeLink()} mode="live" />
      <p className="method-note">
        AI 답변에 항목의 단어가 나왔는지를 센 것입니다. 질문은 그 항목에서 꼭 확인할 것을 하나 고른 것이라, 숫자가 질문 내용을 말한 답변 수는 아닙니다. 시설이 안전하거나 위험하다는 뜻은 아닙니다.
      </p>
    </div>
  )
}
