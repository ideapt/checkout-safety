import type { Metadata } from 'next'
import Link from 'next/link'
import { CardActions } from '@/components/CardActions'
import { DepartureAlarm } from '@/components/DepartureAlarm'
import { QuestionTicket } from '@/components/QuestionTicket'
import { WeeklyBadge } from '@/components/WeeklyBadge'
import { ReplyCheck } from '@/components/ReplyCheck'
import { Tabs, type TabItem } from '@/components/Tabs'
import { SourceLine } from '@/components/ui'
import reportJson from '@/data/safety-report.json'
import { weekLabel } from '@/lib/format'
import { genrankCategoryLink, genrankHomeLink } from '@/lib/genrank-links'
import { ogImageEntry } from '@/lib/og'
import { QUICK_COPY } from '@/lib/quick-check'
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
  const description = `${card.items.map((i) => i.label).join(', ')} · AI 답변 ${card.answers}건을 세어 고른, 예약 전에 물어볼 안전 질문입니다. 글이나 이미지로 바로 보낼 수 있습니다. 데이터 출처: GenRank.com`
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

  // v7.3 — 아래로 길던 질문 카드 화면을 가로 탭 3개로 나눈다.
  // 모든 문구·수치·원문 링크는 hidden 패널로 DOM 에 남는다. 선택을 바꾸면(key) 첫 탭으로 돌아온다.
  const cardTabs: TabItem[] = [
    {
      id: 'ticket',
      label: '질문 카드',
      hint: '티켓 · 복사',
      pane: (
        <>
          <QuestionTicket card={card} sources={sources} />
          {card.whoWithoutItem.length > 0 ? (
            <p className="card-hint">
              {card.whoWithoutItem.join('·')} 전용 항목 없음 · 대신 언급이 적은 항목으로 채웠습니다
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
        </>
      ),
    },
    {
      id: 'check',
      label: '점검·공유',
      hint: '답장 확인 · 점검표',
      pane: (
        <>
          <ReplyCheck
            key={choiceQuery(choice)}
            asks={card.items.map((i) => ({ id: i.topicId, label: QUICK_COPY[i.topicId]?.[0] ?? i.label, ask: i.ask, tip: QUICK_COPY[i.topicId]?.[2] }))}
          />
          <p className="card-next">
            답을 받으셨다면{' '}
            {choice.places.map((id) => (
              <Link key={id} href={`/quick/${id}`}>
                {shortPlaceLabel(id)} 점검표에 적기
              </Link>
            ))}
          </p>
          <p className="card-hint">
            점검표에서 받은 답을 ‘예’·‘아니요’로 적으면, ‘아니요’ 항목마다 대신 할 수 있는 일을 알려 드립니다 · 가족끼리는 결과 링크로
            공유할 수 있습니다.
          </p>

          <section aria-labelledby="gap-title">
            <h2 className="section-title" id="gap-title">장소마다 AI가 빠뜨리는 것이 다릅니다</h2>
            <p className="page-lede">
              AI 답변에서 한 번도 언급되지 않은 항목: {chosenGaps.map((g) => `${g.label} ${g.total}개 중 ${g.silent}개`).join(', ')}. 빈 네모가 그 항목입니다.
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
        </>
      ),
    },
    {
      id: 'alarm',
      label: '알림·기준',
      hint: '알림 · 측정 주',
      pane: (
        <>
          <DepartureAlarm label={cardTitle(card).replace(/ 가기 전$/, '')} pagePath={pathOf(choice)} seed={`card-${choice.places.join('-')}`} />
          <WeeklyBadge weekStart={snapshot.weekStart} />
          <SourceLine weekStart={snapshot.weekStart} href={genrankHomeLink()} mode="live" />
          <p className="method-note">
            AI 답변에서 해당 항목의 키워드가 나왔는지만 센 수치입니다 · 질문마다 확인 포인트를 하나씩 고른 것이라, 질문 문장 그대로를 언급한 답변 수와는 다를 수 있습니다. 시설의 안전이나 위험을 보증하지는 않습니다.
          </p>
        </>
      ),
    },
  ]

  return (
    <div className="wrap quick-page card-page">
      <h1 className="page-title quick-title">누구와 어디 가세요?</h1>
      <p className="card-lede">결제 전에 꼭 물어볼 질문 {card.items.length}개를 골랐습니다.</p>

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
      <p className="card-hint">갈 곳: 두 곳까지 선택 가능</p>

      <Tabs key={choiceQuery(choice)} tabs={cardTabs} ariaLabel="질문 카드 상세 내용" className="card-tabs" />
    </div>
  )
}
