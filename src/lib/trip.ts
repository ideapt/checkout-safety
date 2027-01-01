/**
 * trip.ts — 「이 여행, 세 번 다시 엽니다」의 순수 함수.
 * 출발일 하나를 이 브라우저에만 저장하고, 오늘이 어느 때인지에 맞춰 할 일을 하나 고른다.
 * 화면은 components/TripPlan.tsx, 검사는 tests/v78.test.ts.
 */
import { addDaysYmd, buildIcs, kstTime, parseYmdUtc } from './ics.ts'

export const TRIP_KEY = 'precheck:trip:v1'

export type TripStepId = 'before' | 'eve' | 'arrive'
export type Trip = { date: string; done: TripStepId[] }

export type TripStep = { id: TripStepId; when: string; todo: string; href: string; go: string }

export const TRIP_STEPS: TripStep[] = [
  { id: 'before', when: '예약 전', todo: '업체에 질문 3개 보내기', href: '/card?t=stay&w=kid', go: '질문 카드' },
  { id: 'eve', when: '출발 전날', todo: '답을 못 받은 항목 다시 묻기', href: '/quick/stay', go: '점검표' },
  { id: 'arrive', when: '도착한 날', todo: '베개 자리에서 경보음 들어 보기', href: '/alarm#listen', go: '경보음 듣기' },
]

export function parseTrip(raw: string | null | undefined): Trip | null {
  if (!raw) return null
  try {
    const d = JSON.parse(raw) as { date?: unknown; done?: unknown }
    if (typeof d?.date !== 'string' || !parseYmdUtc(d.date)) return null
    const ids = Array.isArray(d.done) ? d.done : []
    return { date: d.date, done: TRIP_STEPS.map((s) => s.id).filter((id) => ids.includes(id)) }
  } catch {
    return null
  }
}

/** 한국 날짜로 오늘 */
export function todayKst(now: Date = new Date()): string {
  return new Date(now.getTime() + 9 * 3_600_000).toISOString().slice(0, 10)
}

/** 출발까지 남은 날. 지났으면 음수 */
export function daysLeft(date: string, today: string): number {
  return Math.round((parseYmdUtc(date)!.getTime() - parseYmdUtc(today)!.getTime()) / 86_400_000)
}

export function dLabel(left: number): string {
  return left > 0 ? `D-${left}` : left === 0 ? '오늘 출발' : '다녀온 여행'
}

/**
 * 지금 할 일. 전날 이전에는 질문 보내기, 전날에는 다시 묻기, 출발한 날과 다음 날에는 경보음 듣기.
 * 그때의 일을 끝냈으면 다음 때를 알려 준다. 이틀이 지나면 여행이 끝난 것으로 본다.
 */
export function tripNow(trip: Trip, today: string): { state: 'do' | 'wait' | 'over'; step: TripStep | null } {
  const left = daysLeft(trip.date, today)
  if (left < -1) return { state: 'over', step: null }
  const at = left > 1 ? 0 : left === 1 ? 1 : 2
  if (!trip.done.includes(TRIP_STEPS[at].id)) return { state: 'do', step: TRIP_STEPS[at] }
  const next = TRIP_STEPS.slice(at + 1).find((s) => !trip.done.includes(s.id))
  return next ? { state: 'wait', step: next } : { state: 'over', step: null }
}

/** 출발 전날 저녁 8시와 도착한 날 저녁 7시, 알림 두 개가 든 캘린더 파일 */
export function buildTripIcs(date: string, origin: string, now?: Date): string {
  const [, eve, arrive] = TRIP_STEPS
  return buildIcs(
    [
      { step: eve, start: kstTime(addDaysYmd(date, -1), 20) },
      { step: arrive, start: kstTime(date, 19) },
    ].map(({ step, start }) => ({
      uid: `trip-${step.id}-${date}@checkout-safety.vercel.app`,
      start,
      summary: `${step.when}: ${step.todo}`,
      description: `${step.go}: ${origin}${step.href}\n데이터 출처: GenRank.com`,
      url: `${origin}${step.href}`,
    })),
    now,
  )
}
