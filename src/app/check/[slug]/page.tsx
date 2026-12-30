import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChecklistPanel, type ChecklistItem } from '@/components/ChecklistPanel'
import { ModelCoverageStrip } from '@/components/ModelCoverageStrip'
import { VerifyLinks } from '@/components/VerifyLinks'
import { DepartureAlarm } from '@/components/DepartureAlarm'
import { findSavedCheck, SavedCheck } from '@/components/SavedCheck'
import { WeeklyBadge } from '@/components/WeeklyBadge'
import { ErrorPanel, PreviewBanner, RowSource, SourceLine, StateStamp, StatusNotice } from '@/components/ui'
import { EmptyState } from '@/components/EmptyState'
import { Icon, TopicIcon } from '@/components/Icons'
import { answersEmptyCopy } from '@/lib/empty-state'
import { loadCheckView } from '@/lib/views'
import { weekLabel, formatMeasuredAt } from '@/lib/format'
import { stateLabel, summarizeGap } from '@/lib/safety-gap'
import { standardsForTopic } from '@/lib/safety-standards'
import { placeTypeById, placeTypeForCategoryKeys } from '@/lib/place-types'
import { breadcrumbJsonLd, jsonLdString } from '@/lib/seo'
import { ogImageEntry } from '@/lib/og'
import { genrankCategoryLink, genrankEntityLink, genrankQuestionLink } from '@/lib/genrank-links'

export const revalidate = 3600

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ r?: string }>
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params
  const { r } = await searchParams
  const view = await loadCheckView(slug, r)
  // API 가 응답하지 않아도 저장된 집계에 있는 질문이면 주소 대신 질문 문장을 제목으로 쓴다
  const title = view.report ? view.questionText : (findSavedCheck(slug)?.row.text ?? view.questionText)
  // 답변이 0건이면 '0개 미언급'으로 읽히는 숫자를 제목·설명에 쓰지 않는다
  const counted = view.report && view.report.answersOk > 0 ? view.report : null
  const gaps = view.report ? view.report.absentCount + view.report.negatedCount : 0
  const description = counted
    ? `"${view.questionText}"에 대한 AI 답변에서 안전 항목 ${view.topics.length}개 중 ${gaps}개가 언급되지 않았거나 부정적으로만 나왔습니다. 현장에서 확인할 점검표로 저장·공유하세요. 측정 주 ${weekLabel(view.weekStart)}. 데이터 출처: GenRank.com`
    : `"${title}"에 대한 AI 답변의 안전·위생·대피 언급을 공공 기준과 대조하는 현장 점검표. 데이터 출처: GenRank.com`
  const url = `/check/${slug}`
  const og = ogImageEntry({
    kind: 'check',
    kicker: '퇴실 전 점검표',
    title,
    stat: counted ? `${gaps}/${view.topics.length}` : '',
    statLabel: counted ? `안전 항목 중 직접 확인 필요 · AI 답변 ${counted.answersOk}곳` : '',
    sub: counted
      ? `AI가 언급한 항목 ${counted.mentionedCount}개 · 빠진 항목 ${gaps}개 · 측정 주 ${weekLabel(view.weekStart)}`
      : 'AI 답변에서 빠진 안전·위생·대피 항목을 공공 기준과 대조합니다',
    badge: `매주 측정 · ${weekLabel(view.weekStart)} 실측`,
  })
  return {
    title: `${title} — 퇴실 전 점검표`,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${title} · 퇴실 전 체크`,
      description,
      url,
      images: [og],
    },
    twitter: { card: 'summary_large_image', title: `${title} · 퇴실 전 체크`, description, images: [og.url] },
  }
}

export default async function CheckPage({ params, searchParams }: Props) {
  const { slug } = await params
  const { r } = await searchParams
  const view = await loadCheckView(slug, r)

  if (!view.report) {
    const saved = findSavedCheck(slug)
    // 저장된 집계에도 없는 슬러그는 404 로 처리한다(오류 패널은 401·429·503 같은 연결 문제에만)
    if (!view.error || (!saved && (view.preview || view.errorKind === 'NOT_FOUND'))) notFound()
    return (
      <div className="wrap">
        <header className="page-head">
          <nav className="breadcrumb" aria-label="위치">
            <Link href="/">홈</Link>
            <span aria-hidden="true">/</span>
            <span>점검표</span>
          </nav>
          <p className="eyebrow eyebrow-accent">퇴실 전 점검표</p>
          <h1 className="page-title" style={{ marginTop: 8 }}>
            {saved?.row.text ?? '점검표를 불러오지 못했습니다'}
          </h1>
          <SourceLine weekStart={null} href={view.genrankUrl} mode={view.mode} />
        </header>
        <SavedCheck slug={slug} />
        <ErrorPanel error={view.error} genrankUrl={view.genrankUrl} />
        <p style={{ marginTop: 16 }}>
          <Link href="/" className="link-btn">
            홈에서 다른 장소 유형 고르기
          </Link>
        </p>
      </div>
    )
  }

  const report = view.report
  const placeType = placeTypeById(view.placeTypeId) ?? placeTypeForCategoryKeys([view.placeTypeId])
  const categoryKey = placeType?.categoryKey || ''
  const categoryHref = categoryKey
    ? view.region
      ? `/c/${categoryKey}/r/${view.region.slug}`
      : `/c/${categoryKey}`
    : '/'

  const items: ChecklistItem[] = view.topics.map((topic) => {
    const finding = report.findings.find((f) => f.topicId === topic.id)
    const std = standardsForTopic(topic.id)[0]
    return {
      id: topic.id,
      label: topic.label,
      why: topic.why,
      check: topic.check,
      state: finding?.state ?? 'no_data',
      answersOk: report.answersOk,
      mentionedModels: finding?.mentionedModels.length ?? 0,
      standardTitle: std ? std.title : '',
      standardAuthority: std ? std.authority : '',
      standardUrl: std ? std.url : '',
    }
  })

  const placeHref = (placeSlug: string) => {
    const p = new URLSearchParams()
    p.set('from', view.slug)
    if (view.region) p.set('r', view.region.slug)
    return `/p/${placeSlug}?${p.toString()}`
  }

  const gapCount = report.absentCount + report.negatedCount

  const crumbsLd = breadcrumbJsonLd([
    { name: '홈', path: '/' },
    { name: placeType?.label ?? '장소 유형', path: categoryHref },
    { name: view.questionText, path: `/check/${view.slug}` },
  ])

  return (
    <div className="wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(crumbsLd) }} />
      <header className="page-head">
        <nav className="breadcrumb" aria-label="위치">
          <Link href="/">홈</Link>
          <span aria-hidden="true">/</span>
          <Link href={categoryHref}>{placeType?.label ?? '장소'}</Link>
          <span aria-hidden="true">/</span>
          <span>점검표</span>
        </nav>
        <p className="eyebrow eyebrow-accent">
          퇴실 전 점검표 · {placeType?.label ?? '시설'} · 안전 항목 {view.topics.length}개
        </p>
        <h1 className="page-title" style={{ marginTop: 8 }}>
          {view.questionText}
        </h1>
        <div className="region-bar">
          {view.region ? (
            <>
              <span className="region-chip">
                <Icon name="pin" size={14} /> {view.region.name} 지역 질문
              </span>
              <Link href={`/check/${view.slug}`} className="link-btn">
                전국 질문으로 보기
              </Link>
            </>
          ) : (
            <span className="muted">전국 질문 기준 · 이 질문을 추천받았다면 예약 버튼 누르기 전에 아래를 확인하세요.</span>
          )}
        </div>
        <SourceLine weekStart={view.weekStart} href={view.genrankUrl} mode={view.mode} hrefLabel="GenRank.com에서 이 질문 보기" />
        <WeeklyBadge weekStart={view.weekStart} />
      </header>

      {view.preview ? <PreviewBanner /> : null}
      {view.notice && !view.preview ? <StatusNotice notice={view.notice} /> : null}

      {report.answersOk === 0 ? <EmptyState copy={answersEmptyCopy(view.placeTypeId)} /> : null}

      <div className="check-layout">
        <div className="check-main">
          {report.answersOk > 0 ? (
          <p className="page-lede" style={{ marginTop: 0, maxWidth: 'none' }}>
            AI 답변 {report.answersOk}곳
            {report.answersAnalyzed > report.answersOk ? `(응답 없음 ${report.answersAnalyzed - report.answersOk}곳)` : ''}의 답을
            살펴보니, 안전 항목 {view.topics.length}개 중 <strong>{report.mentionedCount}개는 언급</strong>됐고{' '}
            <strong style={{ color: 'var(--accent)' }}>
              {gapCount}개({report.absentCount}개 미언급{report.negatedCount > 0 ? `, ${report.negatedCount}개 부정 언급` : ''})는 직접
              확인이 필요
            </strong>
            합니다.
          </p>
          ) : null}

          <ModelCoverageStrip
            rows={view.modelCoverage}
            topicsCount={view.topics.length}
            sourceUrl={view.genrankUrl}
            sourceName={view.questionText}
          />

          <h2 className="section-title" style={{ fontSize: 24, margin: '26px 0 6px' }}>
            AI가 언급한 항목, 빠진 항목
          </h2>
          <p className="ledger-source">
            항목별 판정은 이 질문의 GenRank.com AI 답변 원문을 키워드로 대조한 것입니다 ·{' '}
            <a href={view.genrankUrl} target="_blank" rel="noopener noreferrer" className="genrank-inline">
              질문 원문 <Icon name="arrow-up-right" size={11} />
            </a>
            {categoryKey ? (
              <>
                {' · '}
                <a href={genrankCategoryLink(categoryKey)} target="_blank" rel="noopener noreferrer" className="genrank-inline">
                  {placeType?.label ?? '유형'} 카테고리 원문 <Icon name="arrow-up-right" size={11} />
                </a>
              </>
            ) : null}
          </p>
          <ol className="ledger">
            {view.topics.map((topic, idx) => {
              const finding = report.findings.find((f) => f.topicId === topic.id)
              const state = finding?.state ?? 'no_data'
              const standards = standardsForTopic(topic.id)
              const ev = finding?.evidence ?? []
              const shown = [...ev].sort((a, b) => (a.state === b.state ? 0 : a.state === 'mentioned' ? -1 : 1)).slice(0, 3)
              return (
                <li className="ledger-row" key={topic.id}>
                  <span className="ledger-no">{String(idx + 1).padStart(2, '0')}</span>
                  <div>
                    <div className="ledger-head">
                      <h3 className="ledger-label">
                        <TopicIcon id={topic.id} size={20} />
                        {topic.label}
                      </h3>
                      <StateStamp state={state} />
                      {finding && state !== 'no_data' ? (
                        <span className="q-coverage" style={{ fontSize: 12 }}>
                          AI {finding.mentionedModels.length}/{report.answersOk}곳 언급
                          {finding.negatedModels.length > 0 ? ` · ${finding.negatedModels.length}곳 부정 언급` : ''}
                        </span>
                      ) : null}
                      {/* 항목 줄 옆 원문 링크 (v7.2): 이 판정이 나온 질문의 AI 답변 원문으로 바로 간다 */}
                      <RowSource href={genrankQuestionLink(view.slug)} what={`“${view.questionText}” 질문`} />
                    </div>
                    <p className="ledger-why">{topic.why}</p>

                    <div className="ledger-check">
                      <strong>확인할 것</strong>
                      {topic.check}
                    </div>

                    {shown.length === 0 && state === 'absent' ? (
                      <p className="ledger-empty">AI 답변 어디에도 이 항목은 나오지 않았습니다.</p>
                    ) : shown.length === 0 && state === 'negated' ? (
                      <p className="ledger-empty">부정적인 표현으로만 나왔습니다. 현장에서 직접 확인하세요.</p>
                    ) : null}

                    {shown.length > 0 || standards.length > 0 ? (
                      <details className="ledger-more">
                        <summary>
                          근거·원문 보기{ev.length > 0 ? ` (AI가 언급한 문장 ${ev.length})` : ''}
                        </summary>
                        <div className="ledger-more-body">
                          {shown.length > 0 ? (
                            <div className="ledger-evidence">
                              {shown.map((e, i) => (
                                <p className="evidence-item" key={`${e.modelId}-${i}`}>
                                  <span className="evidence-model">
                                    {e.modelName} · {stateLabel(e.state)}
                                  </span>
                                  “{e.snippet}”
                                </p>
                              ))}
                              {ev.length > shown.length ? (
                                <p className="evidence-item muted">그 밖에 {ev.length - shown.length}개 답변에서 언급</p>
                              ) : null}
                            </div>
                          ) : null}
                          {standards.length > 0 ? (
                            <p className="ledger-standard">
                              <strong>근거</strong> {standards.map((s, i) => (
                                <span key={s.id}>
                                  {i > 0 ? ' / ' : ''}
                                  {s.title} — {s.authority}{' '}
                                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                                    원문 <Icon name="arrow-up-right" size={11} />
                                  </a>
                                </span>
                              ))}
                            </p>
                          ) : null}
                          <p className="ledger-standard">
                            <strong>데이터</strong>{' '}
                            <a href={genrankQuestionLink(view.slug)} target="_blank" rel="noopener noreferrer" className="genrank-inline">
                              GenRank.com 질문 원문 — 이 질문의 AI 답변 전체 보기 <Icon name="arrow-up-right" size={11} />
                            </a>
                          </p>
                        </div>
                      </details>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ol>

          {view.places.length > 0 ? (
            <section aria-labelledby="places-title" style={{ marginTop: 34 }}>
              <h2 className="section-title" id="places-title" style={{ fontSize: 22 }}>
                AI가 이름을 댄 곳
              </h2>
              <p className="section-note" style={{ marginBottom: 8 }}>
                이름을 누르면 그곳이 언급된 답변만 모아 같은 항목을 다시 대조합니다.
              </p>
              <div className="place-strip">
                {view.places.slice(0, 12).map((p) => (
                  <span className="place-chip-wrap" key={p.slug}>
                    <Link href={placeHref(p.slug)} className="place-chip">
                      {p.name} <small>답변 {p.mentions}곳</small>
                    </Link>
                    <a
                      className="place-chip-src"
                      href={genrankEntityLink(p.slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`GenRank.com에서 ${p.name} 원문 보기`}
                      title={`GenRank.com에서 ${p.name} 원문 보기`}
                    >
                      GenRank <Icon name="arrow-up-right" size={10} />
                    </a>
                  </span>
                ))}
              </div>
            </section>
          ) : null}

          {view.answers.length > 0 ? (
          <section aria-labelledby="answers-title" className="no-print" style={{ marginTop: 34 }}>
            <h2 className="section-title" id="answers-title" style={{ fontSize: 22 }}>
              AI {view.totalModels || view.answers.length}곳의 답변 원문
            </h2>
            <p className="section-note">
              GenRank.com API가 이번 측정 주에 받은 답변을 그대로 보여 줍니다. 답변은 각 AI 서비스가 만든 것이며 사실과
              다를 수 있습니다. 출처:{' '}
              <a href={genrankQuestionLink(view.slug)} target="_blank" rel="noopener noreferrer" className="genrank-inline">
                GenRank.com 질문 원문 <Icon name="arrow-up-right" size={11} />
              </a>
            </p>
            <div className="answer-list">
              {view.answers.map((a, i) => (
                <details className="answer-item" key={`${a.modelId}-${i}`}>
                  <summary>
                    <span className="answer-model">{a.modelName}</span>
                    <span className={`answer-status${a.status !== 'ok' ? ' is-failed' : ''}`}>
                      {a.status === 'ok' ? `답변 있음${a.measuredAt ? ` · ${formatMeasuredAt(a.measuredAt)}` : ''}` : a.status === 'empty' ? '답변 없음' : '수집 실패'}
                    </span>
                    {a.entityNames.length > 0 ? <span className="answer-status">이름 {a.entityNames.length}개</span> : null}
                  </summary>
                  {a.text ? <p className="answer-text">{a.text}</p> : <p className="answer-text">이 AI 서비스는 이번 주에 답변을 남기지 않았습니다.</p>}
                  {a.entityNames.length > 0 ? (
                    <p className="answer-entities">답변에 나온 이름: {a.entityNames.join(', ')}</p>
                  ) : null}
                  {a.citations.length > 0 ? (
                    <p className="answer-entities">
                      인용 출처:{' '}
                      {a.citations.map((c, ci) => (
                        <span key={`${c.url}-${ci}`}>
                          {ci > 0 ? ', ' : ''}
                          <a href={c.url} target="_blank" rel="noopener noreferrer" title={c.title ?? c.domain}>
                            {c.domain}
                          </a>
                        </span>
                      ))}
                    </p>
                  ) : a.citationDomains.length > 0 ? (
                    <p className="answer-entities">인용 출처: {Array.from(new Set(a.citationDomains)).slice(0, 8).join(', ')}</p>
                  ) : null}
                </details>
              ))}
            </div>
          </section>
          ) : null}

          <p className="method-note">
            <strong>판별 방법과 한계.</strong> 측정 주 {weekLabel(view.weekStart)}의 AI 답변 원문에서 항목별 키워드를 찾아
            ‘언급됨 / 부정 언급 / 미언급’을 가립니다 · 키워드 기반이라 같은 뜻을 다른 말로 쓴 답변은 놓칠 수 있고, 스쳐
            지나가듯 언급한 답변은 잡힐 수 있습니다 · 이 결과는 AI 답변에 어떤 항목이 언급됐는지만 보여 주며, 실제 시설의 안전을
            확인하거나 보증하지 않습니다 · 반드시 현장·전화로 확인하세요. 데이터 출처: GenRank.com.{' '}
            <Link href="/report" className="link-btn">
              이번 주 78개 질문 전체를 AI 서비스별·장소 유형별로 본 AI 안전 사각지대 리포트 <Icon name="arrow-right" size={13} />
            </Link>
          </p>
        </div>

        <aside className="check-aside" aria-label="현장 점검표">
          <ChecklistPanel
            storageKey={`${view.slug}${view.region ? `:${view.region.slug}` : ''}`}
            questionText={view.questionText}
            weekStart={view.weekStart}
            mode={view.mode}
            sourceUrl={view.genrankUrl}
            items={items}
            placeLabel={placeType?.label ?? null}
          />
          <DepartureAlarm
            label={placeType?.label ?? '여행지'}
            pagePath={view.region ? `/check/${view.slug}?r=${encodeURIComponent(view.region.slug)}` : `/check/${view.slug}`}
            seed={`check-${view.slug}`}
          />
          <p className="aside-note" style={{ marginTop: 12 }}>
            {summarizeGap(report, view.topics.length)} · 체크 상태는 이 브라우저에만 저장, 서버로 보내지 않습니다.
          </p>
          <details className="verify-fold">
            <summary>공개 정보로 직접 확인하기</summary>
            <div className="verify-fold-body">
              <VerifyLinks placeTypeId={view.placeTypeId} />
            </div>
          </details>
        </aside>
      </div>
    </div>
  )
}
