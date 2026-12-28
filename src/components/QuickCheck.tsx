'use client'

import { useEffect, useRef, useState } from 'react'
import { TopicIcon } from './Icons'
import {
  decodeAnswers, encodeAnswers, quickMessage, quickResult, unanswered,
  type QuickAnswer, type QuickAnswers, type QuickItem,
} from '@/lib/quick-check'

const KEY = 'precheck:quick:v1:'
const BIG_KEY = 'precheck:quick:big'

function load(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}
function store(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // 저장이 막힌 브라우저에서는 저장 없이 동작한다
  }
}

/** 빠른 점검표: 아는 것만 답하고, 비워 둔 항목은 아래 버튼 하나로 문의 글이 된다. */
export function QuickCheck({ placeId, placeLabel, items }: { placeId: string; placeLabel: string; items: QuickItem[] }) {
  const [answers, setAnswers] = useState<QuickAnswers>({})
  const [mode, setMode] = useState<'text' | 'call'>('text')
  const [big, setBig] = useState(false)
  const [note, setNote] = useState('')
  const [undo, setUndo] = useState<QuickAnswers | null>(null)
  const preview = useRef<HTMLTextAreaElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const shared = decodeAnswers(items, new URLSearchParams(window.location.search).get('a'))
    setAnswers(Object.keys(shared).length ? shared : decodeAnswers(items, load(KEY + placeId)))
    setBig(load(BIG_KEY) === '1')
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [items, placeId])

  function say(text: string, previous: QuickAnswers | null = null) {
    setNote(text)
    setUndo(previous)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setNote(''), 6000)
  }

  function update(next: QuickAnswers) {
    setAnswers(next)
    store(KEY + placeId, encodeAnswers(items, next))
    // 공유 링크로 연 뒤 답을 고치면 주소의 옛 답을 지운다
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname)
  }

  function pick(id: string, value: QuickAnswer) {
    const next = { ...answers }
    if (next[id] === value) delete next[id]
    else next[id] = value
    update(next)
  }

  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text)
      say(done)
    } catch {
      const el = preview.current
      if (el) {
        el.value = text
        el.scrollIntoView({ block: 'center' })
        el.focus()
        el.select()
      }
      say('미리보기 글을 길게 눌러 복사하세요.')
    }
  }

  const left = unanswered(items, answers).length
  const done = items.length - left
  const message = quickMessage(items, answers, mode)

  function copyResult() {
    const code = encodeAnswers(items, answers)
    const url = `${window.location.origin}/quick/${placeId}${code ? `?a=${code}` : ''}`
    copy(quickResult(items, answers, placeLabel, url), '결과를 복사했습니다. 가족 대화방에 붙여넣으세요.')
  }

  return (
    <div className={`quick${big ? ' is-big' : ''}`}>
      <div className="quick-progress">
        <p aria-live="polite">
          {items.length}개 중 <strong>{done}개</strong> 답했습니다. 모르면 비워 두세요.
        </p>
        <button
          type="button"
          className="quick-btn"
          aria-pressed={big}
          onClick={() => {
            store(BIG_KEY, big ? '0' : '1')
            setBig(!big)
          }}
        >
          글자 크게
        </button>
      </div>
      <div className="progress-track" aria-hidden="true">
        <span style={{ width: `${(done / items.length) * 100}%` }} />
      </div>

      <ol className="quick-list">
        {items.map((item) => {
          const a = answers[item.id]
          return (
            <li key={item.id}>
              <h2>
                <TopicIcon id={item.id} size={24} /> {item.label}
              </h2>
              <p>{item.ask}</p>
              <p className="quick-stat">
                AI 답변 {item.answers}건 중 이 항목을 말한 답변 <strong>{item.mentioned}건</strong>
              </p>
              <div className="quick-yn">
                <button type="button" className="quick-btn is-yes" aria-pressed={a === 'y'} aria-label={`${item.label}: 예`} onClick={() => pick(item.id, 'y')}>
                  {a === 'y' ? '✓ ' : ''}예
                </button>
                <button type="button" className="quick-btn is-no" aria-pressed={a === 'n'} aria-label={`${item.label}: 아니요`} onClick={() => pick(item.id, 'n')}>
                  {a === 'n' ? '✕ ' : ''}아니요
                </button>
              </div>
              {a === 'n' ? (
                <p className="quick-tip">
                  <strong>이렇게 하세요.</strong> {item.tip}
                </p>
              ) : null}
            </li>
          )
        })}
      </ol>

      {done > 0 ? (
        <button
          type="button"
          className="quick-btn quick-wide"
          onClick={() => {
            const before = answers
            update({})
            say('답을 모두 지웠습니다.', before)
          }}
        >
          답 모두 지우기
        </button>
      ) : null}

      <section aria-labelledby="quick-message">
        <h2 className="section-title" id="quick-message">업체에 보낼 글</h2>
        <div className="quick-yn">
          <button type="button" className="quick-btn is-mode" aria-pressed={mode === 'text'} onClick={() => setMode('text')}>
            문자·카톡용
          </button>
          <button type="button" className="quick-btn is-mode" aria-pressed={mode === 'call'} onClick={() => setMode('call')}>
            전화용
          </button>
        </div>
        <textarea
          ref={preview}
          className="quick-preview"
          readOnly
          rows={9}
          aria-label="문의 글 미리보기"
          value={message || '모든 항목에 답했습니다. 물어볼 것이 없습니다.'}
        />
        {left > 0 ? (
          <button type="button" className="quick-btn quick-wide" onClick={copyResult}>
            가족에게 보낼 결과 복사
          </button>
        ) : null}
      </section>

      <div className="quick-dock no-print">
        <div className="wrap">
          {note ? (
            <div className="quick-note" role="status">
              <span>{note}</span>
              {undo ? (
                <button
                  type="button"
                  className="quick-btn"
                  onClick={() => {
                    update(undo)
                    setNote('')
                  }}
                >
                  되돌리기
                </button>
              ) : null}
            </div>
          ) : null}
          <button
            type="button"
            className="quick-btn quick-go"
            onClick={() => (left > 0 ? copy(message, '복사했습니다. 카톡이나 문자에 붙여넣으세요.') : copyResult())}
          >
            {left > 0 ? `물어볼 글 복사 (${left}개)` : '가족에게 보낼 결과 복사'}
          </button>
        </div>
      </div>
    </div>
  )
}
