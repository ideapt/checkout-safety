import type { Metadata } from 'next'
import Link from 'next/link'
import { HomeSelector } from '@/components/HomeSelector'
import { PlacePicker } from '@/components/PlacePicker'
import { ErrorPanel, PreviewBanner, SectionHead, SourceLine } from '@/components/ui'
import { Icon, TopicIcon } from '@/components/Icons'
import { loadHomeView } from '@/lib/views'
import { weekLabel, weekRange } from '@/lib/format'
import { SAFETY_STANDARDS } from '@/lib/safety-standards'
import { topicsByIds } from '@/lib/safety-gap'
import { PLACE_TYPES } from '@/lib/place-types'
import reportJson from '@/data/safety-report.json'
import { formatPercent, type SafetyReportSnapshot } from '@/lib/safety-report'

export const revalidate = 3600

const reportSnapshot = reportJson as unknown as SafetyReportSnapshot

export const metadata: Metadata = {
  title: '퇴실 전 체크 — AI 추천에 빠진 안전·위생·대피를 예약 전에 확인',
  description:
    '예약 버튼 10분 전, AI가 추천한 숙소·식당·시설의 답변에서 비상구·완강기·소화기·지진 대피·위생·알레르기 언급이 빠진 항목을 소방청·행안부·식약처 기준과 대조해 현장 점검표로 만듭니다. 데이터 출처: GenRank.com',
  alternates: { canonical: '/' },
}

export default async function HomePage() {
  const view = await loadHomeView()
  const weekText = view.weekStart ? weekLabel(view.weekStart) : '확인 중'
  const weekRng = weekRange(view.weekStart)
  const snap = reportSnapshot
  const heroStat = snap.hero
  const heroWeek = weekLabel(snap.weekStart)
  const contrastTopics = heroStat.universalTopics.filter((t) => t.topicId !== heroStat.topicId)
  // 홈의 ‘이번 주 측정’과 스냅샷의 측정 주가 같을 때만 히어로 실측 수치를 보여 준다
  const statMatchesWeek = !view.weekStart || view.weekStart === snap.weekStart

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
      'AI가 추천한 숙소·식당·시설의 답변에서 빠진 안전·위생·대피 항목을 공공 기준과 대조해 현장 점검표로 저장·공유하는 도구',
    inLanguage: 'ko',
    isAccessibleForFree: true,
    about: 'GenRank.com AI 답변의 안전 언급 누락 점검',
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="wrap">
        <section className="hero">
          <div>
            <p className="eyebrow eyebrow-accent hero-kicker">예약 버튼 누르기 10분 전 · 숙소 · 식당 · 시설</p>
            <h1 className="hero-title">
              AI는 숙소를 골라 줬지만,
              <br />
              <em>비상구</em>는 말해 주지 않았습니다.
            </h1>
            <p className="hero-sub">
              GenRank.com에 쌓인 {view.modelCount ? `AI ${view.modelCount}곳` : 'AI 서비스'}의 실제 답변을 읽고, 그 답변이{' '}
              <strong>빠뜨린 안전 항목</strong>을 점검표로 보여 줍니다. 모르는 항목은 업체에 물어볼 글로 만들어 줍니다.
            </p>
            <h2 className="picker-title">어디에 가세요? 누르면 점검표가 바로 열립니다.</h2>
            <PlacePicker />

            {statMatchesWeek ? (
              <div className="hero-stat" role="note" aria-label="이번 주 GenRank.com 실측 핵심 수치">
                <div className="hero-stat-main">
                  <p className="hero-stat-kicker">이번 주 GenRank.com 실측 · {heroWeek}</p>
                  <p className="hero-stat-figure">
                    <strong>{heroStat.answersMentioning.toLocaleString('ko-KR')}</strong>
                    <span className="hero-stat-denom">건 / {heroStat.answersTotal.toLocaleString('ko-KR')}건</span>
                  </p>
                  <p className="hero-stat-caption">
                    AI 답변 {heroStat.answersTotal.toLocaleString('ko-KR')}건 중 <strong>‘{heroStat.label}’</strong>를 말한
                    답변 <span className="hero-stat-pct">{formatPercent(heroStat.mentionRate, 1)}</span>
                  </p>
                </div>
                <div className="hero-stat-side">
                  {contrastTopics.length > 0 ? (
                    <p>
                      같은 {heroStat.answersTotal.toLocaleString('ko-KR')}건에서{' '}
                      {contrastTopics.map((t, i) => (
                        <span key={t.topicId}>
                          {i > 0 ? ' · ' : ''}‘{t.labelShort}’ {t.mentioned}건({formatPercent(t.mentionRate, 1)})
                        </span>
                      ))}
                    </p>
                  ) : null}
                  <p>
                    활성 전국 질문 {snap.sample.questions}개 · AI {snap.models.length}곳 · 판정 칸{' '}
                    {snap.sample.assessed.toLocaleString('ko-KR')}개
                  </p>
                  <Link href="/report" className="hero-stat-link">
                    AI 안전 사각지대 리포트 — 서비스별·유형별 사각지대 전체 보기 <Icon name="arrow-right" size={15} />
                  </Link>
                </div>
              </div>
            ) : (
              <p className="hero-stat hero-stat-stale">
                실측 리포트({heroWeek})의 측정 주와 이 화면의 측정 주({weekText})가 달라 히어로 수치를 잠시 보류했습니다.{' '}
                <Link href="/report">AI 안전 사각지대 리포트 보기</Link>
              </p>
            )}
          </div>
          <aside className="hero-aside" aria-label="이번 주 측정 정보">
            <strong>이번 주 측정</strong>
            <ul className="hero-facts">
              <li>
                <span>측정 주</span>
                <span>{view.mode === 'preview' ? `예시 ${weekText}` : weekText}</span>
              </li>
              <li>
                <span>주간 기간</span>
                <span>{weekRng ?? '—'}</span>
              </li>
              <li>
                <span>데이터</span>
                <span>
                  출처:{' '}
                  <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">
                    GenRank.com <Icon name="arrow-up-right" size={11} />
                  </a>
                </span>
              </li>
              <li>
                <span>연결 상태</span>
                <span>
                  {view.mode === 'live'
                    ? view.runStatus === 'completed'
                      ? 'API 연결됨 · 이번 주 집계 완료'
                      : view.runStatus === 'running'
                        ? 'API 연결됨 · 이번 주 집계 중'
                        : view.runStatus === 'failed'
                          ? 'API 연결됨 · 집계 재시도 중'
                          : 'API 연결됨'
                    : '예시 구조 프리뷰'}
                </span>
              </li>
            </ul>
          </aside>
        </section>

        {view.preview ? <PreviewBanner /> : null}
        {view.error ? <ErrorPanel error={view.error} /> : null}

        <section className="section-block" id="make" aria-labelledby="make-title">
          <SectionHead
            index="01"
            kicker="질문별로 자세히 보기"
            title="AI가 어떤 질문에 무엇을 빠뜨렸는지 자세히 봅니다"
            note="장소 유형과 지역을 고르면, 질문마다 AI 답변 원문을 항목별로 대조한 결과가 열립니다."
          />
          <HomeSelector placeTypes={view.placeTypes} regions={view.regions} />
          <SourceLine
            weekStart={view.weekStart}
            href="https://www.genrank.com/ko-kr"
            hrefLabel="GenRank.com에서 보기"
            mode={view.mode}
          />
        </section>

        <section className="section-block" aria-labelledby="how-title">
          <SectionHead index="02" kicker="어떻게 동작하나" title="세 단계, 서버에서 끝납니다" />
          <div className="steps">
            <div className="step">
              <span className="step-num">STEP 1</span>
              <h3 className="step-title">AI 답변 원문을 읽습니다</h3>
              <p className="step-body">
                GenRank.com API v2의 <code>/questions/&#123;slug&#125;/results</code>에서 측정 주마다 ChatGPT·네이버 AI·Claude·Gemini·구글 AI 개요 등 AI
                서비스가 실제로 준 답변 원문을 가져옵니다. 순위가 아니라 <strong>문장</strong>을 읽습니다.
              </p>
            </div>
            <div className="step">
              <span className="step-num">STEP 2</span>
              <h3 className="step-title">안전 항목과 대조합니다</h3>
              <p className="step-body">
                답변에 비상구·완강기·소화기·지진 대피·위생·알레르기·접근성 같은 항목이 언급됐는지, 반대로 “없다·불가”처럼
                부정적으로만 나왔는지 판별합니다. 언급이 없으면 <strong>미언급 · 직접 확인</strong>으로 표시합니다.
              </p>
            </div>
            <div className="step">
              <span className="step-num">STEP 3</span>
              <h3 className="step-title">점검표로 저장·공유·인쇄</h3>
              <p className="step-body">
                체크 상태는 내 브라우저에 저장되고, 공유 링크에는 체크한 항목이 담깁니다. 요약 텍스트 복사와 인쇄·PDF
                출력으로 현장에서 그대로 쓸 수 있습니다. 당신의 예약이나 결제에 손대지 않습니다.
              </p>
            </div>
          </div>
        </section>

        <section className="section-block" aria-labelledby="why-title">
          <SectionHead
            index="03"
            kicker="왜 필요한가"
            title="AI 추천은 취향을 잘 말하지만, 안전은 잘 말하지 않습니다"
          />
          <div className="two-col" style={{ paddingTop: 0 }}>
            <div>
              <p className="page-lede" style={{ marginTop: 0, maxWidth: 'none' }}>
                “아이와 가기 좋은 호텔”, “부모님 모시고 가기 좋은 식당” 같은 질문에 AI는 객실 크기, 조식, 주차, 분위기를
                말합니다. 그러나 <strong>그 건물에 완강기가 있는지, 비상구가 막혀 있지 않은지, 위생등급이 무엇인지,
                메뉴에 알레르기 유발물질이 있는지</strong>는 답변에 거의 나오지 않습니다.
              </p>
              <p className="page-lede">
                AI가 말하지 않았다는 사실은 “안전하다”는 뜻도, “위험하다”는 뜻도 아닙니다. 그냥 <strong>아무도 확인하지
                않았다</strong>는 뜻입니다. 퇴실 전 체크는 그 빈칸만 골라, 예약 전에 사람이 물어볼 질문으로 바꿉니다.
              </p>
            </div>
            <ul className="q-list" style={{ borderTop: '1px solid var(--ink)' }}>
              <li className="q-row" style={{ gridTemplateColumns: '1fr', padding: '16px 0' }}>
                <div>
                  <span className="q-kicker">AI가 자주 말하는 것</span>
                  <p style={{ fontFamily: 'var(--serif)', fontWeight: 700, fontSize: 18 }}>
                    객실 크기 · 조식 · 주차 · 전망 · 가격 · 후기
                  </p>
                </div>
              </li>
              <li className="q-row" style={{ gridTemplateColumns: '1fr', padding: '16px 0' }}>
                <div>
                  <span className="q-kicker">AI가 거의 말하지 않는 것</span>
                  <p style={{ fontFamily: 'var(--serif)', fontWeight: 700, fontSize: 18, color: 'var(--accent)' }}>
                    비상구 · 완강기 · 소화기 · 지진 대피장소 · 위생등급 · 알레르기 · 경사로
                  </p>
                </div>
              </li>
              <li className="q-row" style={{ gridTemplateColumns: '1fr', padding: '16px 0', borderBottom: 0 }}>
                <div>
                  <span className="q-kicker">그래서 이 도구가 하는 일</span>
                  <p style={{ fontFamily: 'var(--serif)', fontWeight: 700, fontSize: 18 }}>
                    빈칸을 찾아, 전화·현장에서 확인할 항목으로 바꿉니다
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </section>

        <section className="section-block" id="standards" aria-labelledby="standards-title">
          <SectionHead
            index="04"
            kicker="공공 기준"
            title="어떤 기준과 대조하는가"
            note="각 항목은 법령·행정안전부 행동요령·식약처 수칙에서 가져왔습니다. 기준은 바뀔 수 있으므로 링크한 원문에서 대상과 시행일을 확인하세요."
          />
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
        </section>

        <section className="section-block" style={{ paddingBottom: 24 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p className="eyebrow eyebrow-accent">5분이면 끝납니다</p>
              <h2 className="section-title" style={{ marginTop: 4 }}>
                예약 전에, AI가 빼먹은 것부터 확인하세요.
              </h2>
            </div>
            <Link href="/quick/stay" className="btn btn-primary">
              점검표 만들기 <Icon name="arrow-right" size={18} />
            </Link>
          </div>
        </section>
      </div>
    </>
  )
}
