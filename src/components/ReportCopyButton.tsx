'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Icon } from './Icons'

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // 아래 대체 경로
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

/**
 * 「리포트 요약 복사」 — 저널리스트·SNS 공유용 평문 요약을 클립보드로 복사한다.
 * text 는 서버 컴포넌트가 reportSummaryText(snapshot) 로 만들어 넘긴다.
 */
export function ReportCopyButton({ text, label = '리포트 요약 복사' }: { text: string; label?: string }) {
  const [feedback, setFeedback] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  const onClick = useCallback(async () => {
    const ok = await copyText(text)
    setFeedback(ok ? '리포트 요약을 복사했습니다. 기사·메신저에 그대로 붙여 넣으세요.' : '복사에 실패했습니다. 아래 요약에서 직접 선택해 복사해 주세요.')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setFeedback(null), 3600)
  }, [text])

  return (
    <div className="report-copy no-print">
      <button type="button" className="btn btn-primary" onClick={onClick}>
        <Icon name="copy" size={17} /> {label}
      </button>
      <p className="report-copy-feedback" role="status" aria-live="polite">
        {feedback ?? '핵심 수치·장소 유형별 사각지대·AI 서비스 순위·출처(GenRank.com)와 이 페이지 주소를 한 번에 복사합니다.'}
      </p>
    </div>
  )
}
