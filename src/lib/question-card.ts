/**
 * question-card.ts — 「예약 전 질문 카드」(/card)의 순수 함수.
 *
 * 누구와(아이·부모님) 어디에(장소 유형 1~2개) 가는지 고르면, 결제 전에 물어볼 질문 3개를 뽑는다.
 *   1) 함께 가는 사람에게 필요한 항목을 사람마다 1개씩 (WHO 의 순서에서 그 장소에 적용되는 첫 항목)
 *   2) 남은 자리는 AI 답변이 적게 말한 항목 순서 (주차와 반려동물 규정은 뺀다)
 * 수치는 모두 GenRank.com 답변 집계(src/data/safety-report.json)에서 더한다. 여기에 적어 둔 수치는 없다.
 */

import { PLACE_TYPES, placeTypeById, type PlaceTypeId } from './place-types.ts'
import { genrankCategoryLink, genrankQuestionLink } from './genrank-links.ts'
import { QUICK_COPY } from './quick-check.ts'
import { SAFETY_TOPICS } from './safety-gap.ts'
import type { SafetyReportSnapshot } from './safety-report.ts'

export const CARD_SIZE = 3
export const MAX_PLACES = 2

export type WhoId = 'kid' | 'parent'

/** 함께 가는 사람과, 그 사람에게 먼저 필요한 항목 */
export const WHO: Record<WhoId, { label: string; topics: string[] }> = {
  kid: { label: '아이', topics: ['child', 'water', 'allergy', 'food-safety'] },
  parent: { label: '부모님', topics: ['accessibility', 'aed', 'cctv'] },
}

/** 안전보다 편의에 가까워 카드의 남은 자리를 채울 때는 쓰지 않는 항목 */
const CONVENIENCE = ['parking', 'pet']

export type CardChoice = { places: PlaceTypeId[]; who: WhoId[] }

export type CardItem = {
  topicId: string
  /** 답변에서 센 항목의 이름(safety-gap.ts). 질문은 이보다 좁을 수 있어, 숫자 옆에는 늘 이 이름을 쓴다 */
  label: string
  ask: string
  /** 이 항목이 적용되는, 고른 장소 이름 */
  places: string[]
  /** 그 장소들의 AI 답변 수와, 그중 이 항목의 단어가 나온 답변 수 */
  answers: number
  mentioned: number
  /** 이 항목이 뽑힌 이유 */
  reason: string
  /** 이 항목의 대표 질문이 속한 장소 유형 — 대표 질문이 없으면 이 유형의 카테고리 원문으로 간다 */
  sourcePlaceType: PlaceTypeId
  /** 그 항목을 말하지 않은 답변이 가장 많은 실제 GenRank.com 질문 (항목 줄 옆 원문 링크용) */
  exampleSlug: string | null
  exampleText: string | null
}

export type QuestionCard = {
  weekStart: string
  placeLabels: string[]
  whoLabels: string[]
  answers: number
  questions: number
  items: CardItem[]
  /** 고른 장소에 해당하는 전용 항목이 없는 사람 */
  whoWithoutItem: string[]
}

type Raw = string | string[] | null | undefined

function list(raw: Raw): string[] {
  return (Array.isArray(raw) ? raw.join(',') : (raw ?? '')).split(',')
}

/** 주소의 t(장소)·w(사람) 값 → 선택. 모르는 값은 버리고, 비면 '아이와 숙소'로 둔다. */
export function parseChoice(t: Raw, w: Raw): CardChoice {
  const places = [...new Set(list(t))].filter((id) => placeTypeById(id)).slice(0, MAX_PLACES) as PlaceTypeId[]
  const wanted = list(w)
  const who = (Object.keys(WHO) as WhoId[]).filter((id) => wanted.includes(id))
  return { places: places.length ? places : ['stay'], who: who.length ? who : ['kid'] }
}

export function choiceQuery(c: CardChoice): string {
  return `t=${c.places.join(',')}&w=${c.who.join(',')}`
}

/** 장소를 누를 때: 이미 있으면 빼고(마지막 하나는 남김), 두 곳이 차 있으면 먼저 고른 곳을 바꾼다. */
export function togglePlace(c: CardChoice, id: PlaceTypeId): CardChoice {
  if (c.places.includes(id)) {
    return c.places.length > 1 ? { ...c, places: c.places.filter((p) => p !== id) } : c
  }
  return { ...c, places: [...c.places, id].slice(-MAX_PLACES) }
}

export function toggleWho(c: CardChoice, id: WhoId): CardChoice {
  const next = c.who.includes(id) ? c.who.filter((x) => x !== id) : [...c.who, id]
  const who = (Object.keys(WHO) as WhoId[]).filter((x) => next.includes(x))
  return who.length ? { ...c, who } : c
}

export function shortPlaceLabel(id: string): string {
  return (placeTypeById(id)?.label ?? id).split(/[·\s]/)[0]
}

export function buildQuestionCard(snapshot: SafetyReportSnapshot, choice: CardChoice): QuestionCard {
  const rows = choice.places.flatMap((id) => snapshot.byPlaceType.find((r) => r.id === id) ?? [])

  // 고른 장소들의 같은 항목을 더한다. 적용되지 않는 장소의 답변은 분모에 넣지 않는다.
  const pool = SAFETY_TOPICS.flatMap((topic) => {
    const cells = rows.flatMap((r) => {
      const cell = r.byTopic.find((x) => x.topicId === topic.id)
      if (!cell) return []
      const ex = r.topicExamples?.[topic.id] ?? null
      return [{ place: shortPlaceLabel(r.id), placeType: r.id, cell, ex }]
    })
    if (cells.length === 0) return []
    const ask = QUICK_COPY[topic.id][1]
    // 데이터 행 옆 원문 링크: 고른 장소들 중 이 항목을 가장 많이 빠뜨린 질문
    const withExample = cells
      .filter((c) => c.ex && c.ex.slug)
      .sort((a, b) => (b.ex?.missing ?? 0) - (a.ex?.missing ?? 0))[0]
    return [{
      topicId: topic.id,
      label: topic.label,
      ask,
      places: cells.map((c) => c.place),
      answers: cells.reduce((s, c) => s + c.cell.assessed, 0),
      mentioned: cells.reduce((s, c) => s + c.cell.mentioned, 0),
      sourcePlaceType: withExample?.placeType ?? cells[0].placeType,
      exampleSlug: withExample?.ex?.slug ?? null,
      exampleText: withExample?.ex?.text ?? null,
    }]
  })

  const items: CardItem[] = []
  const take = (topicId: string, reason: string) => {
    const hit = pool.find((p) => p.topicId === topicId)
    if (!hit || items.some((i) => i.topicId === topicId)) return false
    items.push({ ...hit, reason })
    return true
  }
  const whoWithoutItem = choice.who
    .filter((id) => !WHO[id].topics.some((topicId) => take(topicId, `${WHO[id].label} 동반 시 먼저 확인`)))
    .map((id) => WHO[id].label)

  const quietest = pool
    .filter((p) => !CONVENIENCE.includes(p.topicId))
    .sort((a, b) => a.mentioned / a.answers - b.mentioned / b.answers || b.answers - a.answers)
  for (const p of quietest) {
    if (items.length >= CARD_SIZE) break
    take(p.topicId, '언급이 적은 항목')
  }

  return {
    weekStart: snapshot.weekStart,
    placeLabels: choice.places.map(shortPlaceLabel),
    whoLabels: choice.who.map((id) => WHO[id].label),
    answers: rows.reduce((s, r) => s + r.answersOk, 0),
    questions: rows.reduce((s, r) => s + r.questionCount, 0),
    items,
    whoWithoutItem,
  }
}

/** '아이와' · '아이·부모님과' */
function withWho(card: QuestionCard): string {
  return card.whoLabels.join('·') + (card.whoLabels.at(-1) === WHO.kid.label ? '와' : '과')
}

export function cardTitle(card: QuestionCard): string {
  return `${withWho(card)} ${card.placeLabels.join('·')} 가기 전`
}

/** 업체에 보내는 글 */
export function cardMessage(card: QuestionCard): string {
  const lines = card.items.map((i, n) => `${n + 1}. ${i.ask}`).join('\n')
  return `안녕하세요. 예약 전에 ${card.items.length}가지만 여쭤봅니다. ${withWho(card)} 함께 갑니다.\n\n${lines}\n\n번호마다 예, 아니요로만 답해 주셔도 됩니다. 감사합니다.`
}

/**
 * 질문 티켓의 항목 줄 옆에 붙는 GenRank.com 원문 링크 (v7.2).
 * 그 항목을 말하지 않은 답변이 가장 많은 질문이 있으면 그 질문 원문으로,
 * 없으면 그 항목이 속한 장소 유형의 카테고리 원문으로 간다.
 */
export function cardItemSource(
  item: Pick<CardItem, 'exampleSlug' | 'exampleText' | 'sourcePlaceType'>,
): { href: string; what: string; isQuestion: boolean } {
  if (item.exampleSlug) {
    return {
      href: genrankQuestionLink(item.exampleSlug),
      what: `“${item.exampleText ?? item.exampleSlug}” 질문`,
      isQuestion: true,
    }
  }
  const pt = placeTypeById(item.sourcePlaceType)
  return {
    href: genrankCategoryLink(pt?.categoryKey ?? ''),
    what: `${pt?.label ?? '장소'} 카테고리`,
    isQuestion: false,
  }
}

/** AI 답변에서 한 번도 언급되지 않은 항목의 수와 이름. 홈의 장소별 목록과 질문 카드의 유형 비교에 쓴다. */
export type SilentRow = { id: PlaceTypeId; label: string; silent: number; total: number; names: string[] }

export function silentTopics(snapshot: SafetyReportSnapshot): SilentRow[] {
  return PLACE_TYPES.flatMap((p) => {
    const row = snapshot.byPlaceType.find((r) => r.id === p.id)
    if (!row) return []
    const never = row.byTopic.filter((t) => t.assessed > 0 && t.absent === t.assessed)
    return [{
      id: p.id,
      label: shortPlaceLabel(p.id),
      silent: never.length,
      total: row.byTopic.length,
      names: never.map((t) => t.labelShort),
    }]
  })
}
