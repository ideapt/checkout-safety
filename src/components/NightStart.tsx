'use client'

import { useState } from 'react'
import type { AlarmSite } from '@/lib/alarm-test'
import { unlockSound } from '@/lib/beep'
import { NightStay, type Night } from './NightStay'

/** 캠핑장 한 곳에서 하룻밤 자 보기 버튼. 몇 번째 동에 묵을지는 누를 때마다 뽑는다 */
export function NightStart({ site, label = '여기서 하룻밤 자 보기' }: { site: AlarmSite; label?: string }) {
  const [night, setNight] = useState<Night | null>(null)
  const [turn, setTurn] = useState(0)
  const draw = () => {
    // 휴대폰 브라우저는 누른 그 순간에만 소리를 허락한다
    unlockSound()
    setTurn((t) => t + 1)
    setNight({ site, unit: Math.floor(Math.random() * site.units) })
  }
  return (
    <>
      <button type="button" className="quick-btn quick-go night-start" onClick={draw}>
        {label}
      </button>
      {night ? (
        <NightStay key={turn} night={night} mute={false} again={site.rings > 0 && site.rings < site.units ? draw : undefined} onClose={() => setNight(null)} />
      ) : null}
    </>
  )
}
