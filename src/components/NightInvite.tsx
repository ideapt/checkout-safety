'use client'

import { useCallback, useState } from 'react'
import { drawUnit, type AlarmSite } from '@/lib/alarm-test'
import { unlockSound } from '@/lib/beep'
import { NightStay, type Night } from './NightStay'

/** 첫 화면의 하룻밤 자 보기. AI가 추천한 글램핑장 가운데 한 동을 뽑아 새벽 2시로 간다 */
export function NightInvite({ sites }: { sites: AlarmSite[] }) {
  const [night, setNight] = useState<Night | null>(null)
  const [turn, setTurn] = useState(0)
  const [nights, setNights] = useState({ all: 0, rang: 0 })
  const count = useCallback((rang: boolean) => setNights((n) => ({ all: n.all + 1, rang: n.rang + Number(rang) })), [])
  const draw = () => {
    // 휴대폰 브라우저는 누른 그 순간에만 소리를 허락한다
    unlockSound()
    setTurn((t) => t + 1)
    setNight(drawUnit(sites, Math.random()))
  }
  return (
    <>
      <button type="button" className="invite-go" onClick={draw}>
        <span className="invite-clock" aria-hidden="true">2:14</span>
        <span className="invite-text">
          <b>하룻밤 자 보기</b>
          <span>AI가 추천한 글램핑장, 경보가 울릴까요?</span>
        </span>
      </button>
      {night ? (
        <NightStay
          key={turn}
          night={night}
          mute={false}
          again={draw}
          onEnd={count}
          log={nights.all > 1 ? `지금까지 ${nights.all}박 중 ${nights.rang}박 울렸습니다.` : undefined}
          onClose={() => setNight(null)}
        />
      ) : null}
    </>
  )
}
