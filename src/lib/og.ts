/**
 * og.ts — 페이지별 동적 공유 카드(1200×630 PNG, /api/og)의 주소·문구를 만드는 순수 함수.
 *
 * 각 라우트의 generateMetadata 는 이 함수로 og:image 주소를 만들고,
 * /api/og 라우트는 같은 파라미터를 parseOgCard() 로 읽어 카드를 그린다.
 * 페이지마다 kind·제목·실측 수치가 달라 공유 카드 내용도 페이지마다 다르다.
 */

export const OG_WIDTH = 1200
export const OG_HEIGHT = 630
export const OG_VERSION = '7'

export const OG_KINDS = ['home', 'quick', 'check', 'category', 'place', 'region', 'search', 'guide', 'report', 'card', 'camp', 'alarm', 'night'] as const
export type OgKind = (typeof OG_KINDS)[number]

export type OgCard = {
  kind: OgKind
  /** 제목 위 작은 주황 줄 — 예: '숙소 안전 점검표' */
  kicker: string
  /** 큰 제목 (최대 2줄) */
  title: string
  /** 오른쪽 큰 실측 숫자 — 예: '0.0%' · '8/11' */
  stat: string
  /** 숫자 아래 설명 — 예: '‘비상구’ 언급률 · 0/468' */
  statLabel: string
  /** 아래 보조 문장 */
  sub: string
  /** 오른쪽 위 배지 — 예: '매주 측정 · 2026-53주 실측' */
  badge: string
}

const DEFAULT_KICKER: Record<OgKind, string> = {
  home: '예약 전 10초 안전 점검',
  quick: '빠른 안전 점검표',
  check: '퇴실 전 점검표',
  category: '장소 유형별 안전 빈칸',
  place: '장소 점검',
  region: '지역별 안전 점검',
  search: '질문·장소 찾기',
  guide: '사용 설명서',
  report: 'AI 안전 사각지대 리포트',
  card: '예약 전 질문 카드',
  camp: 'AI 추천 캠핑장 등록정보',
  alarm: '경보 시험',
  night: '하룻밤 자 보기',
}

const DEFAULT_BADGE = '매주 측정 · GenRank.com'

/** 공백 정리 + 제어문자 제거 + 길이 제한. 길면 말줄임표로 자른다. */
export function clampOgText(value: unknown, max: number): string {
  if (typeof value !== 'string') return ''
  const cleaned = value
    .replace(/[\u0000-\u001f\u007f<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (cleaned.length <= max) return cleaned
  return `${cleaned.slice(0, Math.max(1, max - 1)).trimEnd()}…`
}

function isKind(value: string): value is OgKind {
  return (OG_KINDS as readonly string[]).includes(value)
}

/** 페이지가 넘기는 카드 → /api/og 상대 주소 */
export function ogImageUrl(card: Partial<OgCard> & { kind: OgKind; title: string }): string {
  const kind = isKind(card.kind) ? card.kind : 'home'
  const params = new URLSearchParams()
  params.set('k', kind)
  params.set('v', OG_VERSION)
  const kicker = clampOgText(card.kicker ?? '', 48)
  const title = clampOgText(card.title, 96)
  const stat = clampOgText(card.stat ?? '', 18)
  const statLabel = clampOgText(card.statLabel ?? '', 72)
  const sub = clampOgText(card.sub ?? '', 110)
  const badge = clampOgText(card.badge ?? '', 44)
  if (kicker) params.set('kk', kicker)
  params.set('t', title)
  if (stat) params.set('s', stat)
  if (statLabel) params.set('sl', statLabel)
  if (sub) params.set('d', sub)
  if (badge) params.set('b', badge)
  return `/api/og?${params.toString()}`
}

/** metadata.openGraph.images / twitter.images 에 넣는 항목 */
export function ogImageEntry(card: Partial<OgCard> & { kind: OgKind; title: string }) {
  const url = ogImageUrl(card)
  return {
    url,
    width: OG_WIDTH,
    height: OG_HEIGHT,
    alt: clampOgText(card.title, 96),
  }
}

/** /api/og 의 searchParams → 카드 (빠진 값은 kind 기본값으로 채운다) */
export function parseOgCard(searchParams: URLSearchParams): OgCard {
  const rawKind = searchParams.get('k') ?? 'home'
  const kind: OgKind = isKind(rawKind) ? rawKind : 'home'
  const title = clampOgText(searchParams.get('t'), 96) || '퇴실 전 체크'
  return {
    kind,
    kicker: clampOgText(searchParams.get('kk'), 48) || DEFAULT_KICKER[kind],
    title,
    stat: clampOgText(searchParams.get('s'), 18),
    statLabel: clampOgText(searchParams.get('sl'), 72),
    sub: clampOgText(searchParams.get('d'), 110),
    badge: clampOgText(searchParams.get('b'), 44) || DEFAULT_BADGE,
  }
}

/** 제목 길이에 따른 글자 크기 — 2줄 안에 들어오도록 */
export function ogTitleFontSize(title: string): number {
  const len = [...title].length
  if (len <= 14) return 84
  if (len <= 24) return 70
  if (len <= 40) return 58
  if (len <= 60) return 50
  return 44
}
