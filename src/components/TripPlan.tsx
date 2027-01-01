'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { icsFileName } from '@/lib/ics'
import { readRecent } from '@/lib/recent-check'
import { buildTripIcs, daysLeft, dLabel, parseTrip, todayKst, TRIP_KEY, TRIP_STEPS, tripNow, type Trip, type TripStep, type TripStepId } from '@/lib/trip'

const CHANGED = 'precheck:trip'

function save(trip: Trip | null) {
  try {
    if (trip) localStorage.setItem(TRIP_KEY, JSON.stringify(trip))
    else localStorage.removeItem(TRIP_KEY)
  } catch {
    // 저장이 막힌 브라우저에서는 이 화면에서만 쓴다
  }
  window.dispatchEvent(new CustomEvent(CHANGED, { detail: trip }))
}

/**
 * 출발일을 저장해 두면, 다시 열 때마다 그날 할 일이 맨 위에 나온다.
 * show="now" 는 질문 위의 한 줄(저장한 사람에게만), show="plan" 은 질문 아래의 세 단계.
 * 세 단계는 저장하기 전에도 첫 HTML에 들어 있다.
 */
export function TripPlan({ show }: { show: 'now' | 'plan' }) {
  const [trip, setTrip] = useState<Trip | null>(null)
  const [today, setToday] = useState('')
  const [note, setNote] = useState('')
  /** 쓰던 질문 카드나 점검표가 있으면 그 주소로 이어 준다 */
  const [mine, setMine] = useState<Partial<Record<TripStepId, string>>>({})
  const hrefOf = (s: TripStep) => mine[s.id] ?? s.href

  useEffect(() => {
    setToday(todayKst())
    const recent = readRecent()
    if (recent?.kind === 'card') setMine({ before: recent.href })
    if (recent?.kind === 'quick') setMine({ eve: recent.href })
    try {
      setTrip(parseTrip(localStorage.getItem(TRIP_KEY)))
    } catch {
      // 저장이 막힌 브라우저
    }
    const on = (e: Event) => setTrip((e as CustomEvent<Trip | null>).detail)
    window.addEventListener(CHANGED, on)
    return () => window.removeEventListener(CHANGED, on)
  }, [])

  const now = trip && today ? tripNow(trip, today) : null

  if (show === 'now') {
    if (!trip || !now) return null
    return (
      <p className="trip-now">
        <b>{dLabel(daysLeft(trip.date, today))}</b>
        {now.step ? (
          <>
            <span>{now.state === 'wait' ? `다음은 ${now.step.when}: ${now.step.todo}` : now.step.todo}</span>
            <Link href={hrefOf(now.step)}>{now.step.go}</Link>
          </>
        ) : (
          <>
            <span>다음 여행도 물어보고 떠나세요</span>
            <button type="button" onClick={() => save(null)}>새 날짜 넣기</button>
          </>
        )}
      </p>
    )
  }

  function pick(date: string) {
    setNote('')
    const next = parseTrip(JSON.stringify({ date, done: [] }))
    if (next) save(next)
  }
  function toggle(id: TripStepId) {
    if (!trip) return
    save({ ...trip, done: trip.done.includes(id) ? trip.done.filter((x) => x !== id) : [...trip.done, id] })
  }
  function calendar() {
    if (!trip) return
    const url = URL.createObjectURL(new Blob([buildTripIcs(trip.date, location.origin)], { type: 'text/calendar;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = icsFileName('trip', trip.date)
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
    setNote('캘린더 파일을 받았습니다. 열어서 추가하면 출발 전날 저녁 8시와 도착한 날 저녁 7시에 알려 드립니다.')
  }

  return (
    <section className="trip" aria-labelledby="trip-title">
      <h2 id="trip-title">이 여행, 세 번 다시 엽니다</h2>
      <ol>
        {TRIP_STEPS.map((s) => {
          const done = trip?.done.includes(s.id) ?? false
          return (
            <li key={s.id} data-now={now?.step?.id === s.id && now.state === 'do' ? '' : undefined} data-done={done ? '' : undefined}>
              <span className="trip-when">{s.when}</span>
              <Link href={hrefOf(s)}>{s.todo}</Link>
              {trip ? (
                <button type="button" aria-pressed={done} aria-label={`${s.todo} 끝냄`} onClick={() => toggle(s.id)}>
                  {done ? '끝냄' : '끝내기'}
                </button>
              ) : null}
            </li>
          )
        })}
      </ol>
      <div className="trip-date">
        <label>
          <span>출발일</span>
          <input type="date" value={trip?.date ?? ''} min={today || undefined} onChange={(e) => pick(e.target.value)} />
        </label>
        {trip ? (
          <button type="button" className="quick-btn" onClick={calendar}>
            캘린더에 넣기
          </button>
        ) : (
          <p>넣어 두면 열 때마다 그날 할 일이 맨 위에 나옵니다.</p>
        )}
      </div>
      <p className="trip-note" role="status">{note}</p>
    </section>
  )
}
