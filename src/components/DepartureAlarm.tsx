'use client'

import { useMemo, useState } from 'react'
import { Icon } from './Icons'
import { addDaysYmd, buildDepartureAlarmIcs, icsFileName } from '@/lib/ics'

/**
 * 출발 전날 안전 점검 알림 (.ics 1탭 다운로드).
 * 날짜를 고르면 브라우저 안에서만 캘린더 파일을 만들어 바로 내려받는다(로그인·서버 저장 없음).
 */
export function DepartureAlarm({
  label,
  pagePath,
  seed,
  compact = false,
}: {
  label: string
  pagePath: string
  seed: string
  /** 홈에서 쓰는 한 줄 모양 */
  compact?: boolean
}) {
  const [date, setDate] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [ok, setOk] = useState(false)

  // 오늘(한국 날짜) 이전은 고를 수 없다
  const today = useMemo(() => {
    const kst = new Date(Date.now() + 9 * 60 * 60 * 1000)
    return `${kst.getUTCFullYear()}-${String(kst.getUTCMonth() + 1).padStart(2, '0')}-${String(kst.getUTCDate()).padStart(2, '0')}`
  }, [])

  function onChange(value: string) {
    setDate(value)
    setNote(null)
    setOk(false)
  }

  function download() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setOk(false)
      setNote('출발일을 먼저 선택해 주세요.')
      return
    }
    try {
      const pageUrl = `${window.location.origin}${pagePath}`
      const ics = buildDepartureAlarmIcs({ departureDate: date, label, pageUrl, seed })
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = icsFileName(seed, date)
      a.rel = 'noopener'
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1500)
      setOk(true)
      setNote(`출발 전날(${addDaysYmd(date, -1)}) 저녁 8시 알림 · .ics 파일 저장 완료. 휴대폰 캘린더에서 열어 추가하세요.`)
    } catch {
      setOk(false)
      setNote('알림 파일을 만들지 못했습니다 · 날짜를 다시 확인해 주세요.')
    }
  }

  return (
    <section className={`alarm-box${compact ? ' is-compact' : ''}`} aria-labelledby="alarm-title">
      <div className="alarm-copy">
        <p className="alarm-title" id="alarm-title">
          <Icon name="calendar" size={17} /> 출발 전날 저녁 8시에 다시 알려 드릴까요?
        </p>
        {compact ? null : (
          <p className="alarm-desc">
            출발일을 고르면 이 페이지로 돌아오는 캘린더 알림(.ics)을 받습니다 · 로그인·앱 설치 불필요
          </p>
        )}
      </div>
      <div className="alarm-form">
        <label className="alarm-field">
          <span>출발일</span>
          <input
            type="date"
            name="departure-date"
            value={date}
            min={today}
            onChange={(e) => onChange(e.target.value)}
            aria-label="출발일"
          />
        </label>
        <button type="button" className="btn btn-primary alarm-btn" onClick={download}>
          <Icon name="download" size={17} /> 알림 받기
        </button>
      </div>
      <p className={`alarm-note${ok ? ' is-ok' : ''}`} role="status" aria-live="polite">
        {note ?? (compact ? '' : '받은 .ics 파일을 휴대폰 캘린더에서 열어 추가하세요.')}
      </p>
    </section>
  )
}
