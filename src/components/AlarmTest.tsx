'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { alarmState, alarmSummary, drawUnit, type AlarmSite } from '@/lib/alarm-test'
import { beep, unlockSound } from '@/lib/beep'
import { NightStay, type Night } from './NightStay'

/** 캠핑장 하나를 지나는 시간(ms) */
const STEP = 650

/**
 * 경보 시험. 점 하나가 글램핑·카라반 한 동이다.
 * 점을 누르거나 버튼을 누르면 그 동에서 하룻밤을 보낸다(NightStay).
 * '모두 울리기'는 AI 추천 순위대로 지나가며, 감지기가 등록된 동만 켜지고 삐 소리가 난다.
 * 결과 문장은 시험 전에도 HTML에 있어, 자바스크립트나 소리 없이도 같은 내용을 읽을 수 있다.
 */
export function AlarmTest({ sites, compact = false }: { sites: AlarmSite[]; compact?: boolean }) {
  const sum = useMemo(() => alarmSummary(sites), [sites])
  /** -1: 시험 전, 0…n-1: 지나는 중, n: 끝 */
  const [at, setAt] = useState(-1)
  const [mute, setMute] = useState(false)
  const muted = useRef(false)
  const [night, setNight] = useState<Night | null>(null)
  const [turn, setTurn] = useState(0)
  /** 지금까지 보낸 밤. 새로 고치면 사라진다 */
  const [nights, setNights] = useState({ all: 0, rang: 0 })
  const count = useCallback((rang: boolean) => setNights((n) => ({ all: n.all + 1, rang: n.rang + Number(rang) })), [])
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), [])

  function visit(i: number) {
    setAt(i)
    if (i >= sites.length) return
    if (sites[i].rings > 0 && !muted.current) {
      beep()
      setTimeout(() => !muted.current && beep(), 170)
      navigator.vibrate?.(alarmState(sites[i]) === 'all' ? [90, 80, 90] : 60)
    }
    timer.current = setTimeout(() => visit(i + 1), STEP)
  }

  function start() {
    if (timer.current) clearTimeout(timer.current)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setAt(sites.length)
      return
    }
    unlockSound()
    visit(0)
  }

  function sleep(where: Night) {
    // 휴대폰 브라우저는 누른 그 순간에만 소리를 허락한다
    unlockSound()
    if (timer.current) clearTimeout(timer.current)
    if (at >= 0 && at < sites.length) setAt(-1)
    setTurn((t) => t + 1)
    setNight(where)
  }
  const draw = () => sleep(drawUnit(sites, Math.random()))

  /** 점은 작으므로, 누른 자리에서 가장 가까운 점을 고른다 */
  function pick(e: MouseEvent<HTMLDivElement>) {
    let best = Infinity
    let found: Night | null = null
    e.currentTarget.querySelectorAll('.alarm-site').forEach((group, i) =>
      group.querySelectorAll('i').forEach((dot, unit) => {
        const r = dot.getBoundingClientRect()
        const d = Math.hypot(r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY)
        if (d < best) {
          best = d
          found = { site: sites[i], unit }
        }
      }),
    )
    if (found) sleep(found)
  }

  function skip() {
    if (timer.current) clearTimeout(timer.current)
    setAt(sites.length)
  }

  const running = at >= 0 && at < sites.length
  const done = at >= sites.length
  const now = running ? sites[at] : null

  return (
    <div className={`alarm${compact ? ' is-compact' : ''}`} data-phase={running ? 'run' : done ? 'done' : 'ready'}>
      <div className="alarm-night">
        <div className="alarm-dots" onClick={pick} role="img" aria-label={`글램핑·카라반 ${sum.units}동 가운데 등록된 감지기로 울리는 ${sum.rings}동`}>
          {sites.map((s, i) => (
            <span key={s.slug} className={`alarm-site${i === at ? ' is-now' : ''}`}>
              {Array.from({ length: s.units }, (_, n) => (
                <i key={n} className={i > at ? undefined : n < s.rings ? 'is-on' : 'is-off'} />
              ))}
            </span>
          ))}
        </div>
        <p className="alarm-now">
          {now ? (
            <>
              <b>{now.name}</b> {now.rings === 0 ? '조용합니다' : `${now.units}동 중 ${now.rings}동`}
            </>
          ) : done ? (
            <>
              {sum.units}동 중 <b>{sum.rings}동</b>에서만 울렸습니다
            </>
          ) : (
            <>점 하나가 한 동 · 눌러서 골라 보세요</>
          )}
          <button
            type="button"
            className="alarm-mute"
            aria-pressed={mute}
            onClick={() => {
              muted.current = !mute
              setMute(!mute)
            }}
          >
            소리 {mute ? '켜기' : '끄기'}
          </button>
          {compact && done ? <Link href="/alarm">조용했던 {sum.silent}곳 보기</Link> : null}
        </p>
      </div>
      <div className="alarm-buttons">
        <button type="button" className="quick-btn quick-go alarm-go" onClick={draw}>
          하룻밤 자 보기
        </button>
        <button type="button" className="quick-btn alarm-all" onClick={running ? skip : start}>
          {running ? '바로 결과' : done ? '다시 울리기' : '모두 울리기'}
        </button>
      </div>
      <p className="sr-only" role="status">
        {done ? `시험이 끝났습니다. ${sum.units}동 중 ${sum.rings}동에서 울렸습니다.` : ''}
      </p>
      {night ? <NightStay key={turn} night={night} mute={mute} again={draw} onEnd={count} log={nights.all > 1 ? `지금까지 ${nights.all}박 중 ${nights.rang}박 울렸습니다.` : undefined} onClose={() => setNight(null)} /> : null}
    </div>
  )
}
