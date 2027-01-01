import type { Metadata } from 'next'
import Link from 'next/link'
import { HomeSelector } from '@/components/HomeSelector'
import { GenrankRow, PlaceGapList, PlacePicker } from '@/components/PlacePicker'
import { BlindSpotBar } from '@/components/BlindSpotBar'
import { DepartureAlarm } from '@/components/DepartureAlarm'
import { HomeTicket, homeExampleLabel } from '@/components/HomeTicket'
import { RecentCheckBar } from '@/components/RecentCheckBar'
import { WeeklyBadge } from '@/components/WeeklyBadge'
import { Tabs, type TabItem } from '@/components/Tabs'
import { NightInvite } from '@/components/NightInvite'
import { TripPlan } from '@/components/TripPlan'
import { PreviewBanner, RowSource, SourceLine, StatusNotice } from '@/components/ui'
import { Icon, TopicIcon } from '@/components/Icons'
import { loadHomeView } from '@/lib/views'
import { weekLabel } from '@/lib/format'
import { ogImageEntry } from '@/lib/og'
import { SAFETY_STANDARDS } from '@/lib/safety-standards'
import { topicsByIds } from '@/lib/safety-gap'
import { PLACE_TYPES } from '@/lib/place-types'
import { alarmSummary, nationwideAlarm, ringPct } from '@/lib/alarm-test'
import { CAMP_CATEGORY, campIndex, loadAlarmSites } from '@/lib/camp-data'
import { genrankCategoryLink, genrankHomeLink } from '@/lib/genrank-links'
import { silentTopics } from '@/lib/question-card'
import reportJson from '@/data/safety-report.json'
import type { SafetyReportSnapshot } from '@/lib/safety-report'

export const revalidate = 3600

const reportSnapshot = reportJson as unknown as SafetyReportSnapshot

const homeWeek = weekLabel(reportSnapshot.weekStart)
const heroLine = `AI 답변 ${reportSnapshot.hero.answersTotal}건 중 ‘${reportSnapshot.hero.labelShort}’를 언급한 답변은 ${reportSnapshot.hero.answersMentioning}건.`
const homeCard = {
  kind: 'home' as const,
  kicker: '예약 전 10초 안전 점검',
  title: '어디 가세요? — AI 답변에서 빠진 안전, 예약 전에 확인',
  stat: `${((reportSnapshot.hero.mentionRate ?? 0) * 100).toFixed(1)}%`,
  statLabel: `‘${reportSnapshot.hero.labelShort}’를 언급한 AI 답변 · ${reportSnapshot.hero.answersMentioning}/${reportSnapshot.hero.answersTotal}`,
  sub: '장소 8곳 중 하나를 누르면, 언급이 가장 적은 항목부터 점검표로',
  badge: `매주 측정 · ${homeWeek} 실측`,
}

export function generateMetadata(): Metadata {
  const og = ogImageEntry(homeCard)
  return {
    title: '퇴실 전 체크 — AI 추천에 빠진 안전·위생·대피를 예약 전에 확인',
    description:
      '아이·부모님과 떠나는 가족이 결제하기 직전에 쓰는 점검표. AI가 추천한 숙소·식당·시설의 답변에서 비상구·완강기·소화기·지진 대피·위생·알레르기 언급이 빠진 항목을 소방청·행안부·식약처 기준과 대조합니다. 데이터 출처: GenRank.com',
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      locale: 'ko_KR',
      siteName: '퇴실 전 체크',
      url: '/',
      title: '퇴실 전 체크 — AI 추천에 빠진 안전을 예약 전에 확인',
      description:
        `${heroLine} 아이·부모님과 떠나기 전에 물어볼 안전 질문을 골라 줍니다. 데이터 출처: GenRank.com`,
      images: [og],
    },
    twitter: {
      card: 'summary_large_image',
      title: '퇴실 전 체크 — AI 추천에 빠진 안전을 예약 전에 확인',
      description: `${heroLine} 예약 전에 확인할 안전 점검표. 출처: GenRank.com`,
      images: [og.url],
    },
  }
}

export default async function HomePage() {
  const [view, alarm] = await Promise.all([loadHomeView(), loadAlarmSites()])
  const snap = reportSnapshot

  const serviceTopics = Array.from(new Set(PLACE_TYPES.flatMap((p) => p.topicIds)))
  const topicStandards = serviceTopics
    .map((tid) => {
      const topic = topicsByIds([tid])[0]
      const standards = topic ? topic.standardIds.map((sid) => SAFETY_STANDARDS[sid]).filter(Boolean) : []
      return { topic, standards }
    })
    .filter((x) => x.topic && x.standards.length > 0)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: '퇴실 전 체크',
    applicationCategory: 'TravelApplication',
    operatingSystem: 'Web',
    description:
      '예약 전, AI 추천 답변에서 빠진 안전·위생·대피 항목을 공공 기준과 대조해 점검표로 남기는 서비스',
    inLanguage: 'ko',
    isAccessibleForFree: true,
    about: 'GenRank.com AI 답변의 안전 언급 누락 점검',
    isBasedOn: genrankHomeLink(),
  }

  // v7.3 — 세로로 길던 홈을 가로 탭 3개로 나눈다. 패널은 hidden 으로만 숨기므로
  // 모든 문구·수치·GenRank.com 원문 링크가 첫 HTML 에 그대로 남는다(검색·스크린리더).
  // 첫 탭에는 대표 조합의 질문 문장과 수치, 원문 링크가 열린 채로 온다.
  const homeTabs: TabItem[] = [
    {
      id: 'questions',
      label: '안전 질문',
      hint: `${homeExampleLabel} 질문`,
      pane: (
        <>
          <TripPlan show="now" />
          <RecentCheckBar currentWeek={snap.weekStart} show="active" />
          <HomeTicket snapshot={snap} />
          <TripPlan show="plan" />
          <RecentCheckBar currentWeek={snap.weekStart} show="empty" />
        </>
      ),
    },
    {
      id: 'blindspots',
      label: 'AI 사각지대',
      hint: '장소별 빠진 항목',
      pane: (
        <>
          <BlindSpotBar hero={snap.hero} snapshot={snap} />
          <h2 className="home-sec">장소마다 한 번도 언급되지 않은 항목</h2>
          <PlaceGapList rows={silentTopics(snap)} />
          <p className="place-note">숫자: AI 답변에서 한 번도 언급되지 않은 안전 항목 수</p>
          <WeeklyBadge weekStart={snap.weekStart} className="home-weekly" />
          <nav className="home-links" aria-label="리포트 더 보기">
            <Link href="/report">왜 만들었나 · AI 리포트 보기 →</Link>
          </nav>
        </>
      ),
    },
    {
      id: 'alarm',
      label: '알림·기준',
      hint: '출발 전날 · 기준',
      pane: (
        <>
          <DepartureAlarm label="가족 여행" pagePath="/card" seed="home" compact />
          <GenrankRow />

          <details className="home-fold" id="make">
            <summary>질문·지역별로 자세히 찾아보기</summary>
            <div className="home-fold-body">
              {/* 위쪽 화면은 저장된 집계로 그리므로, 실시간 목록의 상태는 이 안에서만 알린다 */}
              {view.preview ? <PreviewBanner /> : null}
              {view.error ? (
                <StatusNotice
                  notice={{
                    tone: 'info',
                    title: view.error.title,
                    body: '실시간 질문 목록만 잠시 불러오지 못했습니다 · 위의 점검표와 질문 카드는 그대로 쓸 수 있습니다.',
                  }}
                />
              ) : null}
              <HomeSelector placeTypes={view.placeTypes} regions={view.regions} />
              <p className="home-fold-more">
                <Link href="/search">
                  질문·장소 검색하기 <Icon name="arrow-right" size={14} />
                </Link>
              </p>
              <SourceLine
                weekStart={view.weekStart ?? snap.weekStart}
                href={genrankHomeLink()}
                hrefLabel="GenRank.com에서 보기"
                mode={view.mode}
              />
            </div>
          </details>

          <details className="home-fold" id="standards">
            <summary>참고한 공공 기준 ({serviceTopics.length}개 항목 · 법령 원문)</summary>
            <div className="home-fold-body">
              <p className="home-fold-note">
                항목마다 법령·행정안전부 행동요령·식약처 수칙에서 근거를 가져왔습니다 · 기준은 바뀔 수 있으니 링크한 원문에서
                대상과 시행일을 확인하세요.
              </p>
              <div className="standards-grid">
                {topicStandards.map(({ topic, standards }) => (
                  <div className="standard-item" key={topic!.id}>
                    <div className="standard-topic">
                      <TopicIcon id={topic!.id} size={18} />
                      {topic!.label}
                    </div>
                    <div className="standard-sub">
                      {standards.map((s) => (
                        <div key={s.id}>
                          <p className="standard-sub-title">{s.title}</p>
                          <p className="standard-sub-body">{s.requirement}</p>
                          <p className="standard-source">
                            {s.authority} ·{' '}
                            <a href={s.url} target="_blank" rel="noopener noreferrer">
                              {s.sourceName} <Icon name="arrow-up-right" size={11} />
                            </a>
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </details>

          <nav className="home-links" aria-label="더 보기">
            <Link href="/guide">사용 설명서 →</Link>
          </nav>
        </>
      ),
    },
  ]

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="wrap home-v4">
        <section className="home-hero" aria-labelledby="home-title">
          <p className="eyebrow eyebrow-accent home-kicker">아이·부모님과 떠나기 전 · 결제 직전 10초</p>
          <h1 className="home-title" id="home-title" aria-label="어디 가세요?">
            어디 <span className="home-title-em">가세요?</span>
          </h1>
          <p className="home-sub">AI 추천이 빠뜨린 안전 질문을 예약 전에 챙겨 드립니다.</p>

          <PlacePicker />
        </section>

        {alarm.sites.length > 0 ? (
          <section className="invite" aria-label="하룻밤 자 보기">
            <NightInvite sites={alarm.sites} />
            <p className="invite-fact">
              울리는 동: AI 추천 <strong>{ringPct(alarmSummary(alarm.sites))}%</strong>{' '}
              <RowSource href={genrankCategoryLink(CAMP_CATEGORY)} what="캠핑장 추천 순위" label="GenRank 원문" /> 전국{' '}
              <strong>{ringPct(nationwideAlarm(campIndex().camps))}%</strong> <Link href="/alarm">비교</Link>
            </p>
          </section>
        ) : null}

        <Tabs tabs={homeTabs} ariaLabel="홈 상세 내용" className="home-tabs" />
      </div>
    </>
  )
}
