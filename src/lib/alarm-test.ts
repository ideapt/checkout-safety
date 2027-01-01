/**
 * alarm-test.ts — 「경보 시험」(/alarm)의 순수 함수.
 *
 * AI가 추천한 캠핑장(GenRank.com 순위) 가운데 글램핑·카라반이 있는 곳에서 지금 경보를 울린다면
 * 몇 동에서 소리가 날지, 공공 등록정보의 화재감지기 개수로 헤아린다.
 * 한 동에 하나씩 단다고 치고 센다. 개수 0은 '없음'일 수도 '적지 않음'일 수도 있다.
 */

import { campHref, type Camp, type RankedCamp } from './camp-safety.ts'

export type AlarmSite = {
  slug: string
  /** GenRank.com 순위에 오른 이름 */
  name: string
  rank: number | null
  sigungu: string
  /** 글램핑·카라반 동수 */
  units: number
  /** 등록된 화재감지기 개수 */
  alarms: number
  /** 한 동에 하나씩 달았을 때 소리가 나는 동수 */
  rings: number
  href: string
}

/** 등록된 캠핑장 한 곳을 경보 시험용으로. 순위 밖의 곳이면 rank 는 null */
export function siteOf(c: Camp, from?: { slug: string; name: string; rank: number | null }): AlarmSite {
  return {
    slug: from?.slug ?? '', name: from?.name ?? c.name, rank: from?.rank ?? null, sigungu: c.sigungu,
    units: c.indoorUnits, alarms: c.alarms, rings: Math.min(c.indoorUnits, c.alarms), href: campHref(c),
  }
}

/** 그 동(0부터)이 울리나. 화면의 켜진 점과 같은 규칙. 실제로 어느 동에 달렸는지는 자료에 없다 */
export const unitRings = (s: Pick<AlarmSite, 'rings'>, unit: number) => unit < s.rings

/** 전체 동에서 하나를 고르게 뽑는다. r 은 0 이상 1 미만 */
export function drawUnit(sites: AlarmSite[], r: number): { site: AlarmSite; unit: number } {
  let n = Math.floor(r * sites.reduce((a, s) => a + s.units, 0))
  for (const site of sites) {
    if (n < site.units) return { site, unit: n }
    n -= site.units
  }
  return { site: sites[sites.length - 1], unit: 0 }
}

/** 그 밤을 보내는 주소. 받은 사람은 결과를 모른 채 직접 겪는다 */
export const nightHref = (s: Pick<AlarmSite, 'href'>) => s.href.replace('/camp?', '/night?')

export type AlarmState = 'all' | 'some' | 'silent'

export function alarmState(s: Pick<AlarmSite, 'units' | 'rings'>): AlarmState {
  return s.rings === 0 ? 'silent' : s.rings >= s.units ? 'all' : 'some'
}

/** 순위 순서대로. 이름만 다르게 두 번 오른 곳은 앞 순위 하나만 남긴다 */
export function alarmSites(rows: RankedCamp[]): AlarmSite[] {
  const seen = new Set<Camp>()
  const out: AlarmSite[] = []
  for (const r of rows) {
    if (!('camp' in r.match)) continue
    const c = r.match.camp
    if (c.indoorUnits === 0 || seen.has(c)) continue
    seen.add(c)
    out.push(siteOf(c, r))
  }
  return out
}

export function alarmSummary(sites: Pick<AlarmSite, 'units' | 'rings'>[]) {
  const n = (s: AlarmState) => sites.filter((x) => alarmState(x) === s).length
  return {
    sites: sites.length,
    all: n('all'),
    some: n('some'),
    silent: n('silent'),
    units: sites.reduce((a, s) => a + s.units, 0),
    rings: sites.reduce((a, s) => a + s.rings, 0),
  }
}

/** 전국 등록 야영장 전체에 같은 셈을 한 값 */
export function nationwideAlarm(camps: Camp[]) {
  return alarmSummary(camps.filter((c) => c.indoorUnits > 0).map((c) => ({ units: c.indoorUnits, rings: Math.min(c.indoorUnits, c.alarms) })))
}

/* ------------------------------------------------------------------ */
/* 도착해서: 휴대폰 마이크로 실제 경보음 듣기                          */
/* ------------------------------------------------------------------ */

/** 삐 소리를 내는 경보기의 음 높이를 넉넉히 잡은 범위(Hz) */
export const TONE_MIN = 2000
export const TONE_MAX = 4500
/** 주변 소리(범위의 가운데 값)보다 이만큼 커야 한 음이 또렷하다고 본다(dB) */
const PROMINENCE = 25
const FLOOR = -75
/** 다른 높이의 소리보다 이만큼 커야 그 음 하나만 난다고 본다(dB) */
const ALONE = 12

/**
 * 한순간의 주파수별 크기(dB, AnalyserNode.getFloatFrequencyData)에서 또렷한 높은 음 하나를 찾는다.
 * 말소리나 바람처럼 여러 높이에 퍼진 소리는 걸러진다. 없으면 null.
 */
export function findTone(spectrum: ArrayLike<number>, sampleRate: number): number | null {
  const hz = sampleRate / 2 / spectrum.length
  const from = Math.ceil(TONE_MIN / hz)
  const to = Math.min(spectrum.length - 1, Math.floor(TONE_MAX / hz))
  if (to <= from) return null
  let peak = from
  const band: number[] = []
  for (let i = from; i <= to; i++) {
    band.push(spectrum[i])
    if (spectrum[i] > spectrum[peak]) peak = i
  }
  band.sort((a, b) => a - b)
  const median = band[Math.floor(band.length / 2)]
  const top = spectrum[peak]
  if (top <= FLOOR || top - median < PROMINENCE) return null
  // 말소리나 음악은 낮은 음과 함께 난다. 300~6,000Hz에서 그 음 하나만 도드라져야 한다
  const gap = Math.ceil(200 / hz)
  const end = Math.min(spectrum.length - 1, Math.floor(6000 / hz))
  for (let i = Math.ceil(300 / hz); i <= end; i++) {
    if (Math.abs(i - peak) > gap && top - spectrum[i] < ALONE) return null
  }
  return Math.round(peak * hz)
}

/** 경보로 볼 만큼 같은 높이가 이어졌나. 잡힌 음의 목록에서 0.1초 간격으로 8번(합계 0.8초) 이상 */
export function heardAlarm(tones: number[]): number | null {
  for (const t of tones) {
    if (tones.filter((x) => Math.abs(x - t) <= 80).length >= 8) return t
  }
  return null
}

/** 글램핑·카라반 가운데 등록된 감지기로 울리는 동의 비율(%) */
export const ringPct = (x: { rings: number; units: number }) => (x.units > 0 ? Math.round((x.rings / x.units) * 100) : 0)
