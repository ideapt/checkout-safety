/**
 * camp-safety.ts — AI가 추천한 캠핑장(GenRank.com 순위)을 공공 등록정보와 이름으로 맞추는 순수 함수.
 *
 * 등록정보: 한국관광공사 「전국 야영장 등록 현황」 (src/data/camp-registry.json)
 * 이름이 하나로 정해질 때만 맞춘다. 둘 이상이면 고르지 않고 후보로 남긴다.
 * 원자료의 0 은 '없음'과 '미기재'를 구분하지 못하므로, 모두 0 이면 '등록된 개수 없음'으로만 읽는다.
 */

export type RegistryRow = [
  name: string, sido: string, sigungu: string, addr: string,
  indoorUnits: number, extinguishers: number, water: number, sand: number, alarms: number,
]

export type CampRegistry = {
  source: string
  sourceUrl: string
  asOf: string
  columns: string[]
  rows: RegistryRow[]
}

export type Camp = {
  name: string
  sido: string
  sigungu: string
  addr: string
  /** 글램핑·카라반 수. 화재감지기는 실내에서 자는 이런 시설에서 확인할 항목이다 */
  indoorUnits: number
  extinguishers: number
  water: number
  sand: number
  alarms: number
}

export function toCamp(r: RegistryRow): Camp {
  return {
    name: r[0], sido: r[1], sigungu: r[2], addr: r[3],
    indoorUnits: r[4], extinguishers: r[5], water: r[6], sand: r[7], alarms: r[8],
  }
}

/** 공백·기호·법인 표기를 뺀 이름 */
export function normName(name: string): string {
  return name
    .normalize('NFKC')
    .toLowerCase()
    .replace(/주식회사|\(주\)|㈜/g, '')
    .replace(/[^0-9a-z가-힣]/g, '')
}

const GENERIC = /(오토캠핑장|자동차야영장|캠핑장|야영장|캠핑파크|글램핑장|글램핑|카라반|오토캠핑|캠핑)$/

/** 끝에 붙은 '캠핑장·야영장·글램핑' 같은 일반 이름을 뗀다. 남는 글자가 두 자보다 짧으면 떼지 않는다 */
export function coreName(name: string): string {
  let s = normName(name).replace(/국립공원/g, '')
  for (;;) {
    const next = s.replace(GENERIC, '')
    if (next === s || next.length < 2) return s
    s = next
  }
}

/** '포천시' → '포천' */
const regionStem = (sigungu: string) => sigungu.replace(/(특별시|광역시|특별자치시|시|군|구)$/, '')

export type CampIndex = {
  camps: Camp[]
  byNorm: Map<string, Camp[]>
  byCore: Map<string, Camp[]>
  stems: Set<string>
}

function push(m: Map<string, Camp[]>, k: string, c: Camp) {
  const cur = m.get(k)
  if (cur) cur.push(c)
  else m.set(k, [c])
}

export function buildCampIndex(registry: Pick<CampRegistry, 'rows'>): CampIndex {
  const camps = registry.rows.map(toCamp)
  const byNorm = new Map<string, Camp[]>()
  const byCore = new Map<string, Camp[]>()
  const stems = new Set<string>()
  for (const c of camps) {
    push(byNorm, normName(c.name), c)
    push(byCore, coreName(c.name), c)
    const stem = regionStem(c.sigungu)
    if (stem.length >= 2) stems.add(stem)
  }
  return { camps, byNorm, byCore, stems }
}

const PARKS = new Set([
  '가야산', '경주', '계룡산', '내장산', '다도해해상', '덕유산', '무등산', '변산반도', '북한산', '설악산', '소백산', '속리산',
  '오대산', '월악산', '월출산', '주왕산', '지리산', '치악산', '태백산', '태안해안', '팔공산', '한려해상',
])

export type CampMatch =
  | { kind: 'exact' | 'close'; camp: Camp }
  | { kind: 'many'; candidates: Camp[] }
  | { kind: 'none' }

/**
 * GenRank.com 장소 이름 → 등록정보.
 * exact: 띄어쓰기·기호만 다르다. close: 지역 이름이나 '캠핑장' 같은 말이 붙고 빠진 정도로 다르다.
 */
export function matchCamp(index: CampIndex, name: string): CampMatch {
  const n = normName(name)
  const exact = index.byNorm.get(n) ?? []
  if (exact.length === 1) return { kind: 'exact', camp: exact[0] }
  if (exact.length > 1) return { kind: 'many', candidates: exact }

  const words = name.trim().split(/\s+/)
  const rest = words.slice(1).join(' ')
  // 첫 말이 시·군·구면(예: '포천 캠프다온') 그 지역 안에서만 찾는다
  const stem = words.length > 1 && index.stems.has(words[0]) ? words[0] : null
  // 첫 말이 국립공원이면(예: '지리산 소막골 야영장') 떼고 찾되, 전국에서 하나일 때만 맞춘다
  const park = words.length > 1 && PARKS.has(words[0].replace(/국립공원$/, '')) ? words[0].replace(/국립공원$/, '') : null
  const inRegion = (c: Camp) => !stem || regionStem(c.sigungu) === stem
  const pick = (found: Camp[]): CampMatch | null => {
    const hits = [...new Set(found)].filter(inRegion)
    if (hits.length === 1) return { kind: 'close', camp: hits[0] }
    return hits.length > 1 ? { kind: 'many', candidates: hits } : null
  }
  // 이름 전체가 같은 쪽을 먼저, 그다음 '캠핑장' 같은 말을 뗀 이름으로 본다
  if (stem || park) {
    const found = pick(index.byNorm.get(normName(rest)) ?? [])
    if (found) return found
  }
  const keys = [coreName(name)]
  if (stem || park) keys.push(coreName(rest))
  return (
    pick(
      keys
        // 지역 단서가 없는 짧은 이름은 다른 곳과 섞이기 쉬워 맞추지 않는다
        .filter((k) => k.length >= (stem ? 2 : 3))
        .flatMap((k) => index.byCore.get(k) ?? []),
    ) ?? { kind: 'none' }
  )
}

/** 이름 일부로 찾기. 앞에서부터 맞는 곳을 먼저 보여 준다 */
export function searchCamps(index: CampIndex, query: string, limit = 12): { total: number; camps: Camp[] } {
  const q = normName(query)
  if (q.length < 2) return { total: 0, camps: [] }
  const hits = index.camps.filter((c) => normName(c.name).includes(q) || normName(c.sigungu + c.name).includes(q))
  const rank = (c: Camp) => {
    const n = normName(c.name)
    return n === q ? 0 : n.startsWith(q) ? 1 : 2
  }
  return { total: hits.length, camps: hits.sort((a, b) => rank(a) - rank(b)).slice(0, limit) }
}

export type CampStatus = 'blank' | 'no-alarm' | 'listed'

/**
 * blank: 소화기·방화수·방화사·화재감지기가 모두 0 (없는지, 적지 않았는지 알 수 없다)
 * no-alarm: 글램핑·카라반이 있는데 화재감지기가 0
 * listed: 그 밖에 개수가 적힌 곳
 */
export function campStatus(c: Camp): CampStatus {
  if (c.extinguishers + c.water + c.sand + c.alarms === 0) return 'blank'
  if (c.indoorUnits > 0 && c.alarms === 0) return 'no-alarm'
  return 'listed'
}

export const STATUS_LABEL: Record<CampStatus, string> = {
  blank: '개수 확인 필요',
  'no-alarm': '감지기 확인 필요',
  listed: '개수 등록됨',
}

export type CampAsk = { id: string; label: string; ask: string; tip: string }

/** 등록된 숫자에 따라 달라지는, 업체에 물어볼 질문 */
export function campAsks(c: Camp): CampAsk[] {
  const asks: CampAsk[] = [
    {
      id: 'camp-ext',
      label: '가까운 소화기',
      tip: '불을 쓰는 곳에서 떨어진 자리를 고르고, 119에 알릴 주소를 적어 두세요.',
      ask:
        c.extinguishers > 0
          ? `공공 등록정보에 소화기 ${c.extinguishers.toLocaleString('ko-KR')}개로 나옵니다. 예약한 자리 가까이에도 소화기가 있나요?`
          : '공공 등록정보에 소화기 개수가 0으로 나옵니다. 예약한 자리 가까이에 소화기가 있나요?',
    },
  ]
  if (c.indoorUnits > 0) {
    asks.push({
      id: 'camp-alarm',
      label: '화재감지기와 일산화탄소 경보기',
      tip: '휴대용 경보기를 챙기고, 안에서는 난로나 화로를 켜지 마세요.',
      ask:
        c.alarms > 0
          ? `화재감지기는 ${c.alarms.toLocaleString('ko-KR')}개로 나옵니다. 글램핑이나 카라반 안마다 화재감지기와 일산화탄소 경보기가 있나요?`
          : '화재감지기 개수는 0으로 나옵니다. 글램핑이나 카라반 안에 화재감지기와 일산화탄소 경보기가 있나요?',
    })
  } else {
    asks.push({ id: 'camp-breaker', label: '누전차단기', ask: '텐트에서 쓰는 전기에 누전차단기가 있나요?', tip: '전기 제품을 줄이고, 비가 오면 전기를 쓰지 않는 쪽이 안전합니다.' })
  }
  asks.push({ id: 'cctv', label: '밤에 연락되는 사람', ask: '밤이나 비상시에 바로 연락되는 직원이 있나요?', tip: '비상 연락처를 미리 받고, 받지 못하면 다른 곳과 비교하세요.' })
  return asks
}

export function campMessage(c: Camp): string {
  const asks = campAsks(c)
  const lines = asks.map((a, i) => `${i + 1}. ${a.ask}`).join('\n')
  return `안녕하세요. ${c.name} 예약 전에 ${asks.length}가지만 여쭤봅니다.\n\n${lines}\n\n번호마다 예, 아니요로만 답해 주셔도 됩니다. 감사합니다.`
}

/** 전국 등록 야영장 전체에서 소화기 개수가 0으로 적힌 곳 */
export function registryBaseline(index: CampIndex) {
  return { total: index.camps.length, noExtinguisher: index.camps.filter((c) => c.extinguishers === 0).length }
}

export type RankedCamp = { rank: number | null; slug: string; name: string; match: CampMatch }

/** 순위 이름들을 한 번에 맞추고 센다. 비율의 분모는 이름이 하나로 맞은 곳만이다 */
export function auditCamps(index: CampIndex, ranked: { rank: number | null; slug: string; name: string }[]) {
  const rows: RankedCamp[] = ranked.map((r) => ({ ...r, match: matchCamp(index, r.name) }))
  // GenRank.com 에 이름만 다르게 두 번 오른 곳은 한 곳으로 센다
  const matched = new Set(rows.flatMap((r) => ('camp' in r.match ? [r.match.camp] : [])))
  const list = [...matched]
  const count = (s: CampStatus) => list.filter((c) => campStatus(c) === s).length
  return {
    rows,
    ranked: rows.length,
    matched: matched.size,
    unmatched: rows.filter((r) => !('camp' in r.match)).length,
    /** 등록된 소화기 개수가 0인 곳 (없는지 적지 않았는지는 알 수 없다) */
    noExtinguisher: list.filter((c) => c.extinguishers === 0).length,
    /** 글램핑·카라반이 있는 곳과, 그중 등록된 화재감지기가 0개인 곳 */
    indoor: list.filter((c) => c.indoorUnits > 0).length,
    indoorNoAlarm: list.filter((c) => c.indoorUnits > 0 && c.alarms === 0).length,
    blank: count('blank'),
    noAlarm: count('no-alarm'),
    listed: count('listed'),
  }
}

/** 주소로 고른 캠핑장. 같은 이름이 여럿이면 모두 돌려준다 */
export function findCamps(index: CampIndex, name: string, sigungu?: string): Camp[] {
  const all = index.byNorm.get(normName(name)) ?? []
  const here = sigungu ? all.filter((c) => c.sigungu === sigungu) : all
  return here.length > 0 ? here : all
}

export const campHref = (c: Camp) => `/camp?${new URLSearchParams({ camp: c.name, at: c.sigungu })}`
