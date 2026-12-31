import type { Metadata } from 'next'
import Link from 'next/link'
import { CampCounts, RegistrySource } from '@/components/CampRegistry'
import { CopyAskButton } from '@/components/CopyAskButton'
import { EmptyState } from '@/components/EmptyState'
import { NightStart } from '@/components/NightStart'
import { ReplyCheck } from '@/components/ReplyCheck'
import { Tabs, type TabItem } from '@/components/Tabs'
import { RowSource, SourceLine } from '@/components/ui'
import { siteOf } from '@/lib/alarm-test'
import { CAMP_CATEGORY, campIndex, campRegistry, loadCampRanking } from '@/lib/camp-data'
import {
  auditCamps, campAsks, campHref, campMessage, findCamps, registryBaseline, searchCamps, type Camp, type RankedCamp,
} from '@/lib/camp-safety'
import { weekLabel } from '@/lib/format'
import { genrankCategoryLink, genrankEntityLink } from '@/lib/genrank-links'
import { ogImageEntry } from '@/lib/og'
import { breadcrumbJsonLd, jsonLdString } from '@/lib/seo'

type Query = Record<'q' | 'camp' | 'at' | 'n' | 'do' | 'in', string | string[] | undefined>
type Props = { searchParams: Promise<Partial<Query>> }

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : (v ?? '')).trim().slice(0, 60)

/** 주소로 고른 캠핑장. n 은 같은 이름이 여럿일 때 몇 번째인지 */
function chosenCamps(q: Partial<Query>): Camp[] {
  const name = one(q.camp)
  if (!name) return []
  const found = findCamps(campIndex(), name, one(q.at))
  const nth = found[Number(one(q.n)) - 1]
  return nth ? [nth] : found
}

const asOf = campRegistry.asOf.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, '$1년 $2월 $3일')

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const q = await searchParams
  const chosen = chosenCamps(q)
  const ranking = await loadCampRanking()
  const audit = auditCamps(campIndex(), ranking.rows)
  const camp = chosen.length === 1 ? chosen[0] : null
  const title = camp ? `${camp.name} 소화기·화재감지기 등록 개수` : 'AI가 추천한 캠핑장, 등록된 소화기는 몇 개?'
  const description = camp
    ? `${camp.sigungu} ${camp.name}: 등록된 소화기 ${camp.extinguishers}개, 화재감지기 ${camp.alarms}개. 예약 전에 업체에 물어볼 말을 만들어 줍니다. 출처: 한국관광공사 전국 야영장 등록 현황`
    : `GenRank.com 캠핑장 순위 ${audit.ranked}곳을 한국관광공사 야영장 등록 현황과 맞췄습니다. 이름이 맞은 ${audit.matched}곳 중 ${audit.noExtinguisher}곳은 등록된 소화기 개수가 0입니다.`
  const og = ogImageEntry({
    kind: 'camp',
    kicker: 'AI 추천 × 공공 등록정보',
    title,
    stat: camp ? `${camp.extinguishers}개` : `${audit.noExtinguisher}/${audit.matched}`,
    statLabel: camp ? '등록된 소화기' : '등록된 소화기 개수가 0인 추천 캠핑장',
    sub: '등록정보 출처: 한국관광공사 · 0은 적지 않은 것일 수도 있습니다',
    badge: `${weekLabel(ranking.weekStart)} 순위 · 등록정보 ${campRegistry.asOf}`,
  })
  return {
    title,
    description,
    alternates: { canonical: camp ? campHref(camp) : '/camp' },
    openGraph: { title: `${title} · 퇴실 전 체크`, description, url: camp ? campHref(camp) : '/camp', images: [og] },
    twitter: { card: 'summary_large_image', title: `${title} · 퇴실 전 체크`, description, images: [og.url] },
  }
}

function CampLinks({ camps, numbered = false }: { camps: Camp[]; numbered?: boolean }) {
  return (
    <ul className="camp-list">
      {camps.map((c, i) => (
        <li key={i}>
          <Link className="camp-name" href={numbered ? `${campHref(c)}&n=${i + 1}` : campHref(c)}>
            {c.name}
          </Link>
          <span className="camp-where">
            {c.sido} {c.sigungu} {numbered ? c.addr : null}
          </span>
          <CampCounts camp={c} />
        </li>
      ))}
    </ul>
  )
}

function RankedList({ rows }: { rows: (RankedCamp & { camp: Camp })[] }) {
  return (
    <ol className="camp-list camp-ranked">
      {rows.map((r) => (
        <li key={r.slug}>
          <span className="camp-rank">
            {r.rank}
            <span className="sr-only">위</span>
          </span>
          <Link className="camp-name" href={campHref(r.camp)}>{r.name}</Link>
          <span className="camp-where">
            등록 이름 {r.camp.name}, {r.camp.sigungu}{' '}
            <RowSource href={genrankEntityLink(r.slug)} what={r.name} label="GenRank 원문" />
          </span>
          <CampCounts camp={r.camp} />
        </li>
      ))}
    </ol>
  )
}

function SearchForm({ q }: { q: string }) {
  return (
    <form className="camp-search" action="/camp" role="search">
      <label htmlFor="camp-q">예약하려는 캠핑장 이름</label>
      <div>
        <input id="camp-q" name="q" defaultValue={q} placeholder="예: 자라섬" minLength={2} maxLength={60} required />
        <button type="submit" className="quick-btn">찾기</button>
      </div>
    </form>
  )
}

function CampDetail({ camp, weekStart, ranked }: { camp: Camp; weekStart: string; ranked?: RankedCamp }) {
  const asks = campAsks(camp)
  return (
    <>
      <section className="ticket" aria-labelledby="camp-ticket">
        <div className="ticket-main">
          <h2 className="ticket-title" id="camp-ticket">{camp.name}</h2>
          <p className="camp-where">{camp.sido} {camp.sigungu} {camp.addr}</p>
          {ranked ? (
            <p className="camp-where">
              AI 추천 순위 {ranked.rank}위 ({weekLabel(weekStart)}){' '}
              <RowSource href={genrankEntityLink(ranked.slug)} what={ranked.name} label="GenRank 원문" />
            </p>
          ) : null}
          <p className="camp-big">
            <span>
              등록된 소화기 <strong>{camp.extinguishers.toLocaleString('ko-KR')}개</strong>
            </span>
            {camp.indoorUnits > 0 ? (
              <span>
                화재감지기 <strong>{camp.alarms.toLocaleString('ko-KR')}개</strong>
              </span>
            ) : null}
          </p>
          <p className="ticket-short-foot">
            {camp.indoorUnits > 0 ? `글램핑·카라반 ${camp.indoorUnits.toLocaleString('ko-KR')} · ` : ''}방화수 {camp.water} · 방화사 {camp.sand} ·{' '}
            {asOf} 기준 <RegistrySource />
          </p>
          {camp.extinguishers === 0 || (camp.indoorUnits > 0 && camp.alarms === 0) ? (
            <p className="card-hint">0은 없다는 뜻일 수도, 적지 않았다는 뜻일 수도 있습니다. 그래서 물어봅니다.</p>
          ) : null}
          <ol className="ticket-short">
            {asks.map((a) => (
              <li key={a.id}>
                <p className="ticket-short-ask">{a.ask}</p>
              </li>
            ))}
          </ol>
          <CopyAskButton
            message={campMessage(camp)}
            title={`${camp.name} 가기 전`}
            path={campHref(camp)}
            total={asks.length}
            weekStart={weekStart}
          />
        </div>
      </section>
      {camp.indoorUnits > 0 ? <NightStart site={siteOf(camp)} /> : null}
      <ReplyCheck asks={asks} />
      <p className="card-next">
        <Link href="/camp">AI 추천 캠핑장 모두 보기</Link>
        <Link href="/quick/camping">캠핑 점검표에 적기</Link>
        <Link href="/alarm#listen">도착해서 경보음 들어 보기</Link>
      </p>
    </>
  )
}

export default async function CampPage({ searchParams }: Props) {
  const query = await searchParams
  const q = one(query.q)
  const chosen = chosenCamps(query)
  const ranking = await loadCampRanking()
  const index = campIndex()
  const all = auditCamps(index, ranking.rows)
  const base = registryBaseline(index)

  const sidos = [...new Set(all.rows.flatMap((r) => ('camp' in r.match ? [r.match.camp.sido] : [])))].sort((a, b) => a.localeCompare(b, 'ko'))
  const sido = sidos.includes(one(query.do)) ? one(query.do) : ''
  const indoor = one(query.in) === '1'
  const href = (d: string, i: boolean) => {
    const p = new URLSearchParams()
    if (d) p.set('do', d)
    if (i) p.set('in', '1')
    return p.size ? `/camp?${p}` : '/camp'
  }
  const rows = all.rows.flatMap((r) => ('camp' in r.match ? [{ ...r, camp: r.match.camp }] : []))
    .filter((r) => (!sido || r.camp.sido === sido) && (!indoor || r.camp.indoorUnits > 0))
  const missed = all.rows.filter((r) => !('camp' in r.match))

  const crumbs = breadcrumbJsonLd([{ name: '홈', path: '/' }, { name: 'AI 추천 캠핑장 등록정보', path: '/camp' }])
  const search = q ? searchCamps(index, q) : null

  const tabs: TabItem[] = [
    {
      id: 'ranked',
      label: 'AI 추천 순위',
      hint: `이름이 맞은 ${all.matched}곳`,
      pane: (
        <>
          <nav className="card-choice card-choice-places camp-filter" aria-label="지역과 잠자리로 좁히기">
            <Link href={href('', indoor)} replace scroll={false} aria-current={!sido ? 'true' : undefined}>전국</Link>
            {sidos.map((s) => (
              <Link key={s} href={href(s, indoor)} replace scroll={false} aria-current={s === sido ? 'true' : undefined}>
                {s.replace('전남광주통합특별시', '전남·광주').replace(/특별자치도|특별자치시|특별시|광역시/, '').replace(/^(충청|전라|경상)(남|북)도$/, (_, a: string, b: string) => a[0] + b).replace(/도$/, '')}
              </Link>
            ))}
          </nav>
          <nav className="card-choice" aria-label="잠자리">
            <Link href={href(sido, !indoor)} replace scroll={false} aria-current={indoor ? 'true' : undefined}>
              글램핑·카라반 있는 곳만
            </Link>
          </nav>
          {rows.length > 0 ? (
            <>
              <RankedList rows={rows.slice(0, 10)} />
              {rows.length > 10 ? (
                <details className="home-fold" key={href(sido, indoor)}>
                  <summary>나머지 {rows.length - 10}곳 보기</summary>
                  <RankedList rows={rows.slice(10)} />
                </details>
              ) : null}
            </>
          ) : (
            <EmptyState
              copy={{
                badge: '결과 0건',
                title: '고른 조건에 맞는 추천 캠핑장이 없습니다',
                body: '순위에 오른 곳 중 등록 이름이 맞은 곳만 보여 줍니다. 조건을 풀거나 이름으로 찾아 주세요.',
                actions: [{ href: '/camp', label: '조건 풀기' }],
              }}
            />
          )}
          {missed.length > 0 ? (
            <details className="home-fold">
              <summary>등록 이름을 하나로 맞추지 못한 {missed.length}곳</summary>
              <div className="home-fold-body">
                <p className="home-fold-note">이름이 다르게 등록됐거나 같은 이름이 여럿인 곳입니다. 등록이 안 됐다는 뜻은 아닙니다.</p>
                <ul className="camp-missed">
                  {missed.map((r) => (
                    <li key={r.slug}>
                      {r.rank}. {r.name}{' '}
                      {r.match.kind === 'many' ? <Link href={`/camp?q=${encodeURIComponent(r.match.candidates[0].name.slice(0, 5))}`}>후보 {r.match.candidates.length}곳 보기</Link> : null}{' '}
                      <RowSource href={genrankEntityLink(r.slug)} what={r.name} label="GenRank 원문" />
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          ) : null}
        </>
      ),
    },
    {
      id: 'search',
      label: '이름으로 찾기',
      hint: `전국 ${base.total.toLocaleString('ko-KR')}곳`,
      pane: (
        <>
          <SearchForm q={q} />
          {search ? (
            search.total > 0 ? (
              <>
                <p className="card-hint" role="status">
                  “{q}” {search.total}곳{search.total > search.camps.length ? ` 중 ${search.camps.length}곳만 보입니다. 이름을 더 길게 적어 주세요.` : ''}
                </p>
                <CampLinks camps={search.camps} />
              </>
            ) : (
              <EmptyState
                copy={{
                  badge: '결과 0건',
                  title: `“${q}”에 맞는 등록 야영장이 없습니다`,
                  body: '다른 이름으로 등록됐을 수 있습니다. 지역이나 이름의 앞부분만 넣어 보세요. 등록 여부는 고캠핑에서 확인할 수 있습니다.',
                  actions: [{ href: '/quick/camping', label: '캠핑 점검표로 물어보기' }],
                }}
              />
            )
          ) : null}
        </>
      ),
    },
    {
      id: 'method',
      label: '세는 방법',
      hint: '출처와 한계',
      pane: (
        <ul className="camp-method">
          <li>
            <strong>순위</strong>: GenRank.com 캠핑장 및 글램핑 순위 {all.ranked}곳, {weekLabel(ranking.weekStart)} 측정.{' '}
            {ranking.source === 'saved' ? '지금은 저장해 둔 공개 순위를 보여 줍니다.' : '화면을 열 때 API v2에서 읽습니다.'}
          </li>
          <li>
            <strong>등록정보</strong>: 한국관광공사 전국 야영장 등록 현황 {base.total.toLocaleString('ko-KR')}곳, {asOf} 기준. <RegistrySource />
          </li>
          <li><strong>이름 맞추기</strong>: 띄어쓰기, 지역 이름, ‘캠핑장’ 같은 말만 다를 때 같은 곳으로 봅니다. 후보가 둘 이상이면 맞추지 않습니다.</li>
          <li><strong>두 번 오른 곳</strong>: 순위에 이름만 다르게 두 번 나온 곳은 한 곳으로 셉니다.</li>
          <li><strong>개수 0</strong>: 원자료가 ‘없음’과 ‘적지 않음’을 나누지 않습니다. 그래서 위험하다고 하지 않고 물어볼 말로 바꿉니다.</li>
          <li><strong>전국과 비교</strong>: 등록 야영장 {base.total.toLocaleString('ko-KR')}곳 중 소화기 개수가 0인 곳은 {base.noExtinguisher.toLocaleString('ko-KR')}곳입니다.</li>
        </ul>
      ),
    },
  ]

  return (
    <div className="wrap quick-page card-page camp-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(crumbs) }} />
      {chosen.length === 1 ? (
        <>
          <h1 className="page-title quick-title">예약 전에 이렇게 물어보세요</h1>
          <CampDetail
            camp={chosen[0]}
            weekStart={ranking.weekStart}
            ranked={all.rows.find((r) => 'camp' in r.match && r.match.camp === chosen[0])}
          />
        </>
      ) : chosen.length > 1 ? (
        <>
          <h1 className="page-title quick-title">같은 이름이 {chosen.length}곳입니다</h1>
          <p className="card-lede">주소를 보고 고르세요.</p>
          <CampLinks camps={chosen} numbered />
        </>
      ) : (
        <>
          <h1 className="page-title quick-title">AI가 추천한 캠핑장, 등록된 소화기는 몇 개?</h1>
          <p className="card-lede">
            추천 순위와 공공 등록정보의 이름이 맞은 {all.matched}곳 중 <strong className="camp-em">{all.noExtinguisher}곳</strong>은 등록된 소화기 개수가 0입니다.
            {all.indoor > 0 ? ` 글램핑·카라반이 있는 ${all.indoor}곳 중 ${all.indoorNoAlarm}곳은 화재감지기 개수가 0입니다.` : ''}
          </p>
          <p className="card-hint">0은 적지 않았다는 뜻일 수도 있습니다. 이름을 누르면 업체에 물어볼 말이 나옵니다.</p>
          {one(query.camp) ? (
            <EmptyState
              copy={{
                badge: '결과 0건',
                title: '그 이름으로 등록된 야영장을 찾지 못했습니다',
                body: '아래 ‘이름으로 찾기’에서 앞부분만 넣어 다시 찾아 주세요.',
                actions: [{ href: '/camp', label: '추천 순위 보기' }],
              }}
            />
          ) : null}
          <Tabs key={q ? 'search' : 'ranked'} tabs={tabs} defaultIndex={q ? 1 : 0} ariaLabel="캠핑장 등록정보" className="card-tabs" />
          <SourceLine weekStart={ranking.weekStart} href={genrankCategoryLink(CAMP_CATEGORY)} mode="live" hrefLabel="GenRank.com 캠핑장 순위 보기" />
        </>
      )}
    </div>
  )
}
