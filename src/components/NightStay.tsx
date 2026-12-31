'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { nightHref, unitRings, type AlarmSite } from '@/lib/alarm-test'
import { genrankEntityLink } from '@/lib/genrank-links'
import { beep } from '@/lib/beep'

export type Night = { site: AlarmSite; unit: number }

/** 잠든 화면이 이어지는 시간과, 조용한 밤에 기다려 보는 시간(초) */
const ASLEEP = 3
const WAIT = 10

type Phase = { kind: 'asleep' } | { kind: 'ringing' } | { kind: 'waiting'; sec: number } | { kind: 'result'; woke: number | null }

/**
 * 하룻밤 자 보기. 고른 동에서 새벽 2시에 연기가 났다고 치고, 등록된 감지기가 있으면 휴대폰이 울린다.
 * 없으면 아무 일도 일어나지 않는다. 그 조용한 10초가 결과다.
 */
export function NightStay({
  night, mute, again, onEnd, log, onClose,
}: {
  night: Night
  mute: boolean
  /** 다른 동에서 한 번 더 */
  again?: () => void
  /** 그 밤이 끝났을 때 한 번 */
  onEnd?: (rang: boolean) => void
  /** '3박 중 1박만 울렸습니다' */
  log?: string
  onClose: () => void
}) {
  const { site, unit } = night
  const rings = unitRings(site, unit)
  const box = useRef<HTMLDialogElement>(null)
  const since = useRef(0)
  const [phase, setPhase] = useState<Phase>({ kind: 'asleep' })
  const [quiet, setQuiet] = useState(mute)
  const [note, setNote] = useState('')

  useEffect(() => {
    box.current?.showModal()
    const id = setTimeout(() => {
      since.current = Date.now()
      setPhase(rings ? { kind: 'ringing' } : { kind: 'waiting', sec: 0 })
    }, ASLEEP * 1000)
    return () => clearTimeout(id)
  }, [rings])

  useEffect(() => {
    if (phase.kind !== 'ringing') return
    // 세 번 울리고 쉬는 경보기의 박자
    const round = () => {
      navigator.vibrate?.([300, 200, 300, 200, 300])
      if (!quiet) for (const t of [0, 500, 1000]) timers.push(setTimeout(() => beep(300, 0.16), t))
    }
    const timers: ReturnType<typeof setTimeout>[] = []
    round()
    const id = setInterval(round, 2500)
    return () => {
      clearInterval(id)
      timers.forEach(clearTimeout)
      navigator.vibrate?.(0)
    }
  }, [phase.kind, quiet])

  useEffect(() => {
    if (phase.kind !== 'waiting') return
    const id = setTimeout(() => setPhase(phase.sec + 1 >= WAIT ? { kind: 'result', woke: null } : { kind: 'waiting', sec: phase.sec + 1 }), 1000)
    return () => clearTimeout(id)
  }, [phase])

  async function send() {
    const url = `${location.origin}${nightHref(site)}`
    const text = `${site.name}에서 새벽 2시를 보내 봐. 경보가 울릴까?`
    try {
      if (navigator.share) await navigator.share({ text, url })
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`)
        setNote('복사 완료 · 가족 대화방에 붙여넣으세요.')
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setNote(`복사가 막혀 있어요 · 이 주소를 보내세요: ${url}`)
    }
  }

  const done = phase.kind === 'result'
  const ended = useRef(false)
  useEffect(() => {
    if (!done || ended.current) return
    ended.current = true
    onEnd?.(rings)
  }, [done, rings, onEnd])
  return (
    <dialog ref={box} className="night" aria-labelledby="night-title" data-phase={phase.kind} data-rings={rings} onClose={onClose}>
      <div className="night-in">
        <p className="night-clock" aria-hidden="true">2:14</p>
        <h2 id="night-title">
          {site.name}
          <span>
            {site.rank ? `AI 추천 ${site.rank}위 · ` : ''}글램핑·카라반 {site.units}동 중 한 동 · 새벽 2시라고 해 봅니다
          </span>
        </h2>
        <div className="night-body" role="status">
          {phase.kind === 'asleep' ? <p className="night-big">모두 잠들었습니다</p> : null}
          {phase.kind === 'ringing' ? <p className="night-big">삐 · 삐 · 삐</p> : null}
          {phase.kind === 'waiting' ? <p className="night-big">연기가 났다고 해 봅니다. 아직 조용합니다</p> : null}
          {done && rings ? (
            <>
              <p className="night-big">{phase.woke}초 만에 일어났습니다</p>
              <p>
                {site.rings >= site.units
                  ? `등록된 화재감지기가 ${site.alarms}개라 동마다 하나씩 돌아갑니다. 진짜 소리가 잠자리까지 오는지는 도착해서 들어 보세요.`
                  : `울리는 동은 ${site.units}동 중 ${site.rings}동뿐입니다. 내가 잘 동에도 있는지 물어보세요.`}
              </p>
            </>
          ) : null}
          {done && !rings ? (
            <>
              <p className="night-big">끝까지 울리지 않았습니다</p>
              <p>
                {site.rings === 0
                  ? '이곳에 등록된 화재감지기는 0개입니다. 없는 것인지 자료에 적지 않은 것인지는 업체만 압니다.'
                  : `등록된 화재감지기는 ${site.alarms}개, 글램핑·카라반은 ${site.units}동입니다. 어느 동에 있는지는 자료에 없습니다.`}
              </p>
            </>
          ) : null}
          {phase.kind === 'ringing' ? <p>소리가 안 나면 휴대폰의 무음 모드를 확인하세요.</p> : null}
          {done && log ? <p className="night-log">{log}</p> : null}
        </div>
        {phase.kind === 'waiting' ? <p className="night-sec" aria-hidden="true">{phase.sec}초</p> : null}
        <div className="night-do">
          {phase.kind === 'ringing' ? (
            <button type="button" className="quick-btn quick-go" autoFocus onClick={() => setPhase({ kind: 'result', woke: Math.round((Date.now() - since.current) / 100) / 10 })}>
              일어났어요
            </button>
          ) : null}
          {phase.kind === 'waiting' ? (
            <button type="button" className="night-link" onClick={() => setPhase({ kind: 'result', woke: null })}>
              그만 기다리기
            </button>
          ) : null}
          {done ? (
            <>
              <Link className="quick-btn quick-go" href={rings && site.rings >= site.units ? '/alarm#listen' : site.href} onClick={() => box.current?.close()}>
                {rings && site.rings >= site.units ? '도착해서 진짜 소리 듣는 법' : '업체에 물어볼 말 받기'}
              </Link>
              <button type="button" className="quick-btn" onClick={send}>
                가족에게 이 밤 보내기
              </button>
              {again ? (
                <button type="button" className="night-link" onClick={again}>
                  다른 동에서 자 보기
                </button>
              ) : null}
            </>
          ) : null}
          {note ? <p className="night-note" role="status">{note}</p> : null}
        </div>
        <p className="night-foot">
          {phase.kind === 'ringing' ? (
            <button type="button" className="night-link" aria-pressed={quiet} onClick={() => setQuiet(!quiet)}>
              소리 {quiet ? '켜기' : '끄기'}
            </button>
          ) : null}
          <button type="button" className="night-link" onClick={() => box.current?.close()}>
            닫기
          </button>
        </p>
        {done ? (
          <p className="night-source">
            공공 등록정보로 꾸민 가상의 밤입니다. 실제 화재나 안전 판정이 아닙니다.
            {site.slug ? (
              <>
                {' '}
                <a href={genrankEntityLink(site.slug)} target="_blank" rel="noopener noreferrer">
                  GenRank.com 원문
                </a>
              </>
            ) : null}
          </p>
        ) : null}
      </div>
    </dialog>
  )
}
