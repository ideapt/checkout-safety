'use client'

import { useEffect, useRef, useState } from 'react'
import { Icon, TopicIcon } from './Icons'
import { RowSource } from './ui'
import { TOPIC_BY_ID } from '@/lib/safety-gap'
import { genrankQuestionLink } from '@/lib/genrank-links'
import {
  decodeAnswers, encodeAnswers, hasAnsweredBeyondTop, quickMessage, quickResult, restItems, scopedItems,
  topItems, unanswered,
  type QuickAnswer, type QuickAnswers, type QuickItem,
} from '@/lib/quick-check'
import { writeRecent } from '@/lib/recent-check'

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

/**
 * v4 빠른 점검표: AI가 가장 적게 말한 상위 3개만 먼저 크게 보여 주고,
 * 나머지는 버튼 하나로 펼친다. 모르는 항목은 비워 두면 아래 주황 버튼이 문의 글로 복사한다.
 */
export function QuickCheck({
  placeId,
  placeLabel,
  items,
  sourceUrl,
  sourceName,
  weekStart,
}: {
  placeId: string
  placeLabel: string
  items: QuickItem[]
  /** 이 장소 유형의 GenRank.com 카테고리 원문 주소 */
  sourceUrl?: string
  sourceName?: string
  weekStart?: string | null
}) {
  const [answers, setAnswers] = useState<QuickAnswers>({})
  const [mode, setMode] = useState<'text' | 'call'>('text')
  const [big, setBig] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [openTip, setOpenTip] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [undo, setUndo] = useState<QuickAnswers | null>(null)
  const preview = useRef<HTMLTextAreaElement>(null)
  const previewFold = useRef<HTMLDetailsElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const shared = decodeAnswers(items, new URLSearchParams(window.location.search).get('a'))
    const next = Object.keys(shared).length ? shared : decodeAnswers(items, load(KEY + placeId))
    setAnswers(next)
    setBig(load(BIG_KEY) === '1')
    const answeredNow = items.length - unanswered(items, next).length
    if (answeredNow > 0) {
      writeRecent({
        kind: 'quick',
        href: `/quick/${placeId}`,
        label: `${placeLabel} 안전 점검`,
        done: answeredNow,
        total: items.length,
        weekStart: weekStart ?? null,
      })
    }
    // 공유 링크·저장된 답에 접힌 항목이 있으면 숨기지 않도록 펼친다
    if (hasAnsweredBeyondTop(items, next)) setExpanded(true)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [items, placeId, placeLabel, weekStart])

  function say(text: string, previous: QuickAnswers | null = null) {
    setNote(text)
    setUndo(previous)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setNote(''), 6000)
  }

  function update(next: QuickAnswers) {
    setAnswers(next)
    store(KEY + placeId, encodeAnswers(items, next))
    // 홈의 「최근 점검 이어 보기」가 읽는 로컬 기록 — 답을 하나라도 남겼을 때만 갱신한다
    const doneNow = items.length - unanswered(items, next).length
    if (doneNow > 0) {
      writeRecent({
        kind: 'quick',
        href: `/quick/${placeId}`,
        label: `${placeLabel} 안전 점검`,
        done: doneNow,
        total: items.length,
        weekStart: weekStart ?? null,
      })
    }
    // 공유 링크로 연 뒤 답을 고치면 주소의 옛 답을 지운다
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname)
  }

  function pick(id: string, value: QuickAnswer) {
    const next = { ...answers }
    if (next[id] === value) delete next[id]
    else next[id] = value
    setOpenTip(null)
    update(next)
  }

  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text)
      say(done)
    } catch {
      if (previewFold.current) previewFold.current.open = true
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

  const top = topItems(items)
  const rest = restItems(items)
  const shown = scopedItems(items, expanded)
  const left = unanswered(shown, answers).length
  const totalLeft = unanswered(items, answers).length
  const done = items.length - totalLeft
  const message = quickMessage(shown, answers, mode)
  const previewText =
    message ||
    (rest.length > 0 && !expanded && left === 0
      ? '보이는 항목에 모두 답했어요 · 나머지 항목은 위의 ‘나머지 보기’에서 펼쳐 확인하세요.'
      : '모든 항목에 답했습니다 · ‘가족에게 보낼 결과 복사’를 누르세요.')

  function copyResult() {
    const code = encodeAnswers(items, answers)
    const url = `${window.location.origin}/quick/${placeId}${code ? `?a=${code}` : ''}`
    copy(quickResult(items, answers, placeLabel, url), '결과를 복사했어요! 가족 대화방에 붙여넣기 →')
  }

  // 맨 아래 주황 버튼: 화면에 보이는 범위에서 비워 둔 질문을 복사하고, 다 답했으면 결과를 복사한다
  const copyLabel =
    left > 0
      ? mode === 'call'
        ? `전화용 질문 복사 (${left}개)`
        : `카톡·문자 질문 복사 (${left}개)`
      : '가족에게 보낼 결과 복사'

  function primaryCopy() {
    if (left > 0) {
      copy(message, mode === 'call' ? '복사했어요! 전화로 그대로 읽으세요.' : '복사했어요! 카톡에 붙여넣기 →')
    } else {
      copyResult()
    }
  }

  function renderItem(item: QuickItem) {
    const a = answers[item.id]
    // 항목 카드 옆 GenRank.com 원문 링크: 이 항목을 가장 많이 빠뜨린 질문, 없으면 이 장소 유형 카테고리
    const srcHref = item.exampleSlug ? genrankQuestionLink(item.exampleSlug) : (sourceUrl ?? 'https://www.genrank.com/ko-kr')
    const srcWhat = item.exampleSlug ? `“${item.exampleText ?? item.exampleSlug}” 질문` : `${placeLabel} 카테고리`
    return (
      <li key={item.id} className="quick-card" data-topic={item.id}>
        <h2 className="quick-ask">
          <span className="quick-icon">
            <TopicIcon id={item.id} size={22} />
          </span>
          <span className="quick-ask-text">{item.ask}</span>
        </h2>
        <div className="quick-basis">
          <button
            type="button"
            className="quick-badge quick-basis-trigger"
            aria-expanded={openTip === item.id}
            aria-controls={`quick-basis-${item.id}`}
            aria-label={`${TOPIC_BY_ID[item.id].label}: AI 언급 ${item.mentioned}/${item.answers} — 공공 기준 보기`}
            onClick={() => setOpenTip(openTip === item.id ? null : item.id)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpenTip(null)
            }}
          >
            <span>
              ‘{TOPIC_BY_ID[item.id].labelShort}’ 언급 AI {item.mentioned}/{item.answers}
            </span>
            <Icon name="info" size={14} />
          </button>
          {item.basis || sourceUrl ? (
            <div className="quick-basis-pop" id={`quick-basis-${item.id}`}>
              {item.basis ? (
                <>
                  <p className="quick-basis-title">{item.basis.title}</p>
                  <p className="quick-basis-req">{item.basis.requirement}</p>
                  <p className="quick-basis-authority">{item.basis.authority}</p>
                  <a className="quick-basis-src" href={item.basis.url} target="_blank" rel="noopener noreferrer">
                    {item.basis.sourceName} 원문 <Icon name="arrow-up-right" size={11} />
                  </a>
                </>
              ) : null}
              {sourceUrl ? (
                <a className="quick-basis-src quick-basis-genrank" href={sourceUrl} target="_blank" rel="noopener noreferrer">
                  출처: GenRank.com · {sourceName ?? placeLabel} 원문 보기 <Icon name="arrow-up-right" size={11} />
                </a>
              ) : null}
            </div>
          ) : null}
          <RowSource href={srcHref} what={srcWhat} />
        </div>
        <div className="quick-yn">
          <button
            type="button"
            className="quick-btn is-yes"
            aria-pressed={a === 'y'}
            aria-label={`${item.label}: 예`}
            onClick={() => pick(item.id, 'y')}
          >
            {a === 'y' ? '✓ ' : ''}예
          </button>
          <button
            type="button"
            className="quick-btn is-no"
            aria-pressed={a === 'n'}
            aria-label={`${item.label}: 아니요`}
            onClick={() => pick(item.id, 'n')}
          >
            {a === 'n' ? '✕ ' : ''}아니요
          </button>
        </div>
        {a === 'n' ? (
          <p className="quick-tip">
            <strong className="label-badge">대신 할 일</strong> {item.tip}
          </p>
        ) : null}
      </li>
    )
  }

  return (
    <div className={`quick${big ? ' is-big' : ''}`}>
      <div className="quick-top">
        <p className="quick-hint">모르는 항목은 비워 두고, 맨 아래 주황 버튼만 누르세요.</p>
        <button
          type="button"
          className="quick-big-toggle"
          aria-pressed={big}
          onClick={() => {
            store(BIG_KEY, big ? '0' : '1')
            setBig(!big)
          }}
        >
          글자 크게
        </button>
      </div>

      <ol className="quick-list">{top.map(renderItem)}</ol>

      {rest.length > 0 ? (
        <button
          type="button"
          className="quick-expand"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? `나머지 ${rest.length}개 항목 접기` : `나머지 ${rest.length}개 항목도 보기 (총 ${items.length}개)`}
        </button>
      ) : null}

      {expanded && rest.length > 0 ? <ol className="quick-list quick-list-rest">{rest.map(renderItem)}</ol> : null}

      {done > 0 ? (
        <div className="quick-reset">
          <span className="quick-done">
            {items.length}개 중 {done}개 답함
          </span>
          <button
            type="button"
            className="quick-text-btn"
            onClick={() => {
              const before = answers
              update({})
              say('답을 모두 지웠어요.', before)
            }}
          >
            답 모두 지우기
          </button>
        </div>
      ) : null}

      <details className="quick-fold" ref={previewFold}>
        <summary>문의 글 미리 보기 · 전화용 · 가족 공유</summary>
        <div className="quick-fold-body">
          <div className="quick-yn quick-modes">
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
            rows={8}
            aria-label="문의 글 미리보기"
            value={previewText}
          />
          <button type="button" className="quick-btn quick-wide" onClick={copyResult}>
            가족에게 보낼 결과 복사
          </button>
        </div>
      </details>

      <div className="quick-dock no-print">
        <div className="wrap">
          {note ? (
            <div className="quick-note" role="status">
              <span>{note}</span>
              {undo ? (
                <button
                  type="button"
                  className="quick-undo"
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
          <button type="button" className="quick-btn quick-go" onClick={primaryCopy}>
            {copyLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
