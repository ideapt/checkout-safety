'use client'

import { useId, useState } from 'react'
import { beep, unlockSound } from '@/lib/beep'
import { checkReply, followUpMessage, REPLY_LABEL, type ReplyAsk, type ReplyFinding } from '@/lib/reply-check'

/** '예'라고 답하면 경보음을 내는, 감지기를 물은 질문 */
const ALARM_IDS = ['camp-alarm', 'fire-equipment']

/**
 * 업체에서 온 답장을 붙여넣으면 물어본 질문과 하나씩 맞춰 본다.
 * 글은 서버로 보내지 않는다. 안전한지 판정하지 않고, 답장에 무엇이 적혔는지만 보여 준다.
 */
export function ReplyCheck({ asks }: { asks: ReplyAsk[] }) {
  const id = useId()
  const [text, setText] = useState('')
  const [result, setResult] = useState<ReplyFinding[] | null>(null)
  const [note, setNote] = useState('')
  const [manual, setManual] = useState(false)
  const follow = result ? followUpMessage(result) : ''

  function run() {
    setNote('')
    setManual(false)
    const next = text.trim() ? checkReply(text, asks) : null
    setResult(next)
    // 감지기가 있다는 답을 받으면 조용하던 경보가 울린다
    if (next?.some((f) => ALARM_IDS.includes(f.id) && f.state === 'yes')) {
      unlockSound()
      beep()
      setTimeout(beep, 170)
    }
    if (!text.trim()) setNote('받은 답장을 먼저 붙여넣어 주세요.')
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(follow)
      setNote('복사 완료 · 업체 대화창에 붙여넣으세요.')
    } catch {
      setManual(true)
      setNote('자동 복사가 막혀 있어요 · 아래 글을 길게 눌러 복사하세요.')
    }
  }

  const open = result?.filter((f) => f.state !== 'yes' && f.state !== 'no').length ?? 0

  return (
    <section className="reply" aria-labelledby={`${id}-t`}>
      <h2 className="home-sec" id={`${id}-t`}>답장이 왔나요?</h2>
      <label className="reply-hint" htmlFor={id}>
        업체 답장을 그대로 붙여넣으세요. 물어본 {asks.length}가지 중 답이 빠진 것을 찾아 드립니다.
      </label>
      <textarea
        id={id}
        className="reply-input"
        rows={4}
        value={text}
        placeholder="예: 1. 네 있어요 2. 소화기만 있습니다"
        onChange={(e) => {
          setText(e.target.value)
          setResult(null)
        }}
      />
      <button type="button" className="quick-btn quick-go" onClick={run}>
        답장 확인하기
      </button>
      <div aria-live="polite">
        {result ? (
          <>
            <p className="reply-sum">
              {open > 0 ? `${asks.length}가지 중 ${open}가지는 아직 답이 없거나 분명하지 않습니다.` : `${asks.length}가지 모두 답이 적혀 있습니다.`}
            </p>
            <ol className="reply-list">
              {result.map((f) => (
                <li key={f.id} data-state={f.state}>
                  <p className="reply-row">
                    <strong>{f.label}</strong> <span className="reply-state">{REPLY_LABEL[f.state]}</span>
                  </p>
                  {f.quotes.map((q) => (
                    <q key={q}>{q}</q>
                  ))}
                  {f.missing.length > 0 ? <p>{f.missing.join(', ')}에 대한 답은 없습니다.</p> : null}
                  {f.state === 'no' && f.tip ? (
                    <p>
                      <span className="label-badge">대신 할 일</span> {f.tip}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
            {follow ? (
              <>
                <p className="reply-follow">{follow}</p>
                <button type="button" className="quick-btn quick-go" onClick={copy}>
                  다시 물을 글 복사
                </button>
              </>
            ) : null}
          </>
        ) : null}
        <p className="card-note">{note}</p>
      </div>
      {manual ? <textarea className="quick-preview" readOnly rows={6} value={follow} aria-label="다시 물을 글" /> : null}
      <p className="card-hint">
        답장은 이 브라우저 안에서만 읽고 저장하지 않습니다 · 단어를 찾아 나눈 결과라 따옴표 안의 원래 문장을 함께 보세요 · 안전하다는 판정이 아닙니다.
      </p>
    </section>
  )
}
