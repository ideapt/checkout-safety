/**
 * format.ts — 날짜·측정 주·GenRank.com 딥링크·오류 안내 문구. 순수 함수만 둔다.
 */

const EDITION_PREFIX: Record<string, string> = { ko: 'ko-kr', en: 'en-us', ja: 'ja-jp' }

/** GenRank.com 에디션 경로(ko-kr 등) */
export function editionPrefix(lang = 'ko'): string {
  return EDITION_PREFIX[lang] ?? 'ko-kr'
}

/** 카테고리 페이지 딥링크: https://www.genrank.com/ko-kr/c/{key} */
export function genrankCategoryUrl(key: string, lang = 'ko'): string {
  return `https://www.genrank.com/${editionPrefix(lang)}/c/${encodeURIComponent(key)}`
}

/** 지역 카테고리 페이지 딥링크: /ko-kr/c/{key}/r/{region} */
export function genrankCategoryRegionUrl(key: string, regionSlug: string, lang = 'ko'): string {
  return `${genrankCategoryUrl(key, lang)}/r/${encodeURIComponent(regionSlug)}`
}

/** 질문 페이지 딥링크: https://www.genrank.com/ko-kr/q/{slug} */
export function genrankQuestionUrl(slug: string, lang = 'ko'): string {
  return `https://www.genrank.com/${editionPrefix(lang)}/q/${encodeURIComponent(slug)}`
}

/** 엔티티(장소·브랜드) 페이지 딥링크: /ko-kr/e/{slug} */
export function genrankEntityUrl(slug: string, lang = 'ko'): string {
  return `https://www.genrank.com/${editionPrefix(lang)}/e/${encodeURIComponent(slug)}`
}

function parseYmd(ymd: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd)
  if (!m) return null
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
}

function ymd(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
}

/**
 * GenRank.com 주차 번호. 주는 일요일 00:00 KST 에 시작한다.
 * 그 주에 속한 월요일(일요일 + 1일)의 ISO 주 번호를 쓴다.
 * 예: 2026-12-27(일) → 월요일 2026-12-28 → ISO 2026-W53 → "2026-53".
 *     2027-01-03(일) → 월요일 2027-01-04 → ISO 2027-W01 → "2027-01".
 */
export function weekNumber(weekStart: string): string | null {
  const d = parseYmd(weekStart)
  if (!d) return null
  // 일요일 시작 주 → 그 주의 월요일
  const monday = new Date(d)
  monday.setUTCDate(d.getUTCDate() + 1)
  // 그 주의 목요일이 속한 해가 ISO 주 연도다
  const thursday = new Date(monday)
  thursday.setUTCDate(monday.getUTCDate() + 3)
  const year = thursday.getUTCFullYear()
  const jan1 = new Date(Date.UTC(year, 0, 1))
  const week = Math.floor((thursday.getTime() - jan1.getTime()) / 86_400_000 / 7) + 1
  if (week < 1 || week > 53) return null
  return `${year}-${String(week).padStart(2, '0')}`
}

/** "2026-53주" */
export function weekLabel(weekStart?: string | null): string {
  if (!weekStart) return '측정 주 확인 중'
  const n = weekNumber(weekStart)
  return n ? `${n}주` : weekStart
}

/** 주의 첫날과 마지막 날: 2026-12-27 ~ 2027-01-02 */
export function weekRange(weekStart?: string | null): string | null {
  if (!weekStart) return null
  const d = parseYmd(weekStart)
  if (!d) return null
  const end = new Date(d)
  end.setUTCDate(end.getUTCDate() + 6)
  return `${weekStart} ~ ${ymd(end)}`
}

/** 2026-12-27 (일) */
export function formatKoreanDate(ymd?: string | null): string {
  if (!ymd) return ''
  const d = parseYmd(ymd.slice(0, 10))
  if (!d) return ymd
  const dow = ['일', '월', '화', '수', '목', '금', '토'][d.getUTCDay()]
  return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${dow})`
}

/** ISO 시각 → KST "12월 27일 14:05" */
export function formatMeasuredAt(iso?: string | null): string {
  if (!iso) return ''
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return iso
  const kst = new Date(t + 9 * 60 * 60 * 1000)
  return `${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일 ${String(kst.getUTCHours()).padStart(2, '0')}:${String(kst.getUTCMinutes()).padStart(2, '0')}`
}

export function percent(numerator: number, denominator: number): string {
  if (!denominator) return '—'
  return `${Math.round((numerator / denominator) * 100)}%`
}

/* ---------- 오류 안내 문구 ---------- */

export type ErrorCopyInput = {
  kind: string
  status?: number
  code?: string
  message?: string
  retryAfterSeconds?: number
}

export type ErrorCopy = {
  title: string
  body: string
  hint: string
}

export function errorCopy(err: ErrorCopyInput): ErrorCopy {
  switch (err.kind) {
    case 'NO_KEY':
      return {
        title: 'GenRank.com API 키가 아직 연결되지 않았습니다',
        body: '서버 환경변수 GENRANK_API_KEY 가 설정되면 이 화면은 실제 질문·답변·측정 주로 바로 바뀝니다. 지금 보이는 내용은 구조를 확인하기 위한 예시일 뿐 실제 데이터가 아닙니다.',
        hint: '운영: .env.local 에 GENRANK_API_KEY=grk_… 를 넣고 서버를 다시 시작하세요.',
      }
    case 'UNAUTHORIZED':
      return {
        title: 'API 키가 거부되었습니다 (401)',
        body: '키가 없거나, 폐기·교체·만료된 키입니다. GenRank.com/api-key 에서 발급한 키인지 확인해 주세요.',
        hint: '키를 바꾼 뒤 서버를 다시 시작하면 캐시 없이 새로 요청합니다.',
      }
    case 'FORBIDDEN':
      return {
        title: '이 경로를 읽을 수 없는 키입니다 (403)',
        body: '사이트에서 발급한 키는 읽기 경로만 호출할 수 있습니다.',
        hint: '요청 경로가 GET 읽기 경로인지 확인해 주세요.',
      }
    case 'NOT_FOUND':
      return {
        title: 'GenRank.com 지수에서 찾을 수 없습니다 (404)',
        body: '이 주소의 카테고리·질문·장소가 이 언어 지수에 없습니다. 슬러그가 바뀌었거나 통합되었을 수 있습니다.',
        hint: 'GenRank.com 에서 다시 검색해 정확한 주소를 확인하세요.',
      }
    case 'WEEK_NOT_MEASURED':
      return {
        title: '이 주의 측정 결과가 아직 없습니다',
        body: '요청한 측정 주에는 이 질문의 결과가 기록되지 않았습니다. 최신 주 결과는 week 없이 다시 요청하면 됩니다.',
        hint: '최신 측정 주로 다시 시도하세요.',
      }
    case 'VALIDATION':
      return {
        title: '요청 값을 확인해 주세요 (400)',
        body: err.message || '지역·질문 슬러그 형식이 올바르지 않습니다.',
        hint: '지역 슬러그는 /regions 목록에서 확인할 수 있습니다.',
      }
    case 'RATE_LIMITED':
      return {
        title: '분당 요청 한도에 닿았습니다 (429)',
        body: `잠시 뒤에 다시 요청해야 합니다.${err.retryAfterSeconds ? ` 약 ${err.retryAfterSeconds}초 뒤에 한도가 풀립니다.` : ''}`,
        hint: '이 응답은 캐시하지 않았습니다. 잠시 후 새로고침하세요.',
      }
    case 'QUOTA_EXCEEDED':
      return {
        title: '오늘 또는 이번 달 요청 한도를 다 썼습니다 (429)',
        body: `한도가 초기화될 때까지 새 데이터를 받을 수 없습니다.${err.retryAfterSeconds ? ` 약 ${Math.ceil(err.retryAfterSeconds / 60)}분 뒤에 초기화됩니다.` : ''}`,
        hint: '이미 받아 둔 측정 주의 캐시는 계속 보입니다.',
      }
    case 'UNAVAILABLE':
      return {
        title: 'GenRank.com 지수가 지금 응답하지 않습니다 (503)',
        body: '지수나 키 저장소가 제때 답하지 않았습니다. 잠시 뒤 다시 요청하면 됩니다.',
        hint: err.retryAfterSeconds ? `약 ${err.retryAfterSeconds}초 뒤에 다시 시도하세요.` : '잠시 뒤 새로고침하세요.',
      }
    case 'TIMEOUT':
      return {
        title: '응답 시간이 초과되었습니다',
        body: 'GenRank.com 이 제한 시간 안에 답하지 않았습니다. 캐시된 측정 주가 있으면 그것을 보여 줍니다.',
        hint: '잠시 뒤 새로고침하세요.',
      }
    case 'NETWORK':
      return {
        title: 'GenRank.com 에 연결하지 못했습니다',
        body: '서버에서 외부 네트워크 요청이 실패했습니다.',
        hint: '네트워크·방화벽 설정을 확인한 뒤 새로고침하세요.',
      }
    default:
      return {
        title: `GenRank.com 요청이 실패했습니다${err.status ? ` (${err.status})` : ''}`,
        body: err.message || '알 수 없는 오류입니다.',
        hint: '잠시 뒤 다시 시도하세요.',
      }
  }
}
