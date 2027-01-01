import type { Metadata } from 'next'
import Link from 'next/link'
import { AlarmTest } from '@/components/AlarmTest'
import { RegistrySource } from '@/components/CampRegistry'
import { EmptyState } from '@/components/EmptyState'
import { NightStart } from '@/components/NightStart'
import { SourceLine } from '@/components/ui'
import { nightHref, siteOf, type AlarmSite } from '@/lib/alarm-test'
import { CAMP_CATEGORY, campIndex, loadAlarmSites } from '@/lib/camp-data'
import { findCamps } from '@/lib/camp-safety'
import { alarmEmptyCopy, nightEmptyCopy } from '@/lib/empty-state'
import { genrankCategoryLink } from '@/lib/genrank-links'
import { ogImageEntry } from '@/lib/og'

type Props = { searchParams: Promise<{ camp?: string | string[]; at?: string | string[] }> }
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : (v ?? '')).trim().slice(0, 60)

/** 주소로 받은 캠핑장. 이름이 하나로 정해지고 글램핑·카라반이 있을 때만 */
async function chosen({ searchParams }: Props): Promise<AlarmSite | null> {
  const { camp, at } = await searchParams
  if (!one(camp)) return null
  const found = findCamps(campIndex(), one(camp), one(at))
  return found.length === 1 && found[0].indoorUnits > 0 ? siteOf(found[0]) : null
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const site = await chosen(props)
  const title = site ? `${site.name}에서 새벽 2시, 경보가 울릴까요?` : 'AI가 추천한 글램핑장에서 새벽 2시, 경보가 울릴까요?'
  const description = `${site ? `${site.name}(${site.sigungu}) 글램핑·카라반 ${site.units}동 중 한 동에서` : '글램핑·카라반 한 동을 골라'} 하룻밤 자 봅니다. 화재감지기가 등록된 곳이면 휴대폰이 울리고, 아니면 끝까지 조용합니다. 출처: GenRank.com, 한국관광공사`
  const og = ogImageEntry({
    kind: 'night',
    kicker: '하룻밤 자 보기',
    title,
    stat: '2:14',
    statLabel: '모두 잠든 새벽',
    sub: '눌러 보면 압니다. 공공 등록정보로 꾸민 가상의 밤입니다',
    badge: site ? `${site.sigungu} · 글램핑·카라반 ${site.units}동` : 'AI 추천 순위로',
  })
  const url = site ? nightHref(site) : '/night'
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title: `${title} · 퇴실 전 체크`, description, url, images: [og] },
    twitter: { card: 'summary_large_image', title: `${title} · 퇴실 전 체크`, description, images: [og.url] },
  }
}

export default async function NightPage(props: Props) {
  const site = await chosen(props)
  const asked = one((await props.searchParams).camp)
  const { sites, weekStart } = await loadAlarmSites()
  return (
    <div className="wrap quick-page card-page">
      <h1 className="page-title quick-title">새벽 2시, 경보가 울릴까요?</h1>
      {site ? (
        <>
          <p className="card-lede">
            <strong>{site.name}</strong>({site.sigungu})의 글램핑·카라반 {site.units}동 중 한 동에서 잔다고 해 봅니다. 소리를 켜고 눌러 보세요.
          </p>
          <NightStart site={site} />
          <p className="card-next">
            <Link href={site.href}>등록된 감지기 개수와 물어볼 말 보기</Link>
            <Link href="/camp">다른 캠핑장 이름으로 찾기</Link>
          </p>
        </>
      ) : asked ? (
        <EmptyState copy={nightEmptyCopy(asked)} />
      ) : (
        <p className="card-lede">AI가 추천한 글램핑장에서 한 동을 골라 보세요. 화재감지기가 등록된 곳이면 휴대폰이 울립니다.</p>
      )}
      {sites.length > 0 ? (
        <section aria-label="AI가 추천한 글램핑장에서 고르기">
          {site ? <h2 className="home-sec">AI가 추천한 글램핑장에서도 자 보세요</h2> : null}
          <AlarmTest sites={sites} />
        </section>
      ) : (
        <EmptyState copy={alarmEmptyCopy()} />
      )}
      <p className="card-hint">
        공공 등록정보로 꾸민 가상의 밤이며 안전하거나 위험하다는 판정이 아닙니다 · 등록 개수 0은 적지 않았다는 뜻일 수 있습니다 · <RegistrySource />
      </p>
      <SourceLine weekStart={weekStart} href={genrankCategoryLink(CAMP_CATEGORY)} mode="live" hrefLabel="GenRank.com 캠핑장 순위 보기" />
    </div>
  )
}
