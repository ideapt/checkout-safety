import Link from 'next/link'
import { Icon } from './Icons'
import { weekLabel, weekRange, formatKoreanDate, type ErrorCopy } from '@/lib/format'
import type { MentionState } from '@/lib/safety-gap'

/* ---------------- Header ---------------- */

export function SiteHeader() {
  return (
    <header className="site-header no-print">
      <div className="wrap header-inner">
        <Link href="/" className="wordmark" aria-label="퇴실 전 체크 홈">
          <span className="wordmark-mark" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 21h14M7 21V4h8v17M15 3h4v18" />
              <path d="M2 12h4M3.2 10 5.2 12l-2 2" />
            </svg>
          </span>
          <span className="wordmark-text">퇴실 전 체크</span>
        </Link>
        <nav className="main-nav" aria-label="주요 메뉴">
          <Link href="/report">리포트</Link>
          <Link href="/guide">설명서</Link>
        </nav>
      </div>
    </header>
  )
}

/* ---------------- Footer ---------------- */

export function SiteFooter() {
  return (
    <footer className="site-footer no-print">
      <div className="wrap footer-inner">
        <div className="footer-brand">
          <p className="footer-title">퇴실 전 체크</p>
          <p className="footer-desc">
            예약 버튼을 누르기 직전, AI 추천 답변에서 빠진 안전·위생·대피 항목을 공공 기준과 대조해
            점검표로 남깁니다.
          </p>
        </div>
        <div className="footer-meta">
          <p>
            <strong>데이터 출처: GenRank.com</strong> (API v2 · 한국어 지수, 주간 측정)
          </p>
          <p className="muted">
            GenRank.com은 이 서비스의 운영사가 아니며, 이 서비스를 보증하지 않습니다. 공공 기준 요약은 원문
            법령·행동요령을 확인해야 하며 법적 판단을 대신하지 않습니다.
          </p>
          <p className="footer-links">
            <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">
              GenRank.com <Icon name="arrow-up-right" size={13} />
            </a>
            <a href="https://www.genrank.com/api/v2/docs.md" target="_blank" rel="noopener noreferrer">
              API v2 문서 <Icon name="arrow-up-right" size={13} />
            </a>
            <Link href="/night">하룻밤 자 보기</Link>
            <Link href="/alarm">경보 시험</Link>
            <Link href="/camp">캠핑장 등록정보</Link>
            <Link href="/guide">사용 설명서</Link>
            <Link href="/report">AI 안전 사각지대 리포트</Link>
            <Link href="/#standards">공공 기준</Link>
            <a href="/llms.txt">llms.txt</a>
          </p>
        </div>
      </div>
    </footer>
  )
}

/* ---------------- Preview banner ---------------- */

export function PreviewBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div className="preview-banner" role="note">
      <div className="preview-banner-head">
        <span className="stamp stamp-preview">예시 구조 프리뷰</span>
        <span className="preview-banner-kicker">GenRank.com API 키 미연결</span>
      </div>
      <p>
        지금 보이는 질문·답변·장소 이름은 <strong>화면 구조를 확인하기 위한 가상의 예시</strong>이며 실제
        GenRank.com 데이터가 아닙니다 · 장소는 모두 “예시 …”로 표시했습니다.
        {!compact && ' 서버에 GENRANK_API_KEY가 들어오면 이 배너가 사라지고 실제 측정 주와 AI 답변 원문으로 바뀝니다.'}
      </p>
    </div>
  )
}

/* ---------------- Source line (GenRank 연결 표기) ---------------- */

export function SourceLine({
  weekStart,
  href,
  hrefLabel = 'GenRank.com에서 보기',
  mode,
  generatedAt,
}: {
  weekStart?: string | null
  href: string
  hrefLabel?: string
  mode: 'live' | 'preview'
  generatedAt?: string | null
}) {
  return (
    <p className="source-line">
      {mode === 'live' ? (
        <>
          <span className="source-week">
            측정 주 <strong>{weekStart ? weekLabel(weekStart) : '확인 중'}</strong>
            {weekStart ? <span className="source-range"> ({weekRange(weekStart)})</span> : null}
          </span>
          <span className="dot-sep" aria-hidden="true">·</span>
          <span className="source-name">
            출처: <strong>GenRank.com</strong>
          </span>
        </>
      ) : (
        <>
          <span className="source-week">
            측정 주 <strong>예시 {weekLabel(weekStart)}</strong>
          </span>
          <span className="dot-sep" aria-hidden="true">·</span>
          <span className="source-name">
            예시 구조 프리뷰 (실제 데이터 아님) · 데이터 원천: <strong>GenRank.com</strong>
          </span>
        </>
      )}
      <span className="dot-sep" aria-hidden="true">·</span>
      <a className="source-link" href={href} target="_blank" rel="noopener noreferrer">
        {hrefLabel} <Icon name="arrow-up-right" size={13} />
      </a>
      {mode === 'live' && generatedAt ? (
        <>
          <span className="dot-sep" aria-hidden="true">·</span>
          <span className="source-gen">응답 생성 {formatKoreanDate(generatedAt.slice(0, 10))}</span>
        </>
      ) : null}
    </p>
  )
}

/* ---------------- Row source (v7.2 — 데이터 옆 GenRank.com 원문 링크) ---------------- */

/**
 * 데이터 한 줄(항목·수치) 바로 옆에 붙는 GenRank.com 원문 링크.
 * 그 수치를 만든 질문 또는 카테고리 페이지로 바로 간다.
 * short=true 는 좁은 칸(장소 카드·막대·항목 순위)용 「GenRank 원문 ↗」.
 */
export function RowSource({
  href,
  what,
  short = false,
  label,
  className,
}: {
  href: string
  /** 링크가 가리키는 원문 — 예: “애견 동반 숙소 추천해 줘” 질문, 숙소 카테고리 */
  what: string
  short?: boolean
  /** 화면에 보일 글자 (좁은 칸에서 「원문」처럼 더 짧게) — 생략하면 short 에 따라 자동 */
  label?: string
  className?: string
}) {
  return (
    <a
      className={`row-src${short ? ' is-short' : ''}${className ? ` ${className}` : ''}`}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={`GenRank.com 원문 — ${what}`}
      aria-label={`GenRank.com ${what} 원문 보기`}
    >
      {label ?? (short ? 'GenRank 원문' : 'GenRank.com 원문')} <Icon name="arrow-up-right" size={10} />
    </a>
  )
}

/* ---------------- Status notice ---------------- */

export function StatusNotice({ notice }: { notice: { tone: 'info' | 'warn' | 'error'; title: string; body: string; hint?: string } }) {
  return (
    <div className={`notice notice-${notice.tone}`} role={notice.tone === 'error' ? 'alert' : 'note'}>
      <div className="notice-icon">
        <Icon name={notice.tone === 'info' ? 'info' : 'alert'} size={20} />
      </div>
      <div>
        <p className="notice-title">{notice.title}</p>
        <p className="notice-body">{notice.body}</p>
        {notice.hint ? <p className="notice-hint">{notice.hint}</p> : null}
      </div>
    </div>
  )
}

export function ErrorPanel({ error, weekStart, genrankUrl }: { error: ErrorCopy; weekStart?: string | null; genrankUrl?: string }) {
  return (
    <div className="error-panel" role="alert">
      <p className="eyebrow eyebrow-accent">연결 상태</p>
      <h2 className="error-title">{error.title}</h2>
      <p className="error-body">{error.body}</p>
      <p className="error-hint">{error.hint}</p>
      {genrankUrl ? (
        <p className="error-links">
          <a href={genrankUrl} target="_blank" rel="noopener noreferrer">
            GenRank.com에서 이 페이지 찾아보기 <Icon name="arrow-up-right" size={13} />
          </a>
        </p>
      ) : null}
    </div>
  )
}

/* ---------------- State stamp ---------------- */

export function StateStamp({ state, count }: { state: MentionState; count?: { mentioned: number; total: number } }) {
  if (state === 'mentioned') {
    return (
      <span className="stamp stamp-ok">
        언급됨{count ? ` ${count.mentioned}/${count.total}` : ''}
      </span>
    )
  }
  if (state === 'negated') return <span className="stamp stamp-neg">부정 언급 · 확인 필요</span>
  if (state === 'absent') return <span className="stamp stamp-gap">미언급 · 직접 확인</span>
  return <span className="stamp stamp-none">답변 없음</span>
}

/* ---------------- Section heading ---------------- */

export function SectionHead({
  index,
  kicker,
  title,
  note,
}: {
  index?: string
  kicker?: string
  title: string
  note?: React.ReactNode
}) {
  return (
    <div className="section-head">
      <div className="section-head-top">
        {index ? <span className="section-index">{index}</span> : null}
        {kicker ? <span className="eyebrow">{kicker}</span> : null}
      </div>
      <h2 className="section-title">{title}</h2>
      {note ? <p className="section-note">{note}</p> : null}
    </div>
  )
}
