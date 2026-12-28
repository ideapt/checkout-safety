/**
 * inquiry-script.ts — 「전화·문자 질문 한 줄 스크립트」 생성기 (순수 함수).
 *
 * 점검표에서 AI 답변이 말하지 않았거나(미언급) 부정적으로만 말한(부정 언급) 항목만 골라,
 * 예약 전에 숙소·식당에 실제로 물어볼 수 있는 정중한 한국어 문의 문장으로 바꾼다.
 * 사용자가 체크한 항목(이미 확인한 것)은 호출자가 items 에서 빼고 넘긴다.
 */

import type { MentionState } from './safety-gap.ts'

export type InquiryItem = {
  id: string
  label: string
  state: MentionState
}

export type InquiryScript = {
  /** 복사할 문의 스크립트. 물어볼 항목이 없으면 빈 문자열 */
  text: string
  /** 스크립트에 담긴 항목 id (JSON 문자열과 동일) */
  topicIds: string[]
  count: number
}

/** 항목별로 "무엇을 물어볼지" — 점검표의 check 문구를 전화·문자용 의문문으로 다듬은 것 */
const ASK: Record<string, string> = {
  'fire-exit': '비상구와 피난 통로가 어디에 있고, 막힘 없이 열려 있는지',
  'fire-equipment': '가까운 곳에 소화기와 화재경보기가 비치되어 있는지',
  'evac-ladder': '객실 창가나 복도에 완강기(피난기구)가 있는지, 사용법 안내가 있는지',
  earthquake: '지진이 났을 때 대피할 가까운 옥외대피장소와 대피 경로가 어디인지',
  hygiene: '침구·욕실·식기의 청결과 소독·교체 주기가 어떻게 되는지',
  'food-safety': '음식점 위생등급(식품안심업소)과 원산지 표시, 조리·보관은 어떻게 하는지',
  allergy: '메뉴에 어떤 알레르기 유발물질이 들어가고, 빼 달라고 요청할 수 있는지',
  accessibility: '출입구 경사로·승강기·장애인 화장실(유모차 출입)이 있는지',
  parking: '주차 가능 대수와 높이 제한, 야간 출입 방법이 어떻게 되는지',
  cctv: 'CCTV와 비상벨이 어디에 있고, 야간 비상 연락처가 무엇인지',
  aed: '가까운 곳에 AED(자동심장충격기)나 구급함이 있는지',
  'gas-electric': '가스·전기 차단기 위치와 일산화탄소 경보기·환기 시설이 있는지',
  water: '물놀이 시설에 안전요원이 배치되어 있고 구명조끼를 빌릴 수 있는지',
  child: '창문·복층 난간에 안전문이 있는지, 아기 침대가 고정되어 있는지',
  pet: '반려동물 동반 규정과 목줄·입마개·예방접종 조건이 어떻게 되는지',
}

const CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '⑪', '⑫', '⑬', '⑭', '⑮']

/** 이 항목이 "AI가 말하지 않은 것"인가 */
export function isGapState(state: MentionState): boolean {
  return state === 'absent' || state === 'negated'
}

/**
 * 남은(체크하지 않은) 확인 필요 항목만으로 전화·문자용 문의 스크립트를 만든다.
 * - state 가 absent/negated 인 항목만 담는다 (mentioned·no_data 제외).
 * - 물어볼 항목이 없으면 count 0 · text ''.
 */
export function buildInquiryScript(input: {
  items: InquiryItem[]
  /** "OO"에 대한 문의라는 맥락을 닫는 말에 쓴다 (예: 숙소, 식당) — 없어도 된다 */
  placeLabel?: string | null
}): InquiryScript {
  const gaps = input.items.filter((i) => isGapState(i.state))
  if (gaps.length === 0) return { text: '', topicIds: [], count: 0 }

  const place = (input.placeLabel ?? '').trim()
  const parts: string[] = []
  parts.push(`안녕하세요, ${place ? `${place} ` : ''}예약 전에 확인하고 싶은 게 있어서 문의드립니다.`)

  if (gaps.length === 1) {
    const g = gaps[0]
    const ask = ASK[g.id] ?? g.label
    parts.push(`혹시 ${ask} 알려 주실 수 있을까요?`)
  } else {
    const lines = gaps.map((g, i) => {
      const num = CIRCLED[i] ?? `${i + 1}.`
      const ask = ASK[g.id] ?? g.label
      return `${num} ${g.label} — ${ask} 알려 주실 수 있을까요?`
    })
    parts.push(lines.join(' '))
  }
  parts.push('확인해 주시면 예약에 큰 도움이 될 것 같습니다. 감사합니다.')
  return { text: parts.join(' '), topicIds: gaps.map((g) => g.id), count: gaps.length }
}
