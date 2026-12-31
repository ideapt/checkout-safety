import Link from 'next/link'
import { ErrorPanel, PreviewBanner, SectionHead, SourceLine, StatusNotice } from './ui'
import { EmptyState } from './EmptyState'
import { Icon } from './Icons'
import { WeeklyBadge } from './WeeklyBadge'
import type { CategoryView } from '@/lib/views'
import { categoryQuestionsEmptyCopy, rankingsEmptyCopy } from '@/lib/empty-state'
import { standardsForTopic } from '@/lib/safety-standards'
import { breadcrumbJsonLd, jsonLdString } from '@/lib/seo'
import { genrankEntityLink, genrankQuestionLink } from '@/lib/genrank-links'

function Dots({ mentioned, gaps, negated, total }: { mentioned: number; gaps: number; negated: number; total: number }) {
  const slots: Array<'ok' | 'neg' | 'gap' | 'none'> = []
  for (let i = 0; i < mentioned; i++) slots.push('ok')
  for (let i = 0; i < negated; i++) slots.push('neg')
  for (let i = 0; i < Math.max(0, gaps - negated); i++) slots.push('gap')
  while (slots.length < total) slots.push('none')
  return (
    <div className="dot-row" role="img" aria-label={`안전 항목 ${total}개 중 ${mentioned}개 언급, ${gaps}개 미확인`}>
      {slots.map((s, i) => (
        <span key={i} className={`dot dot-${s}`} />
      ))}
    </div>
  )
}

export function CategoryPageView({ view }: { view: CategoryView }) {
  const checkHref = (slug: string) => (view.region ? `/check/${slug}?r=${encodeURIComponent(view.region.slug)}` : `/check/${slug}`)
  const standardTopicIds = Array.from(new Set(view.topics.map((t) => t.id)))

  const crumbsLd = breadcrumbJsonLd(
    view.region
      ? [
          { name: '홈', path: '/' },
          { name: view.name, path: `/c/${view.key}` },
          { name: view.region.name, path: `/c/${view.key}/r/${view.region.slug}` },
        ]
      : [
          { name: '홈', path: '/' },
          { name: view.name, path: `/c/${view.key}` },
        ],
  )

  return (
    <div className="wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(crumbsLd) }} />
      <header className="page-head">
        <nav className="breadcrumb" aria-label="위치">
          <Link href="/">홈</Link>
          <span aria-hidden="true">/</span>
          {view.region ? (
            <>
              <Link href={`/c/${view.key}`}>장소 유형</Link>
              <span aria-hidden="true">/</span>
              <span>{view.name}</span>
              <span aria-hidden="true">/</span>
              <Link href={`/r/${view.region.slug}`}>{view.region.name}</Link>
            </>
          ) : (
            <span>{view.name}</span>
          )}
        </nav>
        <p className="eyebrow eyebrow-accent">
          장소 유형 · 안전 항목 {view.topics.length}개 {view.region ? `· 지역 한정(${view.region.name})` : ''}
        </p>
        <h1 className="page-title" style={{ marginTop: 8 }}>
          {view.name}
        </h1>
        <p className="page-lede">
          이 유형의 질문에 AI가 실제로 답한 내용을 안전·위생·대피 항목과 하나씩 대조한 표입니다 · ‘미언급’이 많을수록
          예약 전에 직접 물어보거나 현장에서 확인할 항목이 많습니다.
        </p>
        <div className="page-meta">
          {view.questionCount !== null ? (
            <span>
              GenRank.com 질문 <strong>{view.questionCount}</strong>개
            </span>
          ) : null}
          {view.brandCount !== null ? (
            <>
              <span className="dot-sep" aria-hidden="true">·</span>
              <span>
                장소 <strong>{view.brandCount.toLocaleString('ko-KR')}</strong>곳
              </span>
            </>
          ) : null}
          <span className="dot-sep" aria-hidden="true">·</span>
          <span>AI 답변 원문 대조 기준</span>
        </div>
        <div className="region-bar">
          {view.region ? (
            <>
              <span className="region-chip">
                <Icon name="pin" size={14} /> {view.region.name} 지역 질문
              </span>
              <Link href={`/c/${view.key}`} className="link-btn">
                전국 질문으로 보기
              </Link>
            </>
          ) : (
            <span className="muted">
              홈에서 지역을 고르면 그 지역 한정 질문으로 다시 들어올 수 있습니다.
            </span>
          )}
        </div>
        <SourceLine
          weekStart={view.weekStart}
          href={view.genrankUrl}
          hrefLabel={`GenRank.com에서 ${view.name} 원문 보기`}
          mode={view.mode}
        />
        <WeeklyBadge weekStart={view.weekStart} />
        {view.key === 'places-campsites' ? (
          <p className="card-next">
            <Link href="/camp">순위에 오른 캠핑장의 등록된 소화기 개수 보기</Link>
          </p>
        ) : null}
      </header>

      {view.preview ? <PreviewBanner /> : null}
      {view.notice && !view.preview ? <StatusNotice notice={view.notice} /> : null}
      {view.error && view.preview ? <StatusNotice notice={{ tone: 'warn', title: view.error.title, body: view.error.body, hint: view.error.hint }} /> : null}
      {view.error && !view.preview ? <ErrorPanel error={view.error} weekStart={view.weekStart} genrankUrl={view.genrankUrl} /> : null}

      {!view.error || view.preview ? (
        <div className="two-col">
          <div>
            <SectionHead
              index="목록"
              kicker="질문별 안전 빈칸"
              title="어떤 질문의 답변이 안전을 빠뜨렸나"
              note={
                view.questions.length > 4
                  ? `요청 한도 때문에 한 번에 ${Math.min(4, view.questions.length)}개 질문의 답변까지만 분석해 보여 줍니다 · 나머지 질문도 눌러 점검표를 열면 그 질문의 답변을 따로 분석합니다.`
                  : '점선 상자 하나 = 안전 항목 하나 · 초록: AI 답변이 언급한 항목, 주황: 언급이 없거나 부정적으로만 나온 항목'
              }
            />
            {view.questions.length === 0 ? (
              view.questionsFailed ? (
                <p className="page-lede" style={{ marginTop: 0 }}>
                  질문 목록을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.
                </p>
              ) : (
                <EmptyState copy={categoryQuestionsEmptyCopy(view.name, view.placeTypeId)} />
              )
            ) : (
              <ol className="q-list">
                {view.questions.map((q, idx) => (
                  <li className="q-row" key={q.slug}>
                    <div className="q-main">
                      <span className="q-kicker">
                        질문 {String(idx + 1).padStart(2, '0')}
                        {q.status === 'retired' ? ' · 측정 종료' : ''}
                      </span>
                      <Link href={checkHref(q.slug)}>{q.text}</Link>
                      <br />
                      <span className="q-links">
                        <Link href={checkHref(q.slug)} className="q-open">
                          점검표 열기 <Icon name="arrow-right" size={14} />
                        </Link>
                        <a
                          href={genrankQuestionLink(q.slug)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="q-open q-open-ext genrank-inline"
                          title={`GenRank.com 원문 질문: “${q.text}”`}
                        >
                          GenRank.com 원문 <Icon name="arrow-up-right" size={12} />
                        </a>
                      </span>
                    </div>
                    <div className="q-coverage">
                      {q.coverage ? (
                        <>
                          <div className="q-coverage-top">
                            <span>
                              안전 항목 {q.coverage.topics}개 중 <strong>{q.coverage.mentioned}개 언급</strong>
                            </span>
                            <span>{q.coverage.gaps}개 확인 필요</span>
                          </div>
                          <Dots
                            mentioned={q.coverage.mentioned}
                            gaps={q.coverage.gaps}
                            negated={q.coverage.negated}
                            total={q.coverage.topics}
                          />
                          <div className="q-coverage-top" style={{ marginTop: 7, marginBottom: 0 }}>
                            <span>
                              AI 답변 {q.coverage.answersOk}곳 응답
                              {q.coverage.unansweredModels > 0 ? ` · ${q.coverage.unansweredModels}곳 답변 없음` : ''}
                            </span>
                            {view.preview ? <span>예시</span> : null}
                          </div>
                        </>
                      ) : (
                        <div className="q-coverage-top" style={{ marginBottom: 0 }}>
                          <span>답변 분석은 점검표에서</span>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <aside>
            <div className="aside-block">
              <h2 className="aside-title">GenRank.com 상위 장소</h2>
              <p className="aside-note" style={{ marginTop: -4, marginBottom: 8 }}>
                <a href={view.genrankUrl} target="_blank" rel="noopener noreferrer" className="genrank-inline">
                  출처: <strong>GenRank.com</strong> {view.name} 원문 <Icon name="arrow-up-right" size={11} />
                </a>
              </p>
              {view.rankings.length > 0 ? (
                <ol className="rank-list">
                  {view.rankings.map((r, i) => (
                    <li key={r.slug}>
                      <span className="rank-no">{String(r.rank ?? i + 1).padStart(2, '0')}</span>
                      <span className="rank-name">
                        <Link href={`/p/${r.slug}`}>{r.name}</Link>
                        <a
                          className="rank-src"
                          href={genrankEntityLink(r.slug)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`GenRank.com에서 ${r.name} 원문 보기`}
                          title={`GenRank.com에서 ${r.name} 원문 보기`}
                        >
                          <Icon name="arrow-up-right" size={12} />
                        </a>
                      </span>
                      <span className="rank-score">{r.score !== null ? r.score.toFixed(1) : '예시'}</span>
                    </li>
                  ))}
                </ol>
              ) : !view.rankingsFailed ? (
                <EmptyState compact copy={rankingsEmptyCopy(view.name)} />
              ) : (
                <p className="aside-note">순위를 불러오지 못했습니다. 질문 목록과 점검표는 그대로 쓸 수 있습니다.</p>
              )}
              <p className="aside-note">
                {view.region
                  ? '카테고리 순위는 전국 기준입니다(지역 순위는 GenRank.com 지역 페이지에서 제공). 장소 이름을 누르면 그 장소의 안전 빈칸 페이지로 갑니다.'
                  : 'GenRank.com 점수는 같은 카테고리·같은 주 안에서만 비교합니다. 장소 이름을 누르면 그곳이 언급된 답변의 안전 빈칸을 볼 수 있습니다.'}{' '}
                출처: GenRank.com
              </p>
            </div>

            <div className="aside-block">
              <h2 className="aside-title">이 유형이 대조하는 기준</h2>
              {standardTopicIds.map((tid) => {
                const topic = view.topics.find((t) => t.id === tid)
                const standards = standardsForTopic(tid)
                if (!topic) return null
                return (
                  <div className="mini-standard" key={tid}>
                    <strong>{topic.label}</strong>
                    {standards.map((s) => (
                      <p key={s.id}>
                        {s.title} <span>· {s.authority}</span>
                      </p>
                    ))}
                  </div>
                )
              })}
              <p className="aside-note">
                기준 요약은 참고용입니다 · 원문 법령·행동요령에서 대상 범위와 시행일을 확인하세요.
              </p>
            </div>
          </aside>
        </div>
      ) : null}

      <p className="method-note">
        <strong>판별 방법.</strong> 각 질문의 최신 측정 주(일요일 00:00 KST 시작) AI 답변 원문에서 항목별 키워드를 찾습니다 ·
        키워드가 없으면 ‘미언급’, ‘없다·불가·어렵다’ 같은 부정 표현과 함께만 나오면 ‘부정 언급’ · AI 답변이 그 항목을
        언급했는지만 뜻하며, 실제 시설의 안전 상태와는 별개입니다.
      </p>
    </div>
  )
}
