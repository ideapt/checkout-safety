import 'server-only'
import { cacheGet, cacheKey, cacheSet, ttlFor, type CacheEntry } from './cache'
import type {
  CategoriesResponse,
  CategoryDetailResponse,
  CategoryQuestionsResponse,
  CategoryRankingsResponse,
  EntityOverviewResponse,
  EntitySearchResponse,
  ModelsResponse,
  QuestionResultsResponse,
  RegionsResponse,
  RunsResponse,
} from './genrank-types'

/**
 * genrank.ts — GenRank.com API v2 서버 전용 클라이언트.
 *
 * - API 키는 process.env.GENRANK_API_KEY 에서만 읽는다. 이 파일은 'server-only' 라서
 *   클라이언트 번들에 포함될 수 없고, 키를 화면·오류 메시지·로그에 남기지 않는다.
 * - 모든 실패는 예외 대신 Result 로 돌려주어 페이지가 정직한 안내를 그릴 수 있게 한다.
 * - 응답은 ETag + 주간 TTL 캐시(lib/cache.ts)를 거친다.
 */

export const GENRANK_BASE = 'https://www.genrank.com/api/v2'
export const GENRANK_DOCS = 'https://www.genrank.com/api/v2/docs.md'

export type GenrankLanguage = 'ko' | 'en' | 'ja'

export type GenrankErrorKind =
  | 'NO_KEY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'WEEK_NOT_MEASURED'
  | 'VALIDATION'
  | 'RATE_LIMITED'
  | 'QUOTA_EXCEEDED'
  | 'UNAVAILABLE'
  | 'TIMEOUT'
  | 'NETWORK'
  | 'UNKNOWN'

export type GenrankErrorInfo = {
  kind: GenrankErrorKind
  status?: number
  code?: string
  message: string
  retryAfterSeconds?: number
  docs?: string
}

export type QuotaSnapshot = {
  limitPerMinute?: number
  remainingMinute?: number
  dayLimit?: number
  dayRemaining?: number
  monthLimit?: number
  monthRemaining?: number
  updatedAt?: number
}

export type GenrankOk<T> = {
  ok: true
  data: T
  fromCache: boolean
  fetchedAt: number
  etag: string | null
  week: string | null
  stale: string | null
}

export type GenrankFail = { ok: false; error: GenrankErrorInfo }
export type GenrankResult<T> = GenrankOk<T> | GenrankFail

type RequestOptions = {
  /** true 면 캐시가 신선해도 다시 요청한다 */
  fresh?: boolean
  /** ETag 대신 새로 받는다(주가 바뀐 경우 등) */
  force?: boolean
}

const TIMEOUT_MS = Number(process.env.GENRANK_TIMEOUT_MS || 12_000)

export function hasGenrankKey(): boolean {
  const key = process.env.GENRANK_API_KEY
  return typeof key === 'string' && key.trim().startsWith('grk_')
}

export function apiLanguage(): GenrankLanguage {
  const lang = (process.env.GENRANK_LANGUAGE ?? 'ko').toLowerCase()
  return lang === 'en' || lang === 'ja' ? lang : 'ko'
}

let lastQuota: QuotaSnapshot = {}

/** 마지막으로 받은 응답 헤더의 한도·잔량(서버 진단용, 키는 담지 않는다) */
export function getQuotaSnapshot(): QuotaSnapshot {
  return { ...lastQuota }
}

function captureQuota(headers: Headers): void {
  const num = (name: string): number | undefined => {
    const v = headers.get(name)
    if (v === null) return undefined
    const n = Number(v)
    return Number.isFinite(n) ? n : undefined
  }
  const next: QuotaSnapshot = {
    limitPerMinute: num('x-ratelimit-limit') ?? lastQuota.limitPerMinute,
    remainingMinute: num('x-ratelimit-remaining') ?? lastQuota.remainingMinute,
    dayLimit: num('x-quota-limit') ?? lastQuota.dayLimit,
    dayRemaining: num('x-quota-remaining') ?? lastQuota.dayRemaining,
    monthLimit: num('x-quota-month-limit') ?? lastQuota.monthLimit,
    monthRemaining: num('x-quota-month-remaining') ?? lastQuota.monthRemaining,
    updatedAt: Date.now(),
  }
  lastQuota = next
}

function errorFromStatus(status: number, body: unknown, headers: Headers, fallback: string): GenrankErrorInfo {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const code = typeof b.code === 'string' ? b.code : undefined
  const message = typeof b.error === 'string' ? b.error : fallback
  const retryHeader = headers.get('retry-after')
  const retryAfterSeconds =
    typeof b.retry_after_seconds === 'number'
      ? b.retry_after_seconds
      : retryHeader !== null && Number.isFinite(Number(retryHeader))
        ? Number(retryHeader)
        : undefined

  let kind: GenrankErrorKind = 'UNKNOWN'
  if (status === 400) kind = code === 'UNKNOWN_REGION' ? 'VALIDATION' : 'VALIDATION'
  else if (status === 401) kind = 'UNAUTHORIZED'
  else if (status === 403) kind = 'FORBIDDEN'
  else if (status === 404) kind = code === 'WEEK_NOT_MEASURED' ? 'WEEK_NOT_MEASURED' : 'NOT_FOUND'
  else if (status === 429) kind = code === 'QUOTA_EXCEEDED' ? 'QUOTA_EXCEEDED' : 'RATE_LIMITED'
  else if (status === 503) kind = 'UNAVAILABLE'

  return {
    kind,
    status,
    code,
    message,
    retryAfterSeconds,
    docs: typeof b.docs === 'string' ? b.docs : undefined,
  }
}

function extractWeek(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null
  const d = data as Record<string, unknown>
  const direct = d.week_start ?? d.latest_week
  if (typeof direct === 'string') return direct
  const cat = d.category as Record<string, unknown> | undefined
  if (cat) {
    if (typeof cat.latest_week === 'string') return cat.latest_week
    const rollup = cat.rollup as Record<string, unknown> | undefined
    if (rollup && typeof rollup.latest_week === 'string') return rollup.latest_week
  }
  const rollup = d.rollup as Record<string, unknown> | undefined
  if (rollup && typeof rollup.latest_week === 'string') return rollup.latest_week
  return null
}

/**
 * GET 요청 한 건. 실패해도 throw 하지 않는다.
 */
export async function genrankGet<T>(
  pathname: string,
  params: Record<string, string | number | boolean | undefined | null> = {},
  options: RequestOptions = {},
): Promise<GenrankResult<T>> {
  if (!hasGenrankKey()) {
    return {
      ok: false,
      error: {
        kind: 'NO_KEY',
        message:
          'GENRANK_API_KEY 가 서버 환경변수에 설정되어 있지 않습니다. 키를 설정하면 실제 GenRank.com 데이터로 바로 연결됩니다.',
      },
    }
  }

  const language = apiLanguage()
  const query = new URLSearchParams()
  // /methodology 는 language 가 선택이지만 넣어도 된다. 모든 데이터 경로에 language 를 붙인다.
  query.set('language', language)
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue
    query.set(k, String(v))
  }
  const url = `${GENRANK_BASE}${pathname}?${query.toString()}`
  const key = cacheKey(['v2', pathname, query.toString()])
  const now = Date.now()
  const cached = await cacheGet(key)

  if (cached && !options.force && !options.fresh && cached.expiresAt > now) {
    return {
      ok: true,
      data: cached.data as T,
      fromCache: true,
      fetchedAt: cached.fetchedAt,
      etag: cached.etag,
      week: cached.week ?? extractWeek(cached.data),
      stale: null,
    }
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${(process.env.GENRANK_API_KEY || '').trim()}`,
    Accept: 'application/json',
    'User-Agent': 'checkout-safety/0.2 (GenRank API v2 client; server-side)',
  }
  if (cached?.etag && !options.force) headers['If-None-Match'] = cached.etag

  let response: Response
  try {
    response = await fetch(url, {
      method: 'GET',
      headers,
      cache: 'no-store',
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (err) {
    const name = (err as { name?: string })?.name
    const isTimeout = name === 'TimeoutError' || name === 'AbortError'
    return {
      ok: false,
      error: {
        kind: isTimeout ? 'TIMEOUT' : 'NETWORK',
        message: isTimeout
          ? `GenRank.com 응답이 ${Math.round(TIMEOUT_MS / 1000)}초 안에 오지 않았습니다.`
          : 'GenRank.com 에 연결하지 못했습니다. 서버의 네트워크 상태를 확인해 주세요.',
      },
    }
  }

  captureQuota(response.headers)

  if (response.status === 304 && cached) {
    const extended: CacheEntry = {
      ...cached,
      fetchedAt: now,
      expiresAt: now + ttlFor(pathname, now),
    }
    await cacheSet(key, extended)
    const staleHeader = response.headers.get('x-genrank-stale')
    return {
      ok: true,
      data: cached.data as T,
      fromCache: true,
      fetchedAt: now,
      etag: cached.etag,
      week: cached.week ?? extractWeek(cached.data),
      stale: staleHeader,
    }
  }

  let body: unknown = null
  const text = await response.text().catch(() => '')
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      body = null
    }
  }

  if (!response.ok) {
    return {
      ok: false,
      error: errorFromStatus(response.status, body, response.headers, `GenRank.com 이 HTTP ${response.status} 로 응답했습니다.`),
    }
  }

  const etag = response.headers.get('etag')
  const entry: CacheEntry = {
    etag,
    fetchedAt: now,
    expiresAt: now + ttlFor(pathname, now),
    week: extractWeek(body),
    data: body,
  }
  await cacheSet(key, entry)

  return {
    ok: true,
    data: body as T,
    fromCache: false,
    fetchedAt: now,
    etag,
    week: entry.week ?? null,
    stale: response.headers.get('x-genrank-stale'),
  }
}

/* ------------------------------------------------------------------ */
/* 이 앱이 쓰는 GenRank API v2 경로                                    */
/* ------------------------------------------------------------------ */

/** GET /categories — 카테고리 트리(평면 목록) */
export function getCategories(params: { q?: string; limit?: number } = {}) {
  return genrankGet<CategoriesResponse>('/categories', { q: params.q, limit: params.limit })
}

/** GET /categories/{key} — 카테고리 하나 + 최신 에디션 주 */
export function getCategory(key: string) {
  return genrankGet<CategoryDetailResponse>(`/categories/${encodeURIComponent(key)}`)
}

/** GET /categories/{key}/questions — 카테고리(하위 포함) 질문 목록, region_id 로 지역 한정 가능 */
export function getCategoryQuestions(key: string, params: { region?: string; limit?: number } = {}) {
  return genrankGet<CategoryQuestionsResponse>(`/categories/${encodeURIComponent(key)}/questions`, {
    region_id: params.region,
    limit: params.limit ?? 50,
  })
}

/** GET /categories/{key}/rankings — 한 에디션의 전국 순위(지역 미지원) */
export function getCategoryRankings(key: string, params: { limit?: number; week?: string } = {}) {
  return genrankGet<CategoryRankingsResponse>(`/categories/${encodeURIComponent(key)}/rankings`, {
    limit: params.limit ?? 20,
    week: params.week,
  })
}

/** GET /questions/{slug}/results — 질문 하나의 AI별 답변 원문·엔티티·인용 */
export function getQuestionResults(slug: string, params: { region?: string; week?: string } = {}) {
  return genrankGet<QuestionResultsResponse>(`/questions/${encodeURIComponent(slug)}/results`, {
    region_id: params.region,
    week: params.week,
  })
}

/** GET /questions/results — 여러 질문의 최신 결과(질문 수만큼 일일 한도 차감) */
export function getBulkQuestionResults(slugs: string[], params: { region?: string } = {}) {
  return genrankGet<{ meta: unknown; results: QuestionResultsResponse[]; missing: string[]; unchanged: string[] }>(
    '/questions/results',
    { slugs: slugs.join(','), region_id: params.region },
  )
}

/** GET /regions — 지역 목록과 (leaf, region) 쌍 */
export function getRegions() {
  return genrankGet<RegionsResponse>('/regions')
}

/** GET /entities/{id}/overview — 장소(엔티티) 한 번에 보기 */
export function getEntityOverview(idOrSlug: string, params: { region?: string } = {}) {
  return genrankGet<EntityOverviewResponse>(`/entities/${encodeURIComponent(idOrSlug)}/overview`, {
    region_id: params.region,
  })
}

/** GET /entities/search — 이름·별칭으로 장소 찾기 */
export function searchEntities(q: string, params: { limit?: number } = {}) {
  return genrankGet<EntitySearchResponse>('/entities/search', { q, limit: params.limit ?? 8 })
}

/** GET /runs — 주별 실행 상태(현재 주가 completed 인지 확인) */
export function getRuns(weeks = 4, scope: 'national' | 'regional' = 'national') {
  return genrankGet<RunsResponse>('/runs', { weeks, scope })
}

/** GET /models — 현재 패널(AI 서비스)과 가중치. 홈의 "AI n곳" 문구를 실측 패널 수에서 가져온다. */
export function getModels(scope: 'national' | 'regional' = 'national') {
  return genrankGet<ModelsResponse>('/models', { scope })
}

/** GET /methodology — 현재 방법론 버전 */
export function getMethodology() {
  return genrankGet<{ current?: { version?: string }; url?: string }>('/methodology')
}
