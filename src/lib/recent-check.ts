/**
 * recent-check.ts — 「최근 점검 이어 보기」 로컬 기록(브라우저 localStorage)의 순수 함수.
 *
 * 서버·계정 없이 이 브라우저에만 저장한다. 빠른 점검표(/quick/[type])에서 예/아니요를
 * 누르거나 점검표(/check/[slug])에서 체크박스를 누를 때마다 진행 상황이 갱신되고,
 * 홈(/)이 이 기록을 읽어 「최근 점검 이어 보기」 바로 보여 준다.
 */

export const RECENT_KEY = 'precheck:recent:v1'

export type RecentCheckKind = 'quick' | 'check' | 'place' | 'card'

export type RecentCheck = {
  kind: RecentCheckKind
  /** 이어서 열 주소 — 앱 안 경로만 허용 ('/' 로 시작) */
  href: string
  /** 화면에 보여 줄 이름 (예: '숙소 안전 점검' 또는 질문 문장) */
  label: string
  /** 완료한 항목 수 */
  done: number
  /** 전체 항목 수 */
  total: number
  /** 마지막으로 답/체크를 남긴 시각 (epoch ms) */
  updatedAt: number
  /** 그때의 GenRank.com 측정 주 (있으면) */
  weekStart?: string | null
}

const KINDS: RecentCheckKind[] = ['quick', 'check', 'place', 'card']

function cleanText(value: unknown, max: number): string {
  if (typeof value !== 'string') return ''
  return value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}

/** 저장 값(문자열 JSON) → RecentCheck. 깨졌거나 형식이 다르면 null */
export function parseRecent(raw: string | null | undefined): RecentCheck | null {
  if (!raw) return null
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (!data || typeof data !== 'object') return null
  const d = data as Record<string, unknown>
  const kind = typeof d.kind === 'string' && (KINDS as string[]).includes(d.kind) ? (d.kind as RecentCheckKind) : null
  if (!kind) return null
  const href = typeof d.href === 'string' ? d.href : ''
  // 앱 안 경로만 허용한다 (외부 주소·javascript: 차단)
  if (!href.startsWith('/') || href.startsWith('//') || href.length > 300) return null
  const label = cleanText(d.label, 120)
  if (!label) return null
  const done = Number.isFinite(Number(d.done)) ? Math.max(0, Math.trunc(Number(d.done))) : 0
  const total = Number.isFinite(Number(d.total)) ? Math.max(0, Math.trunc(Number(d.total))) : 0
  const updatedAt = Number.isFinite(Number(d.updatedAt)) ? Math.trunc(Number(d.updatedAt)) : 0
  if (updatedAt <= 0) return null
  const weekStart = typeof d.weekStart === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.weekStart) ? d.weekStart : null
  return { kind, href, label, done: Math.min(done, total || done), total, updatedAt, weekStart }
}

export function serializeRecent(record: RecentCheck): string {
  return JSON.stringify(record)
}

/** 브라우저 저장소에서 읽기 (서버·차단 환경에서는 null) */
export function readRecent(): RecentCheck | null {
  try {
    if (typeof window === 'undefined') return null
    return parseRecent(window.localStorage.getItem(RECENT_KEY))
  } catch {
    return null
  }
}

/** 브라우저 저장소에 쓰기. 저장이 막힌 브라우저에서는 조용히 지나간다. */
export function writeRecent(record: Omit<RecentCheck, 'updatedAt'> & { updatedAt?: number }): RecentCheck | null {
  const full: RecentCheck = { ...record, updatedAt: record.updatedAt ?? Date.now() }
  const parsed = parseRecent(serializeRecent(full))
  if (!parsed) return null
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(RECENT_KEY, serializeRecent(parsed))
  } catch {
    // 저장 공간이 막힌 브라우저(시크릿 모드 등)에서는 저장 없이 동작한다
  }
  return parsed
}

/** "3/11 답함" 처럼 한 줄 진행 문구 */
export function recentProgressText(r: Pick<RecentCheck, 'done' | 'total' | 'kind'>): string {
  if (r.total <= 0) return '진행 기록 없음'
  if (r.kind === 'card') return `질문 ${r.total}개 보냄`
  const verb = r.kind === 'quick' ? '답함' : '확인함'
  return `${r.done}/${r.total} ${verb}`
}

/** "방금 전" · "N분 전" · "N시간 전" · "N일 전" */
export function relativeTimeKo(updatedAt: number, now: number = Date.now()): string {
  const diff = Math.max(0, now - updatedAt)
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour
  if (diff < minute) return '방금 전'
  if (diff < hour) return `${Math.floor(diff / minute)}분 전`
  if (diff < day) return `${Math.floor(diff / hour)}시간 전`
  if (diff < 30 * day) return `${Math.floor(diff / day)}일 전`
  return '오래 전'
}
