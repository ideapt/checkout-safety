import type { Metadata } from 'next'
import Link from 'next/link'
import { AlarmListen } from '@/components/AlarmListen'
import { AlarmTest } from '@/components/AlarmTest'
import { RegistrySource } from '@/components/CampRegistry'
import { EmptyState } from '@/components/EmptyState'
import { RowSource, SourceLine } from '@/components/ui'
import { alarmState, alarmSummary, nationwideAlarm, type AlarmSite } from '@/lib/alarm-test'
import { CAMP_CATEGORY, campIndex, campRegistry, loadAlarmSites } from '@/lib/camp-data'
import { weekLabel } from '@/lib/format'
import { genrankCategoryLink, genrankEntityLink } from '@/lib/genrank-links'
import { ogImageEntry } from '@/lib/og'
import { breadcrumbJsonLd, jsonLdString } from '@/lib/seo'

export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const { sites, weekStart } = await loadAlarmSites()
  const s = alarmSummary(sites)
  const title = `AI 추천 글램핑장 ${s.sites}곳, 등록된 감지기로 경보를 울려 보니`
  const description = `글램핑·카라반 ${s.units}동 중 등록된 화재감지기로 울리는 곳은 ${s.rings}동. ${s.silent}곳은 등록된 감지기가 0개입니다. 버튼을 눌러 직접 들어 보세요. 출처: GenRank.com, 한국관광공사`
  const og = ogImageEntry({
    kind: 'alarm',
    kicker: '경보 시험',
    title,
    stat: `${s.rings}/${s.units}`,
    statLabel: '등록된 감지기로 울리는 글램핑·카라반',
    sub: '등록정보 출처: 한국관광공사 · 0은 적지 않은 것일 수도 있습니다',
    badge: `${weekLabel(weekStart)} 순위 · 등록정보 ${campRegistry.asOf}`,
  })
  return {
    title,
    description,
    alternates: { canonical: '/alarm' },
    openGraph: { title: `${title} · 퇴실 전 체크`, description, url: '/alarm', images: [og] },
    twitter: { card: 'summary_large_image', title: `${title} · 퇴실 전 체크`, description, images: [og.url] },
  }
}

const GROUPS = [
  { state: 'silent', title: '조용했던 곳', note: '등록된 감지기가 0개입니다. 없는 것인지 적지 않은 것인지 물어보세요.', link: '물어볼 말' },
  { state: 'some', title: '일부만 울린 곳', note: '감지기가 글램핑·카라반 동수보다 적습니다. 내가 잘 동에 있는지 물어보세요.', link: '물어볼 말' },
  { state: 'all', title: '동마다 울린 곳', note: '등록된 개수가 동수 이상입니다. 도착하면 소리를 확인하세요.', link: '물어볼 말' },
] as const

function Sites({ sites }: { sites: AlarmSite[] }) {
  return (
    <ul className="alarm-list">
      {sites.map((s) => (
        <li key={s.slug}>
          <Link className="camp-name" href={s.href}>{s.name}</Link>
          <span className="alarm-count">
            {s.units}동 · 감지기 <strong>{s.alarms}</strong>
          </span>
          <span className="camp-where">
            AI 추천 {s.rank}위, {s.sigungu} <RowSource href={genrankEntityLink(s.slug)} what={s.name} label="GenRank 원문" />
          </span>
        </li>
      ))}
    </ul>
  )
}

const pct = (x: { rings: number; units: number }) => Math.round((x.rings / x.units) * 100)

export default async function AlarmPage() {
  const { sites, weekStart, source } = await loadAlarmSites()
  const s = alarmSummary(sites)
  const all = nationwideAlarm(campIndex().camps)
  const n = (x: number) => x.toLocaleString('ko-KR')
  const crumbs = breadcrumbJsonLd([{ name: '홈', path: '/' }, { name: '경보 시험', path: '/alarm' }])
  return (
    <div className="wrap quick-page card-page alarm-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(crumbs) }} />
      <h1 className="page-title quick-title">AI가 추천한 글램핑장, 불이 나면 울릴까요?</h1>
      {sites.length > 0 ? (
        <>
          <p className="card-lede">추천 순위에 오른 {s.sites}곳에서 한 동을 골라 자 보거나, 모두 울려 보세요. 화재감지기가 등록된 동에서만 소리가 납니다.</p>
          <AlarmTest sites={sites} />
          <section aria-labelledby="alarm-result">
            <h2 className="home-sec" id="alarm-result">
              동마다 울린 곳은 {s.sites}곳 중 {s.all}곳
            </h2>
            <p className="reply-hint">글램핑·카라반 {n(s.units)}동 가운데 {n(s.rings)}동에서 울렸습니다. 이름을 누르면 업체에 보낼 질문이 나옵니다.</p>
            <div className="alarm-vs">
              <p>
                <b>{pct(s)}%</b> AI가 추천한 {s.sites}곳
              </p>
              <p>
                <b>{pct(all)}%</b> 전국 등록 야영장 {n(all.sites)}곳
              </p>
              <p className="card-hint">글램핑·카라반 가운데 울리는 동의 비율입니다. 추천된 곳은 수가 적어 매주 달라질 수 있습니다.</p>
            </div>
            {GROUPS.map((g) => {
              const rows = sites.filter((x) => alarmState(x) === g.state)
              return rows.length > 0 ? (
                <div className="alarm-group" key={g.state} data-state={g.state}>
                  <h3>
                    {g.title} {rows.length}곳
                  </h3>
                  <p>{g.note}</p>
                  <Sites sites={rows} />
                </div>
              ) : null
            })}
          </section>
        </>
      ) : (
        <EmptyState
          copy={{
            badge: '결과 0건',
            title: '이번 주 추천 순위에 글램핑·카라반이 있는 등록 야영장이 없습니다',
            body: '이름으로 찾으면 순위 밖의 캠핑장도 확인할 수 있습니다.',
            actions: [{ href: '/camp', label: '캠핑장 찾기' }],
          }}
        />
      )}
      <p className="card-next">
        <Link href="/camp">내가 갈 캠핑장 이름으로 찾기</Link>
        <Link href="/card?t=stay&w=kid">호텔·펜션이면 질문 카드로</Link>
      </p>
      <section aria-labelledby="listen-title" id="listen">
        <h2 className="home-sec" id="listen-title">도착하면, 진짜 감지기를 들어 보세요</h2>
        <p className="reply-hint">등록된 개수는 종이 위의 숫자입니다. 잠든 자리까지 소리가 오는지는 가서만 알 수 있습니다.</p>
        <AlarmListen />
      </section>
      <details className="home-fold">
        <summary>어떻게 셌나요?</summary>
        <div className="home-fold-body">
          <ul className="camp-method">
            <li>
              <strong>추천 순위</strong>: GenRank.com 캠핑장 및 글램핑 순위 50곳, {weekLabel(weekStart)} 측정.{' '}
              {source === 'live' ? 'API v2에서 읽습니다.' : '지금은 저장해 둔 공개 순위를 씁니다.'}
            </li>
            <li>
              <strong>감지기 개수</strong>: 한국관광공사 전국 야영장 등록 현황, {campRegistry.asOf} 기준. 이름이 하나로 맞고 글램핑이나 카라반이 있는 {s.sites}곳만 셉니다. <RegistrySource />
            </li>
            <li><strong>울린 동</strong>: 한 동에 감지기를 하나씩 단다고 치고 셌습니다. 실제로 어느 동에 달렸는지는 자료에 없습니다.</li>
            <li><strong>전국과 비교</strong>: 글램핑·카라반이 있는 등록 야영장 {n(all.sites)}곳 중 동마다 울리는 곳은 {n(all.all)}곳, 등록된 감지기가 0개인 곳은 {n(all.silent)}곳입니다.</li>
            <li><strong>한계</strong>: 0은 적지 않았다는 뜻일 수 있습니다. 시설이 안전하거나 위험하다는 판정이 아닙니다.</li>
          </ul>
        </div>
      </details>
      <SourceLine weekStart={weekStart} href={genrankCategoryLink(CAMP_CATEGORY)} mode="live" hrefLabel="GenRank.com 캠핑장 순위 보기" />
    </div>
  )
}
