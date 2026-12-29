'use client'

import { useState } from 'react'
import { Icon } from './Icons'
import { writeRecent } from '@/lib/recent-check'

/** 질문 카드 보내기: 글 복사, 이미지 공유(안 되면 저장). 보낸 카드는 홈의 '이어 보기'에 남는다. */
export function CardActions({
  message,
  title,
  path,
  imagePath,
  total,
  weekStart,
}: {
  message: string
  title: string
  path: string
  imagePath: string
  total: number
  weekStart: string
}) {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [showImage, setShowImage] = useState(false)
  const [showText, setShowText] = useState(false)

  function remember() {
    writeRecent({ kind: 'card', href: path, label: title, done: total, total, weekStart })
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(message)
      remember()
      setNote('복사 완료 · 업체 카톡이나 문자에 붙여넣으세요.')
    } catch {
      setShowText(true)
      setNote('자동 복사가 막혀 있어요 · 아래 글을 길게 눌러 복사하세요.')
    }
  }

  async function shareImage() {
    setBusy(true)
    setNote('')
    try {
      const res = await fetch(imagePath)
      if (!res.ok) throw new Error(String(res.status))
      const blob = await res.blob()
      const file = new File([blob], 'question-card.png', { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title })
        setNote('')
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = file.name
        a.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1500)
        // 카카오톡 같은 앱 안 브라우저는 내려받기를 막기도 한다. 길게 눌러 저장할 그림을 함께 보여 준다
        setShowImage(true)
        setNote('이미지를 내려받습니다 · 저장되지 않으면 아래 그림을 길게 눌러 저장하세요.')
      }
      remember()
    } catch (e) {
      // 공유 창을 닫은 것은 오류가 아니다
      if (!(e instanceof DOMException && e.name === 'AbortError')) {
        setNote('이미지를 만들지 못했어요 · 글 복사를 쓰거나 잠시 뒤 다시 눌러 주세요.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card-actions">
      <button type="button" className="quick-btn quick-go" onClick={copyText}>
        업체에 보낼 글 복사
      </button>
      <button type="button" className="quick-btn" onClick={shareImage} disabled={busy}>
        <Icon name="download" size={18} /> {busy ? '이미지 만드는 중' : '가족에게 이미지로 보내기'}
      </button>
      <p className="card-note" role="status" aria-live="polite">
        {note}
      </p>
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="card-image" src={imagePath} alt={`${title} 질문 카드 이미지`} width={1080} height={1350} />
      ) : null}
      <details className="quick-fold" open={showText} onToggle={(e) => setShowText(e.currentTarget.open)}>
        <summary>보낼 글 미리 보기</summary>
        <div className="quick-fold-body">
          <textarea className="quick-preview" readOnly rows={9} value={message} aria-label="업체에 보낼 글" />
        </div>
      </details>
    </div>
  )
}
