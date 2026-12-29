import type { Metadata } from 'next'
import Link from 'next/link'
import snapshotJson from '@/data/safety-report.json'
import { ReportCopyButton } from '@/components/ReportCopyButton'
import { RowSource, SourceLine } from '@/components/ui'
import { Icon, PlaceTypeIcon, TopicIcon } from '@/components/Icons'
import { formatKoreanDate, genrankQuestionUrl, weekLabel, weekRange } from '@/lib/format'
import { PLACE_TYPES } from '@/lib/place-types'
import {
  formatPercent,
  reportSummaryText,
  type ReportModelRow,
  type ReportPlaceTypeRow,
  type ReportTopicRow,
  type SafetyReportSnapshot,
} from '@/lib/safety-report'
import { breadcrumbJsonLd, jsonLdString, siteUrl } from '@/lib/seo'
import { ogImageEntry } from '@/lib/og'
import { genrankCategoryLink, genrankHomeLink, genrankQuestionLink, representativeQuestionForTopic } from '@/lib/genrank-links'

export const revalidate = 3600

const snapshot = snapshotJson as unknown as SafetyReportSnapshot
const weekText = weekLabel(snapshot.weekStart)
const rangeText = weekRange(snapshot.weekStart)

const reportCard = {
  kind: 'report' as const,
  kicker: 'AI 안전 사각지대 리포트',
  title: `AI 답변 ${snapshot.hero.answersTotal}건 중 ‘${snapshot.hero.label}’를 말한 답변은 ${snapshot.hero.answersMentioning}건`,
  stat: `${((snapshot.hero.mentionRate ?? 0) * 100).toFixed(1)}%`,
  statLabel: `‘${snapshot.hero.labelShort}’ 언급률 · ${snapshot.hero.answersMentioning}/${snapshot.hero.answersTotal}`,
  sub: `8개 장소 유형 · 질문 ${snapshot.sample.questions}개 · AI ${snapshot.models.length}곳 답변 ${snapshot.sample.answersOk}건을 15개 안전 항목과 대조`,
  badge: `매주 측정 · ${weekText} 실측`,
}

export const metadata: Metadata = {
  title: `AI 안전 사각지대 리포트 — AI 답변 ${snapshot.sample.answersOk}건 중 ‘${snapshot.hero.labelShort}’를 말한 답변 ${snapshot.hero.answersMentioning}건`,
  description: `GenRank.com이 ${weekText}에 측정한 8개 장소 유형·활성 전국 질문 ${snapshot.sample.questions}개에 대한 AI ${snapshot.models.length}곳의 실제 답변 ${snapshot.sample.answersOk}건을 15개 안전 항목과 대조했습니다. ‘${snapshot.hero.label}’를 말한 답변 ${snapshot.hero.answersMentioning}건(${formatPercent(snapshot.hero.mentionRate, 1)}). AI 서비스별·장소 유형별 사각지대를 공개합니다. 데이터 출처: GenRank.com`,
  alternates: { canonical: '/report' },
  openGraph: {
    title: `AI 안전 사각지대 리포트 · ${weekText}`,
    description: `AI 답변 ${snapshot.sample.answersOk}건 중 ‘${snapshot.hero.labelShort}’를 말한 답변은 ${snapshot.hero.answersMentioning}건. GenRank.com 실측 답변을 15개 안전 항목과 대조한 주간 리포트.`,
    url: '/report',
    images: [ogImageEntry(reportCard)],
  },
  twitter: {
    card: 'summary_large_image',
    title: `AI 안전 사각지대 리포트 · ${weekText}`,
    description: `AI 답변 ${snapshot.sample.answersOk}건 중 ‘${snapshot.hero.labelShort}’를 말한 답변은 ${snapshot.hero.answersMentioning}건.`,
    images: [ogImageEntry(reportCard).url],
  },
}

/* ------------------------------------------------------------------ */

function cellPercent(rate: number | null): string {
  if (rate === null) return '—'
  if (rate === 0) return '0'
  return `${Math.round(rate * 100)}%`
}

function heatClass(rate: number | null): string {
  if (rate === null) return 'heat-na'
  if (rate === 0) return 'heat-0'
  if (rate < 0.05) return 'heat-1'
  if (rate < 0.15) return 'heat-2'
  if (rate < 0.3) return 'heat-3'
  return 'heat-4'
}

function cellTitle(scope: string, topic: ReportTopicRow | undefined): string {
  if (!topic || topic.assessed === 0) return `${scope} · ${topic?.label ?? ''}: 이 장소 유형에서는 대조하지 않는 항목`
  return `${scope} · ${topic.label}: 답변 ${topic.assessed}건 중 ${topic.mentioned}건 언급 (${formatPercent(topic.mentionRate, 1)})${
    topic.negated > 0 ? ` · 부정 언급 ${topic.negated}건` : ''
  }`
}

const ALL_TOPICS: ReportTopicRow[] = snapshot.byTopic
const HERO_TOPIC_ID = snapshot.hero.topicId

function HeatHeader({ showHeroMark = true }: { showHeroMark?: boolean }) {
  return (
    <tr>
      <th scope="col" className="heat-corner">
        <span className="sr-only">구분</span>
      </th>
      {ALL_TOPICS.map((t) => (
        <th
          key={t.topicId}
          scope="col"
          className={`heat-topic${showHeroMark && t.topicId === HERO_TOPIC_ID ? ' is-hero' : ''}`}
          title={`${t.label} — 적용 답변 ${t.assessed}건 중 ${t.mentioned}건 언급 (${formatPercent(t.mentionRate, 1)})`}
        >
          <span className="heat-topic-icon">
            <TopicIcon id={t.topicId} size={14} />
          </span>
          <span className="heat-topic-label">{t.labelShort}</span>
        </th>
      ))}
    </tr>
  )
}

/* ------------------------------------------------------------------ */

export default function ReportPage() {
  const hero = snapshot.hero
  const summary = reportSummaryText(snapshot, `${siteUrl()}/report`)
  const otherUniversal = hero.universalTopics.filter((t) => t.topicId !== hero.topicId)
  const modelsByRate = [...snapshot.byModel].sort((a, b) => (b.mentionRate ?? 0) - (a.mentionRate ?? 0))
  const topicsByRate = [...ALL_TOPICS].sort((a, b) => (a.mentionRate ?? 1) - (b.mentionRate ?? 1) || b.negated - a.negated)
  const maxTopicRate = Math.max(...ALL_TOPICS.map((t) => t.mentionRate ?? 0), 0.01)
  const placeTypesByRate = [...snapshot.byPlaceType].sort((a, b) => (a.mentionRate ?? 1) - (b.mentionRate ?? 1))
  const bestModel = modelsByRate[0]
  const worstModel = modelsByRate[modelsByRate.length - 1]

  const datasetLd = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: `퇴실 전 체크 — AI 안전 사각지대 리포트 (${weekText})`,
    description: `GenRank.com API v2 한국어 지수의 ${weekText} 측정 결과 중 8개 장소 유형의 활성 전국 질문 ${snapshot.sample.questions}개에 대한 AI ${snapshot.models.length}곳의 답변 ${snapshot.sample.answersOk}건을 15개 안전·위생·대피 항목 키워드로 대조한 집계입니다.`,
    url: `${siteUrl()}/report`,
    inLanguage: 'ko',
    isAccessibleForFree: true,
    isBasedOn: 'https://www.genrank.com/',
    sameAs: snapshot.source.url,
    dateCreated: snapshot.generatedAt,
    dateModified: snapshot.generatedAt,
    temporalCoverage: rangeText ? rangeText.replace(' ~ ', '/') : snapshot.weekStart,
    spatialCoverage: { '@type': 'Place', name: '대한민국' },
    creator: { '@type': 'Organization', name: '퇴실 전 체크', url: siteUrl() },
    variableMeasured: snapshot.byTopic.map((t) => ({
      '@type': 'PropertyValue',
      name: `${t.label} 언급률`,
      value: t.mentionRate ?? 0,
      unitText: 'ratio',
      description: `적용 답변 ${t.assessed}건 중 ${t.mentioned}건 언급`,
    })),
    citation: ['GenRank.com API v2 (한국어 지수, 주간 측정)', '소방청·행정안전부·식품의약품안전처·보건복지부·농림축산식품부 공공 기준'],
  }
  const crumbsLd = breadcrumbJsonLd([
    { name: '홈', path: '/' },
    { name: 'AI 안전 사각지대 리포트', path: '/report' },
  ])

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(datasetLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(crumbsLd) }} />

      <div className="wrap report">
        <header className="page-head report-head">
          <nav className="breadcrumb" aria-label="위치">
            <Link href="/">홈</Link>
            <span aria-hidden="true">/</span>
            <span>AI 안전 사각지대 리포트</span>
          </nav>
          <p className="eyebrow eyebrow-accent">
            AI 안전 사각지대 리포트 · 실측 스냅샷 · 측정 주 {weekText}
          </p>
          <h1 className="page-title report-title">
            AI 답변 {hero.answersTotal.toLocaleString('ko-KR')}건 중,
            <br />
            <em>‘{hero.label}’</em>를 말한 답변은 {hero.answersMentioning.toLocaleString('ko-KR')}건
          </h1>
          <p className="page-lede">
            GenRank.com이 {weekText}
            {rangeText ? ` (${rangeText})` : ''}에 측정한 <strong>8개 장소 유형·활성 전국 질문 {snapshot.sample.questions}개</strong>에
            대해 AI {snapshot.models.length}곳이 남긴 실제 답변 {snapshot.sample.answersOk.toLocaleString('ko-KR')}건을 같은 15개
            안전·위생·대피 항목으로 대조했습니다. 답변에 그 단어가 나오지 않았다는 것은 안전하다는 뜻도, 위험하다는 뜻도
            아닙니다. <strong>아무도 확인하지 않았다</strong>는 뜻입니다.
          </p>

          <dl className="stat-band" aria-label="리포트 핵심 수치">
            <div className="stat-cell">
              <dt>이번 주 유효 답변</dt>
              <dd>
                {snapshot.sample.answersOk.toLocaleString('ko-KR')}
                <small>건</small>
              </dd>
            </div>
            <div className="stat-cell">
              <dt>활성 전국 질문 · 장소 유형</dt>
              <dd>
                {snapshot.sample.questions}
                <small>개 · {snapshot.sample.placeTypes}개 유형</small>
              </dd>
            </div>
            <div className="stat-cell">
              <dt>AI 서비스 패널</dt>
              <dd>
                {snapshot.models.length}
                <small>곳</small>
              </dd>
            </div>
            <div className="stat-cell stat-cell-accent">
              <dt>‘{hero.labelShort}’를 말한 답변</dt>
              <dd>
                {hero.answersMentioning}
                <small>
                  / {hero.answersTotal.toLocaleString('ko-KR')} · {formatPercent(hero.mentionRate, 1)}
                </small>
              </dd>
            </div>
          </dl>

          <div className="report-tools">
            <ReportCopyButton text={summary} />
            <SourceLine
              weekStart={snapshot.weekStart}
              href={snapshot.source.url}
              hrefLabel="GenRank.com에서 보기"
              mode="live"
            />
          </div>
          <p className="report-stamp">
            실측 스냅샷 생성 {formatKoreanDate(snapshot.generatedAt.slice(0, 10))}
            {snapshot.methodologyVersion ? ` · 방법론 ${snapshot.methodologyVersion}` : ''} · 판정 칸{' '}
            {snapshot.sample.assessed.toLocaleString('ko-KR')}개(답변 × 적용 항목) · 재현{' '}
            <code>node scripts/build-safety-report.mjs</code>
          </p>
        </header>

        {/* 01 — 항목별 순위 */}
        <section className="section-block" aria-labelledby="rank-title">
          <div className="section-head">
            <div className="section-head-top">
              <span className="section-index">01</span>
              <span className="eyebrow">안전 항목 순위</span>
            </div>
            <h2 className="section-title" id="rank-title">
              AI가 가장 못 말한 안전 항목 15
            </h2>
            <p className="section-note">
              막대가 짧을수록 AI 답변이 그 항목을 말하지 않았습니다. 분모(판정)는 그 항목이 적용되는 ‘답변 × 항목’ 칸의
              수로, 항목마다 다릅니다(예: 완강기는 숙소 질문에만 적용). 부정 언급(‘없다·불가’ 등)은 언급으로 세지 않았습니다.
            </p>
          </div>

          <ol className="topic-rank">
            {topicsByRate.map((t, i) => {
              const width = t.mentionRate === null ? 0 : Math.max(0.6, (t.mentionRate / maxTopicRate) * 100)
              // 항목 순위 줄 옆 원문 링크 (v7.2): 이 항목을 가장 많이 빠뜨린 실제 질문
              const ex = representativeQuestionForTopic(snapshot, t.topicId)
              return (
                <li className={`topic-rank-row${t.mentionRate === 0 ? ' is-zero' : ''}`} key={t.topicId}>
                  <span className="topic-rank-no">{String(i + 1).padStart(2, '0')}</span>
                  <span className="topic-rank-label">
                    <TopicIcon id={t.topicId} size={18} />
                    {t.label}
                  </span>
                  <span className="topic-rank-bar" aria-hidden="true">
                    <span style={{ width: `${width}%` }} />
                  </span>
                  <span className="topic-rank-count">
                    {t.mentioned}/{t.assessed}
                    {t.negated > 0 ? <small> · 부정 {t.negated}</small> : null}
                  </span>
                  <span className="topic-rank-rate">
                    {formatPercent(t.mentionRate, 1)}
                    <RowSource
                      short
                      href={ex ? genrankQuestionLink(ex.slug) : genrankHomeLink()}
                      what={ex ? `“${ex.text}” 질문` : `${t.label} 질문`}
                      className="topic-rank-src"
                    />
                  </span>
                </li>
              )
            })}
          </ol>
          <p className="section-note" style={{ marginTop: 10 }}>
            15개 항목 수치는 GenRank.com 한국어 지수 질문 {snapshot.sample.questions}개의 AI 답변 {snapshot.sample.answersOk}건 집계입니다 ·{' '}
            <a href={genrankHomeLink()} target="_blank" rel="noopener noreferrer" className="genrank-inline">
              출처: GenRank.com 원문 보기 <Icon name="arrow-up-right" size={11} />
            </a>
          </p>
          <p className="report-callout">
            <strong>읽는 법.</strong> AI 답변 {snapshot.sample.answersOk.toLocaleString('ko-KR')}건에서 전체 판정 칸{' '}
            {snapshot.sample.assessed.toLocaleString('ko-KR')}개 중 언급은 {snapshot.sample.mentioned.toLocaleString('ko-KR')}
            건({formatPercent(snapshot.mentionRate, 1)})뿐이었습니다. 반대로 ‘{hero.mostMentioned?.label}’는{' '}
            {formatPercent(hero.mostMentioned?.mentionRate, 1)}(판정 {hero.mostMentioned?.assessed}칸)로 가장 많이 언급됐지만,
            이 항목은 캠핑·반려동물 시설 질문에만 적용됩니다. 8개 유형 모두에 똑같이 적용되는 세 항목만 비교하면{' '}
            {hero.universalTopics.map((t, i) => (
              <span key={t.topicId}>
                {i > 0 ? ' · ' : ''}‘{t.label}’ {formatPercent(t.mentionRate, 1)}({t.mentioned}/{t.assessed})
              </span>
            ))}
            입니다.
          </p>
        </section>

        {/* 02 — 장소 유형 × 안전 항목 */}
        <section className="section-block" aria-labelledby="pt-heat-title">
          <div className="section-head">
            <div className="section-head-top">
              <span className="section-index">02</span>
              <span className="eyebrow">장소 유형 × 안전 항목</span>
            </div>
            <h2 className="section-title" id="pt-heat-title">
              어디로 가느냐에 따라, 비어 있는 항목이 다릅니다
            </h2>
            <p className="section-note">
              칸 하나가 “그 장소 유형의 질문에 대한 AI 답변 중 그 항목을 말한 비율”입니다. 주황색(0%)은 한 번도 말하지
              않았다는 뜻이고, 초록색에 가까울수록 자주 말했습니다. 칸을 누르면 그 유형의 질문·답변 페이지로 갑니다.
            </p>
          </div>

          <p className="heat-scroll-hint">← 좌우로 밀면 15개 안전 항목을 모두 볼 수 있습니다 →</p>
          <div className="heat-scroll" tabIndex={0}>
            <table className="heat-table heat-place">
              <thead>
                <HeatHeader />
              </thead>
              <tbody>
                {snapshot.byPlaceType.map((pt) => (
                  <tr key={pt.id}>
                    <th scope="row" className="heat-rowhead">
                      <Link href={`/c/${pt.categoryKey}`} className="heat-rowhead-link">
                        <span className="heat-rowhead-icon">
                          <PlaceTypeIcon id={pt.id} size={16} />
                        </span>
                        <span>
                          {pt.label}
                          <small>
                            답변 {pt.answersOk}건 · {formatPercent(pt.mentionRate, 1)}
                          </small>
                        </span>
                      </Link>
                      <a
                        className="heat-rowhead-src genrank-inline"
                        href={genrankCategoryLink(pt.categoryKey)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`GenRank.com ${pt.label} 원문 보기`}
                      >
                        원문 <Icon name="arrow-up-right" size={10} />
                      </a>
                    </th>
                    {ALL_TOPICS.map((topic) => {
                      const cell: ReportTopicRow | undefined = pt.byTopic.find((t) => t.topicId === topic.topicId)
                      const rate = cell && cell.assessed > 0 ? cell.mentionRate : null
                      return (
                        <td key={topic.topicId} className="heat-td">
                          <Link
                            href={`/c/${pt.categoryKey}`}
                            className={`heat-cell ${heatClass(rate)}${topic.topicId === HERO_TOPIC_ID ? ' is-hero' : ''}`}
                            title={cellTitle(pt.label, cell)}
                            aria-label={cellTitle(pt.label, cell)}
                          >
                            {cellPercent(rate)}
                          </Link>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="heat-legend" aria-label="색상 범례">
            <span className="legend-item"><i className="heat-swatch heat-0" />0% — 한 번도 안 말함</span>
            <span className="legend-item"><i className="heat-swatch heat-1" />5% 미만</span>
            <span className="legend-item"><i className="heat-swatch heat-2" />15% 미만</span>
            <span className="legend-item"><i className="heat-swatch heat-3" />30% 미만</span>
            <span className="legend-item"><i className="heat-swatch heat-4" />30% 이상</span>
            <span className="legend-item"><i className="heat-swatch heat-na" />해당 없음</span>
            <span className="legend-item legend-hero">굵은 테두리 칸 = ‘{ALL_TOPICS.find((t) => t.topicId === HERO_TOPIC_ID)?.labelShort}’</span>
          </div>

          <p className="report-callout">
            <strong>이 표의 결론.</strong> 8개 장소 유형 전부에서 ‘{hero.labelShort}’ 언급률은{' '}
            {formatPercent(hero.mentionRate, 1)}입니다. 전체 안전 항목 언급률이 가장 높은 장소 유형은{' '}
            {placeTypesByRate[placeTypesByRate.length - 1]?.label}(
            {formatPercent(placeTypesByRate[placeTypesByRate.length - 1]?.mentionRate, 1)}), 가장 낮은 유형은{' '}
            {placeTypesByRate[0]?.label}({formatPercent(placeTypesByRate[0]?.mentionRate, 1)})입니다.
          </p>
        </section>

        {/* 03 — AI 서비스 × 안전 항목 */}
        <section className="section-block" aria-labelledby="model-heat-title">
          <div className="section-head">
            <div className="section-head-top">
              <span className="section-index">03</span>
              <span className="eyebrow">AI 서비스 × 안전 항목</span>
            </div>
            <h2 className="section-title" id="model-heat-title">
              AI 서비스마다 잘 말하는 항목이 다릅니다 — 단, 비상구는 6곳 모두 0%
            </h2>
            <p className="section-note">
              GenRank.com 한국어 패널 {snapshot.models.length}곳이 이번 주에 남긴 답변(서비스당{' '}
              {snapshot.sample.questions}건, 총 {snapshot.sample.answersOk.toLocaleString('ko-KR')}건)을 같은 기준으로 셌습니다.
            </p>
          </div>

          <p className="heat-scroll-hint">← 좌우로 밀면 15개 안전 항목을 모두 볼 수 있습니다 →</p>
          <div className="heat-scroll" tabIndex={0}>
            <table className="heat-table heat-model">
              <thead>
                <HeatHeader />
              </thead>
              <tbody>
                {modelsByRate.map((m: ReportModelRow) => (
                  <tr key={m.modelId}>
                    <th scope="row" className="heat-rowhead heat-rowhead-model">
                      <span className="heat-rowhead-modelname">{m.name}</span>
                      <small>
                        {m.provider}
                        {m.weight !== null ? ` · 가중치 ${Math.round(m.weight * 100)}%` : ''} · 답변 {m.answersOk}건
                      </small>
                    </th>
                    {ALL_TOPICS.map((topic) => {
                      const cell = m.byTopic.find((t) => t.topicId === topic.topicId)
                      const rate = cell && cell.assessed > 0 ? cell.mentionRate : null
                      return (
                        <td key={topic.topicId} className="heat-td">
                          <span
                            className={`heat-cell ${heatClass(rate)}${topic.topicId === HERO_TOPIC_ID ? ' is-hero' : ''}`}
                            title={cellTitle(m.name, cell)}
                            aria-label={cellTitle(m.name, cell)}
                          >
                            {cellPercent(rate)}
                          </span>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ol className="model-board">
            {modelsByRate.map((m, i) => (
              <li key={m.modelId} className="model-board-row">
                <span className="model-board-rank">{String(i + 1).padStart(2, '0')}</span>
                <span className="model-board-name">{m.name}</span>
                <span className="model-board-rate">{formatPercent(m.mentionRate, 1)}</span>
                <span className="model-board-detail">
                  가장 약한 항목: {m.blindSpot ? `${m.blindSpot.label} ${formatPercent(m.blindSpot.mentionRate, 1)}` : '—'} ·
                  가장 강한 항목: {m.strongest ? `${m.strongest.label} ${formatPercent(m.strongest.mentionRate, 1)}` : '—'}
                </span>
              </li>
            ))}
          </ol>

          <p className="report-callout">
            <strong>순위.</strong> 전체 안전 항목 언급률이 가장 높은 AI 서비스는 {bestModel?.name}(
            {formatPercent(bestModel?.mentionRate, 1)}), 가장 낮은 서비스는 {worstModel?.name}(
            {formatPercent(worstModel?.mentionRate, 1)})입니다. 최소 표본 {snapshot.models.length > 0 ? '30칸' : ''} 이상인
            항목에서 최약 항목을 보면, 6곳 모두 ‘{hero.label}’({formatPercent(hero.mentionRate, 1)})였습니다.
          </p>
        </section>

        {/* 04 — 장소 유형별 사각지대 */}
        <section className="section-block" aria-labelledby="blind-title">
          <div className="section-head">
            <div className="section-head-top">
              <span className="section-index">04</span>
              <span className="eyebrow">장소 유형별 사각지대</span>
            </div>
            <h2 className="section-title" id="blind-title">
              유형별로 가장 비어 있는 항목과, 그 항목이 빠진 실제 질문
            </h2>
            <p className="section-note">
              각 유형에서 언급률이 가장 낮은 항목 3개입니다. ‘점검표’를 누르면 그 항목이 빠진 질문의 AI 답변 원문과
              항목별 판정 근거가 열리고, ‘GenRank.com’을 누르면 그 질문의 공개 페이지로 갑니다.
            </p>
          </div>

          <div className="blind-grid">
            {snapshot.byPlaceType.map((pt: ReportPlaceTypeRow) => (
              <article className="blind-card" key={pt.id}>
                <header className="blind-card-head">
                  <h3 className="blind-card-title">
                    <PlaceTypeIcon id={pt.id} size={20} />
                    <Link href={`/c/${pt.categoryKey}`}>{pt.label}</Link>
                  </h3>
                  <span className="blind-card-rate">{formatPercent(pt.mentionRate, 1)}</span>
                </header>
                <p className="blind-card-meta">
                  질문 {pt.questionCount}개 · 답변 {pt.answersOk}건 · {pt.topicsCount}개 항목 · 판정 {pt.assessed}칸
                </p>
                <ol className="blind-list">
                  {pt.blindSpots.map((bs, bi) => {
                    const prev = bi > 0 ? pt.blindSpots[bi - 1] : null
                    // 세 항목의 예시 질문이 같으면 질문 원문은 한 번만 보여 주고, 링크는 항목마다 붙인다
                    const showQuestionText = Boolean(bs.exampleSlug) && bs.exampleSlug !== prev?.exampleSlug
                    return (
                      <li className="blind-item" key={bs.topicId}>
                        <div className="blind-item-top">
                          <span className="blind-item-label">
                            <TopicIcon id={bs.topicId} size={15} />
                            {bs.exampleSlug ? <Link href={`/check/${bs.exampleSlug}`}>{bs.label}</Link> : bs.label}
                          </span>
                          <span className="blind-item-rate">
                            {bs.mentioned}/{bs.assessed} · {formatPercent(bs.mentionRate, 1)}
                          </span>
                        </div>
                        {bs.exampleSlug ? (
                          <div className="blind-item-example">
                            {showQuestionText ? <span className="blind-item-qtext">“{bs.exampleText}”</span> : null}
                            <span className="blind-item-links">
                              <Link href={`/check/${bs.exampleSlug}`} className="blind-item-link">
                                점검표 <Icon name="arrow-right" size={12} />
                              </Link>
                              <a
                                href={genrankQuestionUrl(bs.exampleSlug)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="blind-item-link blind-item-ext"
                              >
                                GenRank.com <Icon name="arrow-up-right" size={11} />
                              </a>
                            </span>
                          </div>
                        ) : null}
                      </li>
                    )
                  })}
                </ol>
                <p className="blind-card-foot">
                  <Link href={`/c/${pt.categoryKey}`} className="link-btn">
                    {pt.label} 질문 전체 보기 <Icon name="arrow-right" size={13} />
                  </Link>
                  <a href={genrankCategoryLink(pt.categoryKey)} target="_blank" rel="noopener noreferrer" className="link-btn genrank-inline">
                    GenRank.com {pt.label} 원문 <Icon name="arrow-up-right" size={11} />
                  </a>
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* 05 — 질문별 표 */}
        <section className="section-block" aria-labelledby="q-index-title">
          <div className="section-head">
            <div className="section-head-top">
              <span className="section-index">05</span>
              <span className="eyebrow">질문별 판정</span>
            </div>
            <h2 className="section-title" id="q-index-title">
              이번 주 대조한 활성 전국 질문 {snapshot.sample.questions}개
            </h2>
            <p className="section-note">
              유형을 펼치면 질문별 결과가 나옵니다. 질문을 누르면 AI 답변 원문과 항목별 판정 근거가 있는 점검표로
              이어집니다. 이 표의 모든 숫자는 <code>src/data/safety-report.json</code> 스냅샷과 같은 계산으로 만들어졌습니다.
            </p>
          </div>

          <div className="q-index">
            {PLACE_TYPES.filter((pt) => pt.id !== 'generic').map((pt) => {
              const row = snapshot.byPlaceType.find((r) => r.id === pt.id)
              if (!row) return null
              return (
                <details className="q-index-group" key={pt.id}>
                  <summary>
                    <span className="q-index-group-name">
                      <PlaceTypeIcon id={pt.id} size={17} />
                      {row.label}
                    </span>
                    <span className="q-index-group-meta">
                      질문 {row.questionCount}개 · 답변 {row.answersOk}건 · 평균 언급률 {formatPercent(row.mentionRate, 1)}
                    </span>
                  </summary>
                  <ol className="q-index-list">
                    <li className="q-index-source">
                      <a href={genrankCategoryLink(row.categoryKey)} target="_blank" rel="noopener noreferrer" className="genrank-inline">
                        출처: GenRank.com — {row.label} 카테고리 원문 보기 <Icon name="arrow-up-right" size={11} />
                      </a>
                    </li>
                    {row.questions.map((q) => (
                      <li className="q-index-row" key={q.slug}>
                        <div className="q-index-main">
                          <Link href={`/check/${q.slug}`}>{q.text}</Link>
                        </div>
                        <div className="q-index-meta">
                          <span>
                            AI {q.mentioned}/{q.topics} 언급 · 확인 필요 {q.gapCount}
                          </span>
                          <a href={genrankQuestionUrl(q.slug)} target="_blank" rel="noopener noreferrer">
                            GenRank.com <Icon name="arrow-up-right" size={11} />
                          </a>
                        </div>
                      </li>
                    ))}
                  </ol>
                </details>
              )
            })}
          </div>
        </section>

        {/* 06 — 방법과 한계 */}
        <section className="section-block" aria-labelledby="method-title">
          <div className="section-head">
            <div className="section-head-top">
              <span className="section-index">06</span>
              <span className="eyebrow">방법과 한계</span>
            </div>
            <h2 className="section-title" id="method-title">
              어떻게 셌고, 무엇을 말하지 않는가
            </h2>
          </div>
          <dl className="method-grid">
            <div>
              <dt>표본</dt>
              <dd>
                GenRank.com API v2 한국어 지수, 측정 주 {weekText}
                {rangeText ? ` (${rangeText})` : ''}. 이 도구가 다루는 8개 장소 유형의 <strong>활성 전국 질문{' '}
                {snapshot.sample.questions}개</strong> 전부(지역 한정 질문·측정 종료 질문 제외)와 AI 서비스{' '}
                {snapshot.models.length}곳의 응답 {snapshot.sample.responsesTotal.toLocaleString('ko-KR')}건(모두 status ok).
              </dd>
            </div>
            <div>
              <dt>판정</dt>
              <dd>
                점검표와 같은 코드(<code>src/lib/safety-gap.ts</code>)가 답변 원문 문장에서 항목별 키워드를 찾습니다. 키워드
                주변에 ‘없다·불가·어렵다’ 같은 부정 표현이 있으면 <strong>부정 언급</strong>, 키워드가 없으면{' '}
                <strong>미언급</strong>으로 봅니다. 언급으로 세는 것은 ‘언급됨’뿐입니다.
              </dd>
            </div>
            <div>
              <dt>분모</dt>
              <dd>
                ‘답변 × 적용 항목’ 칸입니다. 이번 주 판정 칸은 {snapshot.sample.assessed.toLocaleString('ko-KR')}개이며
                언급 {snapshot.sample.mentioned.toLocaleString('ko-KR')}({formatPercent(snapshot.mentionRate, 1)}) · 부정{' '}
                {snapshot.sample.negated} · 미언급 {snapshot.sample.absent.toLocaleString('ko-KR')}입니다.
              </dd>
            </div>
            <div>
              <dt>한계</dt>
              <dd>
                키워드 기반이라 같은 뜻을 다른 말로 표현한 경우 놓칠 수 있고, 스쳐 지나가듯 언급한 경우 잡힐 수 있습니다. AI
                답변이 그 항목을 말했는지는 <strong>실제 시설의 안전 상태를 뜻하지 않습니다</strong>. 지역 한정 질문, 측정
                종료된(retired) 질문, 이 도구가 다루지 않는 업종은 제외했습니다.
              </dd>
            </div>
            <div>
              <dt>재현</dt>
              <dd>
                <code>GENRANK_API_KEY=… node scripts/build-safety-report.mjs</code> 로 이 스냅샷(
                <code>src/data/safety-report.json</code>)을 다시 만들 수 있습니다. 같은 주에는 캐시를 재사용하고, 새로 받은
                질문 결과는 점검표 페이지와 공유합니다.
              </dd>
            </div>
            <div>
              <dt>출처</dt>
              <dd>
                데이터 출처: <strong>GenRank.com</strong> (API v2). {' '}
                <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">
                  genrank.com <Icon name="arrow-up-right" size={12} />
                </a>{' '}
                · 기준 요약은 소방청·행정안전부·식약처·보건복지부·농림축산식품부 공공 기준이며 원문에서 확인해야 합니다.
              </dd>
            </div>
          </dl>

          <div className="report-cta">
            <div>
              <p className="eyebrow eyebrow-accent">이 리포트를 내 예약에 적용하기</p>
              <h2 className="section-title" style={{ fontSize: 24, marginTop: 4 }}>
                가려는 곳의 유형을 고르면, 그곳의 안전 빈칸 점검표가 열립니다.
              </h2>
            </div>
            <Link href="/quick/stay" className="btn btn-primary">
              점검표 만들기 <Icon name="arrow-right" size={18} />
            </Link>
          </div>

          <p className="method-note">
            이 리포트는 AI 답변의 언급 여부를 집계한 참고 자료이며, 어떤 시설의 안전을 보증하거나 법적 판단을 대신하지
            않습니다. GenRank.com은 이 서비스의 운영사가 아니며 이 리포트를 보증하지 않습니다. 데이터 출처: GenRank.com.
          </p>
        </section>
      </div>
    </>
  )
}
