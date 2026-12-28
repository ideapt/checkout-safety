import 'server-only'
import { createHash } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'

/**
 * cache.ts — GenRank.com 응답을 위한 서버 캐시 계층.
 *
 * GenRank.com 한국어 지수는 일요일 00:00(KST)에 시작하는 주(week)마다 한 번 갱신된다.
 * 그래서 이 캐시는
 *   1) 응답의 ETag 를 보관해 다음 요청에 If-None-Match 로 보내고 304 를 받으면 저장본을 재사용하며,
 *   2) 주간 경계(다음 일요일 00:05 KST)가 지나면 만료시켜 새 주 에디션을 받게 하고,
 *   3) 서버리스처럼 파일시스템이 읽기 전용이어도 메모리 캐시만으로 동작한다.
 *
 * 디렉터리는 GENRANK_CACHE_DIR 로 바꿀 수 있다(기본 ./.genrank-cache, .gitignore 제외).
 */

export type CacheEntry = {
  etag: string | null
  fetchedAt: number
  expiresAt: number
  /** 응답이 속한 측정 주(있는 경우) — 주간 캐시 키·표시용 */
  week?: string | null
  data: unknown
}

const MEMORY_LIMIT = 400
const memory = new Map<string, CacheEntry>()

export function cacheDir(): string {
  return process.env.GENRANK_CACHE_DIR || path.join(process.cwd(), '.genrank-cache')
}

export function cacheKey(parts: Array<string | number | undefined | null>): string {
  return createHash('sha1').update(parts.join('|')).digest('hex')
}

function fileFor(key: string): string {
  return path.join(cacheDir(), `${key}.json`)
}

/** 다음 일요일 00:05 KST(일요일 00:00 주간 경계 직후)의 epoch ms */
export function nextWeekBoundary(now = Date.now()): number {
  // KST = UTC+9, 주의 시작은 일요일 00:00 KST
  const KST = 9 * 60 * 60 * 1000
  const kstNow = new Date(now + KST)
  const day = kstNow.getUTCDay() // 0 = Sunday
  const daysToNextSunday = ((7 - day) % 7) || 7
  const boundaryUtc =
    Date.UTC(kstNow.getUTCFullYear(), kstNow.getUTCMonth(), kstNow.getUTCDate() + daysToNextSunday, 0, 5, 0) - KST
  return boundaryUtc
}

/** 경로별 기본 TTL. /runs 는 60초(런 상태가 바뀌는 것을 빨리 보기 위해), 나머지는 6시간. */
export function ttlFor(pathname: string, now = Date.now()): number {
  const base = pathname === '/runs' ? 60_000 : 6 * 60 * 60 * 1000
  const boundary = nextWeekBoundary(now)
  const untilBoundary = Math.max(30_000, boundary - now)
  return Math.min(base, untilBoundary)
}

export async function cacheGet(key: string): Promise<CacheEntry | null> {
  const mem = memory.get(key)
  if (mem) return mem
  try {
    const raw = await fs.readFile(fileFor(key), 'utf8')
    const parsed = JSON.parse(raw) as CacheEntry
    if (parsed && typeof parsed === 'object' && 'data' in parsed) {
      remember(key, parsed)
      return parsed
    }
  } catch {
    // 캐시 없음 — 정상
  }
  return null
}

export async function cacheSet(key: string, entry: CacheEntry): Promise<void> {
  remember(key, entry)
  try {
    await fs.mkdir(cacheDir(), { recursive: true })
    await fs.writeFile(fileFor(key), JSON.stringify(entry), 'utf8')
  } catch {
    // 읽기 전용 환경(서버리스)에서는 메모리 캐시만 사용한다
  }
}

function remember(key: string, entry: CacheEntry): void {
  if (memory.has(key)) memory.delete(key)
  memory.set(key, entry)
  if (memory.size > MEMORY_LIMIT) {
    const oldest = memory.keys().next().value
    if (oldest) memory.delete(oldest)
  }
}

/** 테스트·관리용 */
export function clearMemoryCache(): void {
  memory.clear()
}
