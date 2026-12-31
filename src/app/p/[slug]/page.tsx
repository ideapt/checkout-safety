import type { Metadata } from 'next'
import Link from 'next/link'
import { CampRegistryNote } from '@/components/CampRegistry'
import { notFound } from 'next/navigation'
import { ChecklistPanel, type ChecklistItem } from '@/components/ChecklistPanel'
import { WeeklyBadge } from '@/components/WeeklyBadge'
import { ErrorPanel, PreviewBanner, SourceLine, StateStamp, StatusNotice } from '@/components/ui'
import { EmptyState } from '@/components/EmptyState'
import { Icon, TopicIcon } from '@/components/Icons'
import { placeEmptyCopy } from '@/lib/empty-state'
import { loadPlaceView } from '@/lib/views'
import { weekLabel } from '@/lib/format'
import { stateLabel } from '@/lib/safety-gap'
import { standardsForTopic } from '@/lib/safety-standards'
import { placeTypeById } from '@/lib/place-types'
import { ogImageEntry } from '@/lib/og'
import { genrankCategoryLink, genrankQuestionLink } from '@/lib/genrank-links'

export const revalidate = 3600

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ from?: string; r?: string }>
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params
  const { from, r } = await searchParams
  const view = await loadPlaceView(slug, from, r)
  // 언급한 답변이 0건이면 '0개 미언급'으로 읽히는 숫자를 쓰지 않는다
  const counted = view.report && view.report.answersOk > 0 ? view.report : null
  const title = counted
    ? `${view.name} — AI 추천 답변에서 빠진 안전 항목`
    : `${view.name} 안전 점검`
  const description = counted
    ? `${view.name}이(가) 이름을 올린 AI 답변에서 안전 항목 ${view.topics.length}개 중 ${counted.absentCount + counted.negatedCount}개가 언급되지 않았습니다. 공공 기준과 대조한 현장 점검표. 데이터 출처: GenRank.com`
    : `${view.name} 관련 AI 추천 답변의 안전·위생·대피 항목을 공공 기준과 대조하는 점검표. 데이터 출처: GenRank.com`
  const url = `/p/${slug}`
  const og = ogImageEntry({
    kind: 'place',
    kicker: '장소 점검 · AI 추천 답변에서 빠진 안전 항목',
    title: view.name,
    stat: counted ? `${counted.absentCount + counted.negatedCount}/${view.topics.length}` : '',
    statLabel: counted ? `안전 항목 중 직접 확인 필요 · 이 장소를 언급한 답변 ${counted.answersOk}곳` : '',
    sub: view.usedQuestion ? `“${view.usedQuestion.text}” 답변 재대조 · 측정 주 ${weekLabel(view.weekStart)}` : '장소가 언급된 AI 답변을 안전 항목과 대조합니다',
    badge: `매주 측정 · ${weekLabel(view.weekStart)} 실측`,
  })
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title: `${title} · 퇴실 전 체크`, description, url, images: [og] },
    twitter: { card: 'summary_large_image', title: `${title} · 퇴실 전 체크`, description, images: [og.url] },
  }
}

export default async function PlacePage({ params, searchParams }: Props) {
  const { slug } = await params
  const { from, r } = await searchParams
  const view = await loadPlaceView(slug, from, r)

  if (view.error && !view.preview && !view.report) {
    if (view.errorKind === 'NOT_FOUND') notFound()
    return (
      <div className="wrap">
        <header className="page-head">
          <nav className="breadcrumb" aria-label="위치">
            <Link href="/">홈</Link>
            <span aria-hidden="true">/</span>
            <span>장소</span>
          </nav>
          <p className="eyebrow eyebrow-accent">장소 점검</p>
          <h1 className="page-title" style={{ marginTop: 8 }}>
            장소 정보를 불러오지 못했습니다
          </h1>
          <SourceLine weekStart={view.weekStart} href={view.genrankUrl} mode={view.mode} />
        </header>
        <ErrorPanel error={view.error} genrankUrl={view.genrankUrl} />
      </div>
    )
  }

  if (view.preview && !view.report) notFound()

  // 이 장소가 나온 답변이 0건이면 대조 결과를 그리지 않고 빈 결과 안내로 바꾼다
  const report = view.report && view.report.answersOk > 0 ? view.report : null
  const placeType = placeTypeById(view.placeTypeId)
  const gapCount = report ? report.absentCount + report.negatedCount : 0

  const items: ChecklistItem[] = report
    ? view.topics.map((topic) => {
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
    : []

  const checkHref = view.usedQuestion
    ? r
      ? `/check/${view.usedQuestion.slug}?r=${encodeURIComponent(r)}`
      : `/check/${view.usedQuestion.slug}`
    : '/'

  return (
    <div className="wrap">
      <header className="page-head">
        <nav className="breadcrumb" aria-label="위치">
          <Link href="/">홈</Link>
          <span aria-hidden="true">/</span>
          {placeType?.categoryKey ? <Link href={`/c/${placeType.categoryKey}`}>{placeType.label}</Link> : <span>장소</span>}
          <span aria-hidden="true">/</span>
          <span>{view.name}</span>
        </nav>
        <p className="eyebrow eyebrow-accent">
          장소 점검 · {placeType?.label ?? '시설'} {view.type ? `(${view.type})` : ''}
        </p>
        <h1 className="page-title" style={{ marginTop: 8 }}>
          {view.name}
        </h1>
        <p className="page-lede">
          {view.description
            ? view.description
            : '이 장소가 이름을 올린 AI 답변만 모아, 안전·위생·대피 항목을 언급했는지 대조한 기록입니다.'}
        </p>
        <SourceLine weekStart={view.weekStart} href={view.genrankUrl} mode={view.mode} hrefLabel="GenRank.com에서 이 장소 보기" />
        <WeeklyBadge weekStart={view.weekStart} />
      </header>

      <dl className="place-facts">
        <div className="place-fact">
          <dt>대조한 안전 항목</dt>
          <dd>{view.topics.length}개</dd>
        </div>
        <div className="place-fact">
          <dt>미확인 항목</dt>
          <dd style={{ color: gapCount > 0 ? 'var(--accent)' : 'var(--forest)' }}>{report ? `${gapCount}개` : '—'}</dd>
        </div>
        <div className="place-fact">
          <dt>이 장소를 언급한 AI 답변</dt>
          <dd>{view.report ? `${view.report.answersOk}곳` : '—'}</dd>
        </div>
        <div className="place-fact">
          <dt>4주 언급(GenRank)</dt>
          <dd>{view.mentions4w !== null ? view.mentions4w.toLocaleString('ko-KR') : '—'}</dd>
        </div>
      </dl>

      {view.placeTypeId === 'camping' && !view.preview ? <CampRegistryNote name={view.name} /> : null}
      {view.preview ? <PreviewBanner /> : null}
      {view.notice && !view.preview ? <StatusNotice notice={view.notice} /> : null}

      {report && view.usedQuestion ? (
        <div className="check-layout">
          <div className="check-main">
            <p className="page-lede" style={{ marginTop: 0, maxWidth: 'none' }}>
              아래 대조는 <Link href={checkHref} style={{ fontWeight: 600 }}>“{view.usedQuestion.text}”</Link> 질문의 답변 중
              이 장소가 이름을 올린 답변 {report.answersOk}곳만 골라 다시 계산한 값입니다 · 안전 항목 {view.topics.length}개
              중 {report.mentionedCount}개가 언급됐고, <strong style={{ color: 'var(--accent)' }}>{gapCount}개는 직접 확인이 필요</strong>합니다.
            </p>

            <ol className="ledger" style={{ marginTop: 20 }}>
              {view.topics.map((topic, idx) => {
                const finding = report.findings.find((f) => f.topicId === topic.id)
                const state = finding?.state ?? 'no_data'
                const standards = standardsForTopic(topic.id)
                const shown = (finding?.evidence ?? []).slice(0, 2)
                return (
                  <li className="ledger-row" key={topic.id}>
                    <span className="ledger-no">{String(idx + 1).padStart(2, '0')}</span>
                    <div>
                      <div className="ledger-head">
                        <h2 className="ledger-label">
                          <TopicIcon id={topic.id} size={20} />
                          {topic.label}
                        </h2>
                        <StateStamp state={state} />
                      </div>
                      <div className="ledger-check">
                        <strong>확인할 것</strong>
                        {topic.check}
                      </div>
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
                        </div>
                      ) : state === 'absent' ? (
                        <p className="ledger-empty">이 장소를 언급한 AI 답변에 이 항목은 나오지 않았습니다.</p>
                      ) : null}
                      {standards[0] ? (
                        <p className="ledger-standard">
                          <strong>근거</strong> {standards[0].title} — {standards[0].authority}{' '}
                          <a href={standards[0].url} target="_blank" rel="noopener noreferrer">
                            원문 <Icon name="arrow-up-right" size={11} />
                          </a>
                        </p>
                      ) : null}
                      {view.usedQuestion ? (
                        <p className="ledger-standard">
                          <strong>데이터</strong>{' '}
                          <a href={genrankQuestionLink(view.usedQuestion.slug)} target="_blank" rel="noopener noreferrer" className="genrank-inline">
                            GenRank.com 질문 원문 — “{view.usedQuestion.text}” <Icon name="arrow-up-right" size={11} />
                          </a>
                        </p>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ol>

            <section style={{ marginTop: 30 }}>
              <h2 className="section-title" style={{ fontSize: 22 }}>
                이 장소가 나온 다른 질문
              </h2>
              <ul className="result-list">
                <li className="result-row">
                  <Link href={checkHref}>“{view.usedQuestion.text}” — 전체 점검표</Link>
                  <span className="result-meta">
                    현재 대조에 사용 ·{' '}
                    <a href={genrankQuestionLink(view.usedQuestion.slug)} target="_blank" rel="noopener noreferrer" className="genrank-inline">
                      GenRank.com 원문 <Icon name="arrow-up-right" size={11} />
                    </a>
                  </span>
                </li>
                {view.otherQuestions.map((q) => (
                  <li className="result-row" key={q.slug}>
                    <Link href={`/p/${view.slug}?from=${encodeURIComponent(q.slug)}${r ? `&r=${encodeURIComponent(r)}` : ''}`}>
                      “{q.text}”
                    </Link>
                    <span className="result-meta">
                      이 질문의 답변으로 다시 대조 ·{' '}
                      <a href={genrankQuestionLink(q.slug)} target="_blank" rel="noopener noreferrer" className="genrank-inline">
                        GenRank.com 원문 <Icon name="arrow-up-right" size={11} />
                      </a>
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            {view.categories.length > 0 ? (
              <section style={{ marginTop: 28 }}>
                <h2 className="section-title" style={{ fontSize: 22 }}>
                  GenRank.com 분류
                </h2>
                <ul className="result-list">
                  {view.categories.map((c) => (
                    <li className="result-row" key={c.key}>
                      <Link href={`/c/${c.key}`}>{c.name}</Link>
                      <span className="result-meta">
                        {c.rank}위 / {c.total}곳 · 측정 주 {weekLabel(view.weekStart)} · 출처: GenRank.com{' '}
                        <a href={genrankCategoryLink(c.key)} target="_blank" rel="noopener noreferrer" className="genrank-inline">
                          카테고리 원문 <Icon name="arrow-up-right" size={11} />
                        </a>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <p className="method-note">
              이 장소가 언급된 답변만 골라 같은 키워드 규칙으로 판별했습니다 · 답변에 이름이 정확히 적히지 않은 경우
              GenRank.com이 붙인 엔티티 목록을 기준으로 포함했습니다 · 판별 결과는 실제 시설의 안전 상태를 보증하지 않습니다.
            </p>
          </div>

          <aside className="check-aside" aria-label="현장 점검표">
            <ChecklistPanel
              storageKey={`${view.slug}:${view.usedQuestion.slug}${r ? `:${r}` : ''}`}
              questionText={`${view.name} — ${view.usedQuestion.text}`}
              weekStart={view.weekStart}
              mode={view.mode}
              sourceUrl={view.genrankUrl}
              items={items}
            />
            <p className="aside-note" style={{ marginTop: 12 }}>
              체크 상태는 이 브라우저에만 저장됩니다 · 전체 질문 기준 점검표는{' '}
              <Link href={checkHref} className="link-btn">
                이 질문의 점검표
              </Link>
              에서 볼 수 있습니다.
            </p>
          </aside>
        </div>
      ) : (
        <div style={{ padding: '28px 0' }}>
          {view.notice && !view.preview ? (
            <p className="page-lede" style={{ marginTop: 0 }}>
              답변을 불러오지 못해 대조 결과가 없습니다. 잠시 뒤 다시 열거나 GenRank.com에서 이 장소를 확인해 보세요.
            </p>
          ) : (
            <EmptyState copy={placeEmptyCopy(view.name, view.placeTypeId)} />
          )}
          <p style={{ marginTop: 12 }}>
            <a href={view.genrankUrl} target="_blank" rel="noopener noreferrer" className="source-link">
              GenRank.com에서 이 장소 보기 <Icon name="arrow-up-right" size={14} />
            </a>
          </p>
        </div>
      )}
    </div>
  )
}
