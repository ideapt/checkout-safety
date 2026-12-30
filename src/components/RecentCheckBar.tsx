'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { readRecent, recentProgressText, relativeTimeKo, type RecentCheck } from '@/lib/recent-check'
import { Icon } from './Icons'

/**
 * 홈(/)의 「최근 점검 이어 보기」 바.
 * 빠른 점검표·점검표에서 남긴 진행 상황(localStorage)이 있으면 그 자리로 이어 준다.
 * 그때와 측정 주가 다르면 새 측정이 들어왔다고 알린다.
 * show="active" 는 기록이 있을 때만, show="empty" 는 없을 때만 그린다(홈: 기록은 질문 위, 안내는 질문 아래).
 * 기록이 없어도 한 줄 안내를 남겨, 다음에 다시 열면 여기서 이어진다는 것을 보여 준다.
 */
export function RecentCheckBar({ currentWeek, show }: { currentWeek?: string; show?: 'active' | 'empty' }) {
  const [recent, setRecent] = useState<RecentCheck | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setRecent(readRecent())
    setReady(true)
  }, [])

  if (show === 'active' && !recent) return null
  if (show === 'empty' && recent) return null

  if (!ready) return <p className="recent-bar is-empty" aria-hidden="true">최근 점검 이어 보기</p>

  if (!recent) {
    return (
      <p className="recent-bar is-empty">
        <span className="recent-tag">최근 점검 이어 보기</span>
        <span className="recent-empty-text">이 브라우저에만 저장 · 언제든 이어서 점검</span>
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
        {recentProgressText(recent)} · {newWeek ? '새 측정 반영됨' : relativeTimeKo(recent.updatedAt)}
      </span>
      <span className="recent-go">
        이어서 <Icon name="arrow-right" size={14} />
      </span>
    </Link>
  )
}
