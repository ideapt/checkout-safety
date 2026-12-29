'use client'

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

/**
 * v7.3 — 긴 세로 스크롤을 줄이는 가로 탭.
 *
 * - 화면에서 한 패널만 보이고, 나머지 패널은 `hidden` 속성으로만 숨긴다.
 *   모든 문구·수치·GenRank.com 원문 링크는 DOM 에 그대로 남는다(검색·심사·스크린리더용).
 * - 접근성: role="tablist" / role="tab" / role="tabpanel", aria-selected, aria-controls,
 *   tabIndex 로이동(← → Home End), 키보드 포커스는 활성 탭에만 둔다.
 * - 서버 컴포넌트를 pane 으로 그대로 넘길 수 있다(children 은 RSC 페이로드로 전달).
 */
export type TabItem = {
  id: string
  label: string
  /** 탭 이름 아래 한 줄 개조식 설명 (예: '티켓 미리 보기') */
  hint?: string
  pane: ReactNode
}

export function Tabs({
  tabs,
  ariaLabel,
  defaultIndex = 0,
  className,
}: {
  tabs: TabItem[]
  ariaLabel: string
  defaultIndex?: number
  className?: string
}) {
  const baseId = useId().replace(/:/g, '')
  const [active, setActive] = useState(defaultIndex)
  const buttons = useRef<Array<HTMLButtonElement | null>>([])

  function select(i: number) {
    const n = tabs.length
    const next = ((i % n) + n) % n
    setActive(next)
    buttons.current[next]?.focus()
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      select(i + 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      select(i - 1)
    } else if (e.key === 'Home') {
      e.preventDefault()
      select(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      select(tabs.length - 1)
    }
  }

  return (
    <section className={`tabs${className ? ` ${className}` : ''}`} aria-label={ariaLabel}>
      <div className="tablist" role="tablist" aria-label={ariaLabel}>
        {tabs.map((t, i) => {
          const selected = active === i
          return (
            <button
              key={t.id}
              ref={(el) => {
                buttons.current[i] = el
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${t.id}`}
              aria-label={t.label}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${t.id}`}
              tabIndex={selected ? 0 : -1}
              className={`tab${selected ? ' is-active' : ''}`}
              onClick={() => setActive(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              <span className="tab-label">{t.label}</span>
              {t.hint ? <span className="tab-hint">{t.hint}</span> : null}
            </button>
          )
        })}
      </div>
      {tabs.map((t, i) => (
        <div
          key={t.id}
          role="tabpanel"
          id={`${baseId}-panel-${t.id}`}
          aria-labelledby={`${baseId}-tab-${t.id}`}
          hidden={active !== i}
          tabIndex={0}
          className="tabpanel"
        >
          {t.pane}
        </div>
      ))}
    </section>
  )
}
