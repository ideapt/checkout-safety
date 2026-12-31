import 'server-only'
import registryJson from '@/data/camp-registry.json'
import savedJson from '@/data/camp-ranking-saved.json'
import { alarmSites } from './alarm-test'
import { auditCamps, buildCampIndex, type CampIndex, type CampRegistry } from './camp-safety'
import { getCategoryRankings, hasGenrankKey } from './genrank'

export const campRegistry = registryJson as unknown as CampRegistry

let index: CampIndex | null = null
export function campIndex(): CampIndex {
  index ??= buildCampIndex(campRegistry)
  return index
}

export const CAMP_CATEGORY = 'places-campsites'

export type CampRanking = {
  weekStart: string
  /** live: 방금 읽은 API 응답, saved: 저장해 둔 공개 순위 */
  source: 'live' | 'saved'
  rows: { rank: number | null; slug: string; name: string }[]
}

/** GenRank.com 캠핑장 순위 50곳. 키가 없거나 요청이 실패하면 저장해 둔 공개 순위를 측정 주와 함께 쓴다 */
export async function loadCampRanking(): Promise<CampRanking> {
  if (hasGenrankKey()) {
    const res = await getCategoryRankings(CAMP_CATEGORY, { limit: 50 })
    // 0건이면 '0곳 중 0곳'이 되므로 저장본으로 넘어간다
    if (res.ok && res.data.rankings?.length > 0) {
      return {
        source: 'live',
        weekStart: res.data.week_start,
        rows: res.data.rankings.map((r) => ({ rank: r.rank, slug: r.slug, name: r.name })),
      }
    }
  }
  return { source: 'saved', weekStart: savedJson.weekStart, rows: savedJson.rankings }
}

/** 경보 시험에 올릴 곳: 순위에 있고, 등록 이름이 맞고, 글램핑이나 카라반이 있는 캠핑장 */
export async function loadAlarmSites() {
  const ranking = await loadCampRanking()
  return { ...ranking, sites: alarmSites(auditCamps(campIndex(), ranking.rows).rows) }
}
