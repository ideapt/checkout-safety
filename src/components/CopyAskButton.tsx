'use client'

import { useState } from 'react'
import { writeRecent } from '@/lib/recent-check'

/** 홈 미리 보기의 질문을 그 자리에서 복사한다. 복사가 막힌 브라우저에서는 보낼 글을 펼쳐 보여 준다. */
export function CopyAskButton({
  message,
  title,
  path,
  total,
  weekStart,
}: {
  message: string
  title: string
  path: string
  total: number
  weekStart: string
}) {
  const [note, setNote] = useState('')
  const [manual, setManual] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(message)
      writeRecent({ kind: 'card', href: path, label: title, done: total, total, weekStart })
      setNote('복사 완료 · 업체 카톡이나 문자에 붙여넣으세요.')
    } catch {
      setManual(true)
      setNote('자동 복사가 막혀 있어요 · 아래 글을 길게 눌러 복사하세요.')
    }
  }

  return (
    <div className="ticket-copy">
      <button type="button" className="quick-btn quick-go" onClick={copy}>
        이 질문 {total}개 복사
      </button>
      <p className="card-note" role="status" aria-live="polite">
        {note}
      </p>
      {manual ? <textarea className="quick-preview" readOnly rows={8} value={message} aria-label="업체에 보낼 글" /> : null}
    </div>
  )
}
