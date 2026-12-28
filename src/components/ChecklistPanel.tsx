'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './Icons'
import { weekLabel, weekRange } from '@/lib/format'
import { isGapState } from '@/lib/inquiry-script'
import type { MentionState } from '@/lib/safety-gap'
import { writeRecent } from '@/lib/recent-check'
import { InquiryScript } from './InquiryScript'

export type ChecklistItem = {
  id: string
  label: string
  why: string
  check: string
  state: MentionState
  answersOk: number
  mentionedModels: number
  standardTitle: string
  standardAuthority: string
  standardUrl: string
}

type Props = {
  storageKey: string
  questionText: string
  weekStart: string | null
  mode: 'live' | 'preview'
  sourceUrl: string
  items: ChecklistItem[]
  /** 전화·문자 스크립트 문장에 쓰는 장소 유형 이름 (예: 숙소, 식당) */
  placeLabel?: string | null
}

type Stored = { checked: string[]; savedAt: number }

const STORAGE_PREFIX = 'precheck:v1:'
const SHARE_PARAM = 'c'

function readStored(key: string): Stored | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Stored
    if (!parsed || !Array.isArray(parsed.checked)) return null
    return parsed
  } catch {
    return null
  }
}

function writeStored(key: string, checked: string[]) {
  try {
    window.localStorage.setItem(
      STORAGE_PREFIX + key,
      JSON.stringify({ checked, savedAt: Date.now() } satisfies Stored),
    )
  } catch {
    // 저장 공간이 막힌 브라우저(시크릿 모드 등)에서는 저장 없이 동작한다
  }
}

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

function stateText(item: ChecklistItem): string {
  if (item.state === 'mentioned') return `AI 언급 ${item.mentionedModels}/${item.answersOk}`
  if (item.state === 'negated') return '부정 언급'
  if (item.state === 'absent') return '미언급'
  return '답변 없음'
}

export function ChecklistPanel({ storageKey, questionText, weekStart, mode, sourceUrl, items, placeLabel }: Props) {
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [loaded, setLoaded] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [fromShare, setFromShare] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const validIds = useMemo(() => new Set(items.map((i) => i.id)), [items])

  useEffect(() => {
    const url = new URL(window.location.href)
    const shared = url.searchParams.get(SHARE_PARAM)
    const sharedIds = shared
      ? shared
          .split(',')
          .map((s) => s.trim())
          .filter((id) => validIds.has(id))
      : null

    if (sharedIds && sharedIds.length > 0) {
      const next: Record<string, boolean> = {}
      for (const id of sharedIds) next[id] = true
      setChecked(next)
      setFromShare(true)
      // 공유 링크로 받은 상태도 이 기기에 남겨 둔다
      writeStored(storageKey, sharedIds)
    } else {
      const stored = readStored(storageKey)
      if (stored) {
        const next: Record<string, boolean> = {}
        for (const id of stored.checked) if (validIds.has(id)) next[id] = true
        setChecked(next)
      }
    }
    setLoaded(true)
  }, [storageKey, validIds])

  const checkedIds = useMemo(
    () => items.filter((i) => checked[i.id]).map((i) => i.id),
    [checked, items],
  )

  // 홈의 「최근 점검 이어 보기」가 읽는 로컬 기록 — 체크를 하나라도 남겼을 때만 갱신한다
  const rememberProgress = useCallback(
    (count: number) => {
      if (count <= 0 || typeof window === 'undefined') return
      const r = new URLSearchParams(window.location.search).get('r')
      const href = `${window.location.pathname}${r ? `?r=${encodeURIComponent(r)}` : ''}`
      writeRecent({
        kind: window.location.pathname.startsWith('/p/') ? 'place' : 'check',
        href,
        label: questionText,
        done: count,
        total: items.length,
        weekStart: weekStart ?? null,
      })
    },
    [items.length, questionText, weekStart],
  )

  useEffect(() => {
    if (!loaded) return
    rememberProgress(checkedIds.length)
  }, [checkedIds.length, loaded, rememberProgress])

  const toggle = useCallback(
    (id: string) => {
      setChecked((prev) => {
        const next = { ...prev }
        if (next[id]) delete next[id]
        else next[id] = true
        const ids = items.filter((i) => next[i.id]).map((i) => i.id)
        writeStored(storageKey, ids)
        return next
      })
      setFromShare(false)
    },
    [items, storageKey],
  )

  const flash = useCallback((msg: string) => {
    setFeedback(msg)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setFeedback(null), 3200)
  }, [])

  const shareUrl = useCallback(() => {
    const url = new URL(window.location.href)
    if (checkedIds.length > 0) url.searchParams.set(SHARE_PARAM, checkedIds.join(','))
    else url.searchParams.delete(SHARE_PARAM)
    return url.toString()
  }, [checkedIds])

  const onShare = useCallback(async () => {
    const ok = await copyText(shareUrl())
    flash(ok ? '공유 링크를 복사했습니다. 받은 사람은 같은 체크 상태로 열립니다.' : '복사에 실패했습니다. 주소창의 링크를 직접 복사해 주세요.')
  }, [flash, shareUrl])

  const summaryText = useCallback(() => {
    const gaps = items.filter((i) => i.state === 'absent' || i.state === 'negated')
    const done = items.filter((i) => checked[i.id])
    const todo = items.filter((i) => !checked[i.id])
    const lines: string[] = []
    lines.push(`[퇴실 전 체크] ${questionText}`)
    lines.push(
      mode === 'live'
        ? `측정 주 ${weekLabel(weekStart)}${weekStart ? ` (${weekRange(weekStart)})` : ''} · 출처: GenRank.com`
        : `측정 주 예시 ${weekLabel(weekStart)} · 예시 구조 프리뷰(실제 데이터 아님) · 원천: GenRank.com`,
    )
    lines.push(`출처: GenRank.com — ${sourceUrl}`)
    const page = new URL(window.location.href)
    page.search = ''
    page.hash = ''
    lines.push(`점검표: ${page.toString()}`)
    lines.push('')
    lines.push(`AI가 말하지 않은 항목 (${gaps.length}/${items.length})`)
    for (const g of gaps) lines.push(`  - ${g.label}`)
    lines.push('')
    lines.push(`직접 확인 완료 (${done.length}/${items.length})`)
    for (const i of items) lines.push(`  [${checked[i.id] ? 'x' : ' '}] ${i.label} — ${i.check}`)
    if (todo.length > 0 && done.length > 0) {
      lines.push('')
      lines.push(`남은 확인: ${todo.map((t) => t.label).join(', ')}`)
    }
    return lines.join('\n')
  }, [checked, items, mode, questionText, sourceUrl, weekStart])

  const onCopySummary = useCallback(async () => {
    const ok = await copyText(summaryText())
    flash(ok ? '요약 텍스트를 복사했습니다. 메모·메신저에 그대로 붙여 넣으세요.' : '복사에 실패했습니다.')
  }, [flash, summaryText])

  const onPrint = useCallback(() => {
    window.print()
  }, [])

  const onReset = useCallback(() => {
    setChecked({})
    writeStored(storageKey, [])
    setFromShare(false)
    flash('체크를 모두 지웠습니다.')
  }, [flash, storageKey])

  const doneCount = checkedIds.length
  const remainingGaps = useMemo(
    () =>
      items
        .filter((i) => isGapState(i.state) && !checked[i.id])
        .map((i) => ({ id: i.id, label: i.label, state: i.state })),
    [checked, items],
  )

  return (
    <section className="checklist-card" aria-labelledby="checklist-title">
      <header className="checklist-head">
        <p className="eyebrow">현장에서 확인할 것</p>
        <h2 id="checklist-title" className="checklist-title">
          퇴실 전 점검표
        </h2>
        <p className="checklist-sub">
          AI 답변이 말하지 않은 항목일수록 예약 전에 사람이 직접 확인해야 합니다. 체크 상태는 이 브라우저에
          저장됩니다.
        </p>
      </header>

      <div className="checklist-progress">
        <div className="progress-label">
          <span>
            확인 완료 <strong>{doneCount}</strong> / {items.length}
          </span>
          {fromShare ? <span className="progress-share">공유 링크에서 불러옴</span> : null}
        </div>
        <div className="progress-track" aria-hidden="true">
          <span style={{ width: items.length ? `${Math.round((doneCount / items.length) * 100)}%` : '0%' }} />
        </div>
      </div>

      <div className="print-only print-head">
        <p className="print-brand">퇴실 전 체크 · {questionText}</p>
        <p>
          {mode === 'live'
            ? `측정 주 ${weekLabel(weekStart)}${weekStart ? ` (${weekRange(weekStart)})` : ''} · 출처: GenRank.com`
            : `예시 구조 프리뷰(실제 데이터 아님) · 원천: GenRank.com`}
        </p>
        <p>{sourceUrl}</p>
      </div>

      <ul className="checklist-items">
        {items.map((item) => {
          const on = Boolean(checked[item.id])
          return (
            <li key={item.id} className={`checklist-item${on ? ' is-done' : ''}`}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                className="check-box"
                onClick={() => toggle(item.id)}
                aria-label={`${item.label} 확인 완료 표시`}
              >
                <span className="check-glyph" aria-hidden="true">
                  {on ? <Icon name="check" size={16} strokeWidth={2} /> : null}
                </span>
              </button>
              <div className="checklist-item-body">
                <button type="button" className="checklist-item-label" onClick={() => toggle(item.id)} tabIndex={-1}>
                  {item.label}
                </button>
                <p className="checklist-item-check">{item.check}</p>
                <p className="checklist-item-meta">
                  <span className={`meta-state meta-${item.state}`}>{stateText(item)}</span>
                  <span className="dot-sep" aria-hidden="true">·</span>
                  <span>{item.standardTitle}</span>
                </p>
              </div>
            </li>
          )
        })}
      </ul>

      <div className="checklist-actions no-print">
        <button type="button" className="btn btn-primary btn-block" onClick={onShare}>
          <Icon name="link" size={17} /> 공유 링크 복사
        </button>
        <div className="checklist-actions-row">
          <button type="button" className="btn btn-ghost" onClick={onCopySummary}>
            <Icon name="copy" size={16} /> 요약 복사
          </button>
          <button type="button" className="btn btn-ghost" onClick={onPrint}>
            <Icon name="print" size={16} /> 인쇄 / PDF
          </button>
        </div>
        <p className="checklist-feedback" role="status" aria-live="polite">
          {feedback ?? `남은 확인 ${items.length - doneCount}개 · 저장은 이 브라우저에만 됩니다`}
        </p>
        {doneCount > 0 ? (
          <button type="button" className="link-btn" onClick={onReset}>
            체크 모두 지우기
          </button>
        ) : null}
        <p className="checklist-source">
          데이터 출처:{' '}
          <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="genrank-inline">
            GenRank.com 원문 보기 <Icon name="arrow-up-right" size={11} />
          </a>
        </p>
      </div>

      <InquiryScript items={remainingGaps} placeLabel={placeLabel} />

      <footer className="checklist-foot print-only">
        <p>직접 확인 완료 {doneCount} / {items.length}</p>
        <p>이 점검표는 공공 기준과 AI 답변 언급 여부를 대조한 참고 자료이며, 실제 시설의 안전을 보증하지 않습니다.</p>
      </footer>

      {!loaded ? <span className="sr-only" aria-live="polite">저장한 체크 상태를 불러오는 중</span> : null}
    </section>
  )
}
