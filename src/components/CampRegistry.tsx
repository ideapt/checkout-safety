import Link from 'next/link'
import { campIndex, campRegistry } from '@/lib/camp-data'
import { campHref, matchCamp, type Camp } from '@/lib/camp-safety'

/** 등록된 개수 한 줄: '소화기 70 · 화재감지기 0 · 글램핑·카라반 39' */
export function CampCounts({ camp }: { camp: Camp }) {
  const cell = (label: string, n: number, warn: boolean) => (
    <span className={warn ? 'is-zero' : undefined}>
      {label} <strong>{n.toLocaleString('ko-KR')}</strong>
    </span>
  )
  return (
    <span className="camp-counts">
      {cell('소화기', camp.extinguishers, camp.extinguishers === 0)}
      {camp.indoorUnits > 0 ? cell('화재감지기', camp.alarms, camp.alarms === 0) : null}
      {camp.indoorUnits > 0 ? cell('글램핑·카라반', camp.indoorUnits, false) : null}
    </span>
  )
}

export function RegistrySource() {
  return (
    <a className="row-src" href={campRegistry.sourceUrl} target="_blank" rel="noopener noreferrer">
      공공데이터 원문
    </a>
  )
}

/** 장소 화면(/p)에서: 이름이 하나로 맞는 캠핑장이면 등록된 개수를 덧붙인다 */
export function CampRegistryNote({ name }: { name: string }) {
  const m = matchCamp(campIndex(), name)
  if (!('camp' in m)) return null
  return (
    <div className="camp-note">
      <p>
        <span className="label-badge">공공 등록정보</span> <strong>{m.camp.name}</strong> ({m.camp.sigungu})
      </p>
      <CampCounts camp={m.camp} />
      <p>
        <Link href={campHref(m.camp)}>이 숫자로 물어볼 말 만들기</Link> <RegistrySource />
      </p>
    </div>
  )
}
