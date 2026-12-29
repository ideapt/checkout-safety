/**
 * quick-check.ts — 「빠른 점검표」(/quick/{유형})의 순수 함수.
 *
 * 항목과 순서는 리포트 스냅샷(GenRank.com 답변 집계)에서 나온다.
 * AI가 가장 적게 말한 항목이 맨 위로 온다. 답은 '예/아니요' 둘뿐이고, 비워 둔 항목이 곧 물어볼 항목이다.
 */

import { TOPIC_BY_ID } from './safety-gap.ts'
import { placeTypeById } from './place-types.ts'
import { standardsForTopic } from './safety-standards.ts'
import type { SafetyReportSnapshot } from './safety-report.ts'

export type QuickAnswer = 'y' | 'n'
export type QuickAnswers = Record<string, QuickAnswer>

/** 항목 아래 ‘AI N/M 언급’을 누르면(또는 데스크톱에서 올리면) 보여 줄 짧은 공공 기준 */
export type QuickBasis = {
  title: string
  authority: string
  requirement: string
  sourceName: string
  url: string
}

export type QuickItem = {
  id: string
  /** 화면에 크게 보이는 이름 */
  label: string
  /** 업체에 그대로 보내는, 예/아니요로 답할 수 있는 질문 */
  ask: string
  /** '아니요'일 때 대신 할 수 있는 일 */
  tip: string
  /** 이 장소 유형의 AI 답변 수와, 그중 이 항목을 말한 답변 수 */
  answers: number
  mentioned: number
  /** 이 항목을 확인해야 하는 공공 기준 한 줄. 기준이 없으면 null */
  basis: QuickBasis | null
  /** 이 항목을 말하지 않은 답변이 가장 많은 실제 GenRank.com 질문 — 항목 카드 옆 원문 링크용 */
  exampleSlug: string | null
  exampleText: string | null
}

/** 기준 문장에서 첫 문장만 짧게 잘라 툴팁에 쓴다. 숫자 사이의 마침표(2026. 3. 1. 처럼)에서는 끊지 않는다. */
export function shortBasis(text: string, max = 120): string {
  let end = -1
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '.') continue
    const prev = i > 0 ? text[i - 1] : ''
    const next = i + 1 < text.length ? text[i + 1] : ''
    if (/\d/.test(prev)) continue
    if (next === '' || /\s/.test(next)) {
      end = i + 1
      break
    }
  }
  const first = (end > 0 ? text.slice(0, end) : text).trim()
  return first.length > max ? `${first.slice(0, max - 1).trimEnd()}…` : first
}

/** 항목별 [이름, 질문, '아니요'일 때 할 일] */
export const QUICK_COPY: Record<string, [string, string, string]> = {
  'fire-exit': ['막히지 않은 비상구', '비상구가 있고, 나가는 길이 막혀 있지 않나요?', '다른 곳을 먼저 알아보세요. 꼭 가야 한다면 출입문과 가까운 자리를 고르세요.'],
  'fire-equipment': ['소화기와 화재경보기', '가까운 곳에 소화기와 화재경보기가 있나요?', '불을 쓰는 곳에서 떨어진 자리를 고르고, 119에 알릴 주소를 적어 두세요.'],
  'evac-ladder': ['완강기', '객실에 완강기나 간이완강기가 있나요?', '비상계단과 가까운 낮은 층 객실을 요청하세요.'],
  earthquake: ['지진 대피 장소', '지진이 났을 때 대피할 넓은 장소를 안내해 주시나요?', '아래 국민재난안전포털에서 가까운 옥외대피장소를 찾아 두세요.'],
  hygiene: ['청소와 소독', '손님이 바뀔 때마다 청소와 소독을 하나요?', '도착해서 먼저 상태를 보고, 더러우면 교체나 환불을 요청하세요.'],
  'food-safety': ['위생등급과 원산지 표시', '위생등급을 받았고 원산지를 표시하나요?', '위생등급은 원하는 업소만 받습니다. 원산지 표시가 없으면 직원에게 물어보세요.'],
  allergy: ['알레르기 재료 안내', '음식에 든 알레르기 유발 재료를 알려 주실 수 있나요?', '알레르기가 있다면 그곳의 음식은 먹지 않는 것이 안전합니다.'],
  accessibility: ['계단 없는 길', '입구부터 안까지 휠체어나 유모차로 갈 수 있나요?', '1층 자리를 요청하고, 도와줄 직원이 있는지 물어보세요.'],
  parking: ['주차와 밤 출입', '주차할 수 있고, 밤에도 드나들 수 있나요?', '가까운 공영주차장을 미리 찾고, 밤 출입 방법을 받아 두세요.'],
  cctv: ['밤에 연락되는 사람', '밤이나 비상시에 바로 연락되는 직원이 있나요?', '비상 연락처를 미리 받고, 받지 못하면 다른 곳과 비교하세요.'],
  aed: ['응급 장비', '자동심장충격기(AED)나 구급함이 있나요?', '아래 링크나 119에서 가까운 AED 위치를 알아 두세요.'],
  'gas-electric': ['일산화탄소 경보기', '일산화탄소 경보기가 있고 환기가 되나요?', '휴대용 경보기를 챙기세요. 텐트 안에서는 불을 피우지 마세요.'],
  water: ['물놀이 안전요원', '물놀이 시설에 안전요원과 구명조끼가 있나요?', '아이만 물에 두지 말고, 몸에 맞는 구명조끼를 챙기세요.'],
  child: ['아이 추락 방지', '창문과 난간에 아이가 떨어지지 않게 막는 장치가 있나요?', '창문 옆 의자와 침대를 치우고 아이 곁을 지키세요.'],
  pet: ['반려동물 안전 규정', '목줄과 예방접종 같은 반려동물 안전 규정이 있나요?', '다른 동물과 떨어진 공간을 요청하고, 접종 기록을 챙기세요.'],
}

/** 장소 유형의 점검 항목. AI가 적게 말한 순서이며, 비율이 같으면 원래 항목 순서를 지킨다. */
export function quickItems(snapshot: SafetyReportSnapshot, placeTypeId: string): QuickItem[] {
  const place = placeTypeById(placeTypeId)
  const row = snapshot.byPlaceType.find((p) => p.id === placeTypeId)
  if (!place || !row) return []
  return place.topicIds
    .map((id) => {
      const stat = row.byTopic.find((t) => t.topicId === id)
      const copy = QUICK_COPY[id]
      const std = standardsForTopic(id)[0]
      const ex = row.topicExamples?.[id] ?? null
      return {
        id,
        label: copy?.[0] ?? TOPIC_BY_ID[id].label,
        ask: copy?.[1] ?? TOPIC_BY_ID[id].check,
        tip: copy?.[2] ?? '',
        answers: stat?.assessed ?? 0,
        mentioned: stat?.mentioned ?? 0,
        exampleSlug: ex?.slug ?? null,
        exampleText: ex?.text ?? null,
        basis: std
          ? {
              title: std.title,
              authority: std.authority,
              requirement: shortBasis(std.requirement),
              sourceName: std.sourceName,
              url: std.url,
            }
          : null,
      }
    })
    .sort((a, b) => a.mentioned / (a.answers || 1) - b.mentioned / (b.answers || 1))
}

export function unanswered(items: QuickItem[], answers: QuickAnswers): QuickItem[] {
  return items.filter((i) => !answers[i.id])
}

/** 처음에 크게 보여 주는 상위 항목 수. AI가 가장 적게 말한 항목이 앞에 온다. */
export const QUICK_TOP_COUNT = 3

/** 맨 처음 보여 줄 상위 항목(기본 3개) */
export function topItems(items: QuickItem[], n = QUICK_TOP_COUNT): QuickItem[] {
  return items.slice(0, Math.max(0, n))
}

/** 접혀 있는 나머지 항목(상위 3개 밖) */
export function restItems(items: QuickItem[], n = QUICK_TOP_COUNT): QuickItem[] {
  return items.slice(Math.max(0, n))
}

/** 접힌 나머지 항목 중 이미 답한 것이 있으면 펼쳐서 숨기지 않는다 */
export function hasAnsweredBeyondTop(items: QuickItem[], answers: QuickAnswers, n = QUICK_TOP_COUNT): boolean {
  return restItems(items, n).some((i) => Boolean(answers[i.id]))
}

/** 지금 화면에 보이는 범위의 항목 — 접혀 있으면 상위 3개만 */
export function scopedItems(items: QuickItem[], expanded: boolean, n = QUICK_TOP_COUNT): QuickItem[] {
  return expanded ? items : topItems(items, n)
}

/** 비워 둔 항목만 모은 문의 글. 물어볼 것이 없으면 빈 문자열 */
export function quickMessage(items: QuickItem[], answers: QuickAnswers, mode: 'text' | 'call'): string {
  const left = unanswered(items, answers)
  if (left.length === 0) return ''
  const lines = left.map((i, n) => `${n + 1}. ${i.ask}`).join('\n')
  return mode === 'call'
    ? `안녕하세요. 가기 전에 안전에 대해 ${left.length}가지만 여쭤볼게요.\n\n${lines}\n\n알려 주셔서 감사합니다.`
    : `안녕하세요. 이용 전에 안전을 확인하고 싶어 여쭤봅니다.\n\n${lines}\n\n번호마다 예, 아니요로만 답해 주셔도 됩니다. 감사합니다.`
}

/** 가족에게 보내는 결과 글 */
export function quickResult(items: QuickItem[], answers: QuickAnswers, placeLabel: string, url: string): string {
  const part = (title: string, list: QuickItem[], tip = false) =>
    list.length ? `\n\n[${title}]\n${list.map((i) => `- ${i.label}${tip ? `\n  → ${i.tip}` : ''}`).join('\n')}` : ''
  return (
    `${placeLabel} 안전 확인 결과` +
    part('아니요', items.filter((i) => answers[i.id] === 'n'), true) +
    part('아직 몰라요', unanswered(items, answers)) +
    part('예', items.filter((i) => answers[i.id] === 'y')) +
    `\n\n같은 점검표 열기: ${url}`
  )
}

/** 공유 주소에 담는 답. 예: 'fire-exit.y,aed.n' */
export function encodeAnswers(items: QuickItem[], answers: QuickAnswers): string {
  return items.filter((i) => answers[i.id]).map((i) => `${i.id}.${answers[i.id]}`).join(',')
}

export function decodeAnswers(items: QuickItem[], raw: string | null | undefined): QuickAnswers {
  const out: QuickAnswers = {}
  for (const part of (raw ?? '').split(',')) {
    const [id, v] = part.split('.')
    if ((v === 'y' || v === 'n') && items.some((i) => i.id === id)) out[id] = v
  }
  return out
}
