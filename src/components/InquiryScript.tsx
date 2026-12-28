'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './Icons'
import { buildInquiryScript, type InquiryItem } from '@/lib/inquiry-script'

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
 * 「전화·문자 질문 스크립트」 — 체크하지 않은 ‘확인 필요’ 항목만 모아 정중한 문의 문장을 만들고
 * 한 번에 복사한다. 체크할수록 문장이 짧아진다.
 */
export function InquiryScript({ items, placeLabel }: { items: InquiryItem[]; placeLabel?: string | null }) {
  const [feedback, setFeedback] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const script = useMemo(() => buildInquiryScript({ items, placeLabel }), [items, placeLabel])

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  const onCopy = useCallback(async () => {
    const ok = await copyText(script.text)
    setFeedback(ok ? '문의 스크립트를 복사했습니다. 문자·톡톡에 붙여 넣거나 전화로 읽어 주세요.' : '복사에 실패했습니다. 문장을 길게 눌러 직접 복사해 주세요.')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setFeedback(null), 3600)
  }, [script.text])

  return (
    <section className="inquiry-card" aria-labelledby="inquiry-title">
      <p className="eyebrow">전화·문자 질문 스크립트</p>
      <h3 className="inquiry-title" id="inquiry-title">
        AI가 말하지 않은 항목만 모아 물어보세요
      </h3>
      {script.count > 0 ? (
        <>
          <p className="inquiry-sub">
            체크하지 않은 ‘확인 필요’ 항목 <strong>{script.count}개</strong>가 아래 문의 문장에 담깁니다. 위에서 항목을
            체크할수록 문장이 짧아집니다.
          </p>
          <p className="inquiry-text">{script.text}</p>
          <button type="button" className="btn btn-ghost btn-block" onClick={onCopy}>
            <Icon name="copy" size={16} /> 문의 스크립트 복사 ({script.count}개 항목)
          </button>
          <p className="checklist-feedback" role="status" aria-live="polite">
            {feedback ?? '복사해서 문자·카카오톡에 붙여 넣거나, 전화로 그대로 읽어 주세요.'}
          </p>
        </>
      ) : (
        <p className="inquiry-empty">확인 필요 항목을 모두 체크했습니다. 지금은 물어볼 질문이 없습니다.</p>
      )}
    </section>
  )
}
