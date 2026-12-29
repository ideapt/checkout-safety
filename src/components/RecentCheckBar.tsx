'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { readRecent, recentProgressText, relativeTimeKo, type RecentCheck } from '@/lib/recent-check'
import { Icon } from './Icons'

/**
 * 홈(/)의 「최근 점검 이어 보기」 바.
 * 빠른 점검표·점검표에서 남긴 진행 상황(localStorage)이 있으면 그 자리로 이어 준다.
 * 그때와 측정 주가 다르면 새 측정이 들어왔다고 알린다.
 * 기록이 없어도 한 줄 안내를 남겨, 다음에 다시 열면 여기서 이어진다는 것을 보여 준다.
 */
export function RecentCheckBar({ currentWeek }: { currentWeek?: string }) {
  const [recent, setRecent] = useState<RecentCheck | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setRecent(readRecent())
    setReady(true)
  }, [])

  if (!ready) return <p className="recent-bar is-empty" aria-hidden="true">최근 점검 이어 보기</p>

  if (!recent) {
    return (
      <p className="recent-bar is-empty">
        <span className="recent-tag">최근 점검 이어 보기</span>
        <span className="recent-empty-text">답하다 멈춰도 여기서 이어집니다. 이 브라우저에만 저장됩니다.</span>
      </p>
    )
  }

  const newWeek = Boolean(currentWeek && recent.weekStart && recent.weekStart < currentWeek)

  return (
    <Link href={recent.href} className="recent-bar is-active" aria-label={`최근 점검 이어 보기: ${recent.label} ${recentProgressText(recent)}`}>
      <span className="recent-tag">
        <Icon name="clock" size={14} /> 최근 점검 이어 보기
      </span>
      <span className="recent-label">{recent.label}</span>
      <span className="recent-meta">
        {recentProgressText(recent)} · {newWeek ? '새 측정이 들어왔어요' : relativeTimeKo(recent.updatedAt)}
      </span>
      <span className="recent-go">
        이어서 <Icon name="arrow-right" size={14} />
      </span>
    </Link>
  )
}
