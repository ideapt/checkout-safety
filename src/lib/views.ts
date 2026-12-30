import 'server-only'
import {
  analyzeAnswer,
  analyzeForEntity,
  analyzeResponses,
  summarizeGap,
  type AnswerLike,
  type GapReport,
  type SafetyTopic,
} from './safety-gap'
import {
  PLACE_TYPES,
  placeTypeForCategoryKey,
  placeTypeForCategoryKeys,
  topicsForPlaceType,
  type PlaceTypeId,
} from './place-types'
import {
  genrankCategoryRegionUrl,
  genrankCategoryUrl,
  genrankEntityUrl,
  genrankQuestionUrl,
  type ErrorCopy,
  errorCopy,
} from './format'
import {
  PREVIEW_CATEGORIES,
  PREVIEW_MODELS,
  PREVIEW_QUESTIONS,
  PREVIEW_REGIONS,
  PREVIEW_WEEK,
  previewCategory,
  previewPlace,
  previewPlacesForQuestion,
  previewQuestion,
  previewQuestionsForCategory,
} from './preview'
import {
  apiLanguage,
  getBulkQuestionResults,
  getCategories,
  getCategory,
  getCategoryQuestions,
  getCategoryRankings,
  getEntityOverview,
  getModels,
  getQuestionResults,
  getRegions,
  getRuns,
  hasGenrankKey,
  searchEntities,
  type GenrankErrorInfo,
} from './genrank'
import type { CategoryNode, QuestionResultsResponse, Region } from './genrank-types'

export type DataMode = 'live' | 'preview'

export type Notice = {
  tone: 'info' | 'warn' | 'error'
  title: string
  body: string
  hint?: string
}

export type QuestionCoverage = {
  topics: number
  mentioned: number
  gaps: number
  negated: number
  absent: number
  answersOk: number
  unansweredModels: number
}

export type CategoryQuestionView = {
  slug: string
  text: string
  status: string
  coverage: QuestionCoverage | null
}

export type RankingView = {
  rank: number
  slug: string
  name: string
  score: number | null
  previousRank: number | null
}

export type HomePlaceTypeView = {
  id: PlaceTypeId
  label: string
  blurb: string
  icon: string
  categoryKey: string
  categoryName: string
  questionCount: number | null
  brandCount: number | null
  topicsCount: number
}

export type HomeRegionView = {
  slug: string
  name: string
  level: string
  /** 이 지역에 지역 질문이 실재하는 장소 유형 id (실측 /regions leaves 기반) */
  placeTypes: PlaceTypeId[]
}

export type HomeView = {
  mode: DataMode
  weekStart: string | null
  runStatus: 'running' | 'completed' | 'failed' | null
  placeTypes: HomePlaceTypeView[]
  regions: HomeRegionView[]
  /** 실측 /models 의 현재 패널 수(예: 6). 문구의 "AI n곳"을 데이터에서 가져온다 */
  modelCount: number | null
  notice?: Notice
  error?: ErrorCopy
  preview: boolean
}

export type CategoryView = {
  mode: DataMode
  key: string
  name: string
  weekStart: string | null
  genrankUrl: string
  questionCount: number | null
  brandCount: number | null
  region: { slug: string; name: string } | null
  /** 주소로 요청한 지역 이름. 지역 질문이 0건이라 전국으로 넘어가도 남는다 */
  requestedRegionName?: string | null
  questions: CategoryQuestionView[]
  rankings: RankingView[]
  /** 질문·순위 요청이 실패했는지. 200 응답의 0건(빈 결과)과 구분한다 */
  questionsFailed?: boolean
  rankingsFailed?: boolean
  placeTypeId: PlaceTypeId
  topics: SafetyTopic[]
  notice?: Notice
  error?: ErrorCopy
  preview: boolean
}

export type AnswerCitationView = {
  url: string
  domain: string
  title: string | null
}

export type AnswerView = {
  modelId: string
  modelName: string
  status: 'ok' | 'empty' | 'failed'
  measuredAt: string | null
  text: string
  entityNames: string[]
  citationDomains: string[]
  citations: AnswerCitationView[]
}

/** 점검표 페이지의 「AI 서비스별 언급 비교」 한 줄 — 이 질문에서 그 서비스가 말한 안전 항목 수 */
export type ModelCoverageRow = {
  modelId: string
  modelName: string
  status: 'ok' | 'empty' | 'failed'
  /** 유효 답변(status ok + 본문 있음)인가 */
  answered: boolean
  mentioned: number
  negated: number
  absent: number
  topics: number
}

export type CheckView = {
  mode: DataMode
  slug: string
  questionText: string
  weekStart: string | null
  genrankUrl: string
  region: { slug: string; name: string } | null
  placeTypeId: PlaceTypeId
  topics: SafetyTopic[]
  report: GapReport | null
  answers: AnswerView[]
  /** 이 질문에서 AI 서비스별로 말한 안전 항목 수 (많이 말한 순) */
  modelCoverage: ModelCoverageRow[]
  answeredModels: number
  totalModels: number
  places: Array<{ slug: string; name: string; mentions: number }>
  notice?: Notice
  error?: ErrorCopy
  /** 실패 원인 종류(예: NOT_FOUND → 404 페이지로 처리) */
  errorKind?: string
  preview: boolean
  methodologyVersion?: string | null
}

export type PlaceView = {
  mode: DataMode
  slug: string
  name: string
  type: string | null
  description: string | null
  website: string | null
  weekStart: string | null
  genrankUrl: string
  placeTypeId: PlaceTypeId
  topics: SafetyTopic[]
  report: GapReport | null
  usedQuestion: { slug: string; text: string } | null
  otherQuestions: Array<{ slug: string; text: string }>
  mentions4w: number | null
  categories: Array<{ key: string; name: string; rank: number; total: number }>
  notice?: Notice
  error?: ErrorCopy
  errorKind?: string
  preview: boolean
}

export type RegionView = {
  mode: DataMode
  slug: string
  name: string
  level: string | null
  leaves: Array<{ key: string; name: string; published: boolean; weeksMeasured: number }>
  /** /regions 가 이 지역에 준 전체 leaf 수(앱이 다루는 8개 유형으로 걸러 내기 전) */
  totalLeafCount: number
  notice?: Notice
  error?: ErrorCopy
  preview: boolean
}

export type SearchView = {
  mode: DataMode
  q: string
  categories: Array<{ key: string; name: string; questions: number; brands: number }>
  entities: Array<{ slug: string; name: string; categories: string[] }>
  notice?: Notice
  error?: ErrorCopy
  preview: boolean
}

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

function noticeFromError(err: GenrankErrorInfo | ErrorCopy): Notice {
  const c = 'kind' in err ? errorCopy(err) : err
  return { tone: 'error', title: c.title, body: c.body, hint: c.hint }
}

function genrankErrorCopy(err: GenrankErrorInfo): ErrorCopy {
  return errorCopy(err)
}

/** API 키 미설정 안내 — 프리뷰를 보여 주는 이유를 정직하게 적는다 */
export function previewNotice(): Notice {
  return {
    tone: 'warn',
    title: '예시 구조 프리뷰 — 아직 GenRank.com 실제 데이터가 아닙니다',
    body: '서버에 GENRANK_API_KEY가 설정되지 않아, 화면 구조를 확인할 수 있도록 가상의 예시 질문·답변을 보여 줍니다. 장소 이름은 모두 "예시 …" 이며 실제 업체·시설에 대한 내용이 아닙니다.',
    hint: '키를 설정하면 이 배너가 사라지고 실제 측정 주·질문·AI 답변 원문으로 바뀝니다.',
  }
}

async function regionNameMap(): Promise<Map<string, Region>> {
  const res = await getRegions()
  const map = new Map<string, Region>()
  if (res.ok) for (const r of res.data.regions ?? []) map.set(r.slug, r)
  return map
}

function coverageOf(report: GapReport, topicCount: number, totalModels: number): QuestionCoverage {
  return {
    topics: topicCount,
    mentioned: report.mentionedCount,
    gaps: report.absentCount + report.negatedCount,
    negated: report.negatedCount,
    absent: report.absentCount,
    answersOk: report.answersOk,
    unansweredModels: Math.max(0, totalModels - report.answeredModels.length),
  }
}

function toAnswers(
  responses: Array<{
    model_id: string
    response_text: string
    status: 'ok' | 'empty' | 'failed'
    measured_at?: string
    entities?: Array<{ slug: string; name: string }>
    citations?: Array<{ domain: string }>
  }>,
  modelNames: Map<string, string>,
): AnswerLike[] {
  return responses.map((r) => ({
    model_id: r.model_id,
    model_name: modelNames.get(r.model_id) ?? r.model_id,
    status: r.status,
    response_text: r.response_text,
    measured_at: r.measured_at,
    entities: r.entities,
  }))
}

function aggregatePlaces(responses: Array<{ entities?: Array<{ slug: string; name: string }> }>) {
  const m = new Map<string, { slug: string; name: string; mentions: number }>()
  for (const r of responses) {
    const seen = new Set<string>()
    for (const e of r.entities ?? []) {
      if (seen.has(e.slug)) continue
      seen.add(e.slug)
      const cur = m.get(e.slug) ?? { slug: e.slug, name: e.name, mentions: 0 }
      cur.mentions += 1
      m.set(e.slug, cur)
    }
  }
  return Array.from(m.values()).sort((a, b) => b.mentions - a.mentions)
}

function modelCoverageOf(answers: AnswerView[], topics: SafetyTopic[]): ModelCoverageRow[] {
  const rows: ModelCoverageRow[] = answers.map((a) => {
    const ok = a.status === 'ok' && (a.text ?? '').trim().length > 0
    if (!ok) {
      return {
        modelId: a.modelId,
        modelName: a.modelName,
        status: a.status,
        answered: false,
        mentioned: 0,
        negated: 0,
        absent: topics.length,
        topics: topics.length,
      }
    }
    const hits = analyzeAnswer(
      { model_id: a.modelId, model_name: a.modelName, status: 'ok', response_text: a.text },
      topics,
    )
    let mentioned = 0
    let negated = 0
    for (const h of hits) {
      if (h.state === 'mentioned') mentioned += 1
      else negated += 1
    }
    return {
      modelId: a.modelId,
      modelName: a.modelName,
      status: a.status,
      answered: true,
      mentioned,
      negated,
      absent: Math.max(0, topics.length - mentioned - negated),
      topics: topics.length,
    }
  })
  return rows.sort((a, b) => b.mentioned - a.mentioned || a.modelName.localeCompare(b.modelName, 'ko'))
}

function isPreviewEnabled(): boolean {
  return process.env.GENRANK_PREVIEW !== '0'
}

const FALLBACK_CATEGORY_NAMES: Record<string, string> = {
  'places-accommodations': '호텔 및 숙박',
  'places-campsites': '캠핑장 및 글램핑',
  'places-dining': '식당',
  'places-cafes': '카페 및 베이커리',
  'services-fitness-gyms': '헬스장',
  'services-beauty-spa': '스파 및 마사지',
  'places-healthcare': '병원 및 클리닉',
  'services-pets-boarding': '반려동물 호텔 및 펫시팅',
}

/* ------------------------------------------------------------------ */
/* Home                                                                */
/* ------------------------------------------------------------------ */

export async function loadHomeView(): Promise<HomeView> {
  const lang = apiLanguage()
  const baseTypes: HomePlaceTypeView[] = PLACE_TYPES.map((pt) => ({
    id: pt.id,
    label: pt.label,
    blurb: pt.blurb,
    icon: pt.icon,
    categoryKey: pt.categoryKey,
    categoryName: FALLBACK_CATEGORY_NAMES[pt.categoryKey] ?? pt.label,
    questionCount: null,
    brandCount: null,
    topicsCount: pt.topicIds.length,
  }))

  if (!hasGenrankKey()) {
    if (!isPreviewEnabled()) {
      const c = errorCopy({ kind: 'NO_KEY' })
      return {
        mode: 'live',
        weekStart: null,
        runStatus: null,
        placeTypes: baseTypes,
        regions: [],
        modelCount: null,
        error: c,
        preview: false,
      }
    }
    const previewTypes = baseTypes.map((t) => {
      const meta = previewCategory(t.categoryKey)
      return {
        ...t,
        categoryName: meta?.name ?? t.categoryName,
        questionCount: meta?.questionCount ?? PREVIEW_QUESTIONS.filter((q) => q.categoryKey === t.categoryKey).length,
        brandCount: meta?.brands ?? null,
      }
    })
    return {
      mode: 'preview',
      weekStart: PREVIEW_WEEK,
      runStatus: 'completed',
      placeTypes: previewTypes,
      regions: PREVIEW_REGIONS.map((r) => ({
        slug: r.slug,
        name: r.name,
        level: r.level,
        placeTypes: PLACE_TYPES.map((pt) => pt.id),
      })),
      modelCount: PREVIEW_MODELS.length,
      notice: previewNotice(),
      preview: true,
    }
  }

  const [catsRes, regionsRes, runsRes, modelsRes] = await Promise.all([
    getCategories({ limit: 1000 }),
    getRegions(),
    getRuns(4, 'national'),
    getModels('national'),
  ])

  const catByKey = new Map<string, CategoryNode>()
  if (catsRes.ok) for (const c of catsRes.data.categories ?? []) catByKey.set(c.key, c)

  const placeTypes = baseTypes.map((t) => {
    const node = catByKey.get(t.categoryKey)
    if (!node) return t
    return {
      ...t,
      categoryName: node.name_ko || t.categoryName,
      questionCount: typeof node.questions === 'number' ? node.questions : null,
      brandCount: typeof node.brands === 'number' ? node.brands : null,
    }
  })

  let regions: HomeView['regions'] = []
  if (regionsRes.ok) {
    const all = regionsRes.data.regions ?? []
    regions = all
      // 실측 /regions: 서울특별시·경기도 같은 상위 시·도는 leaves 가 비어 있고(지역 질문은 구·시 단위),
      // 지역 질문이 있는 시·도 8곳과 시·군·구 67곳에만 leaves 가 있다. leaves 가 있는 곳만 고르게 둔다.
      .filter((r) => (r.leaves ?? []).some((l) => l.published !== false && (l.weeks_measured ?? 0) > 0))
      .map((r) => {
        const leafKeys = (r.leaves ?? []).filter((l) => l.published !== false && (l.weeks_measured ?? 0) > 0).map((l) => l.key)
        return {
          slug: r.slug,
          name: r.name_ko,
          level: r.level,
          placeTypes: PLACE_TYPES.filter((pt) => leafKeys.some((k) => pt.match.test(k))).map((pt) => pt.id),
        }
      })
      .sort((a, b) => (a.level === b.level ? a.name.localeCompare(b.name, 'ko') : a.level === 'sido' ? -1 : 1))
  }

  // 같은 주에 실행이 여러 개(수동 실행 실패 + 정기 실행 완료 등)일 수 있다.
  // 가장 최근 주를 고르고, 그 주에 completed 가 하나라도 있으면 completed 로 본다.
  let weekStart: string | null = null
  let runStatus: HomeView['runStatus'] = null
  if (runsRes.ok) {
    const runs = (runsRes.data.runs ?? []).filter((r) => r.scope === 'national' && (r.language === lang || r.language === null))
    if (runs.length > 0) {
      const latestWeek = runs.reduce((m, r) => (r.week_start > m ? r.week_start : m), runs[0].week_start)
      const weekRuns = runs.filter((r) => r.week_start === latestWeek)
      weekStart = latestWeek
      runStatus = weekRuns.some((r) => r.status === 'completed')
        ? 'completed'
        : weekRuns.some((r) => r.status === 'running')
          ? 'running'
          : 'failed'
    }
  }

  const modelCount = modelsRes.ok ? (modelsRes.data.models ?? []).length || null : null

  const firstError = !catsRes.ok ? catsRes.error : !regionsRes.ok ? regionsRes.error : !runsRes.ok ? runsRes.error : null

  return {
    mode: 'live',
    weekStart,
    runStatus,
    placeTypes,
    regions,
    modelCount,
    notice: firstError
      ? {
          ...noticeFromError(firstError),
          tone: firstError.kind === 'QUOTA_EXCEEDED' || firstError.kind === 'RATE_LIMITED' ? 'warn' : 'error',
        }
      : undefined,
    error: firstError ? genrankErrorCopy(firstError) : undefined,
    preview: false,
  }
}

/* ------------------------------------------------------------------ */
/* Category (+ region)                                                 */
/* ------------------------------------------------------------------ */

async function analyzeQuestionLive(
  key: string,
  slug: string,
  region: string | undefined,
  topics: SafetyTopic[],
  modelCount: number,
): Promise<QuestionCoverage | null> {
  const res = await getQuestionResults(slug, { region })
  if (!res.ok) return null
  const data = res.data
  const names = new Map((data.models ?? []).map((m) => [m.model_id, m.name]))
  const answers = toAnswers(data.responses ?? [], names)
  const report = analyzeResponses(answers, topics)
  return coverageOf(report, topics.length, modelCount || (data.models?.length ?? 0))
}

export async function loadCategoryView(key: string, regionSlug?: string): Promise<CategoryView> {
  const placeType = placeTypeForCategoryKey(key)
  const topics = topicsForPlaceType(placeType.id)
  const region = regionSlug ? regionSlug : undefined
  let genrankUrl = regionSlug ? genrankCategoryRegionUrl(key, regionSlug) : genrankCategoryUrl(key)

  if (!hasGenrankKey()) {
    if (!isPreviewEnabled()) {
      const c = errorCopy({ kind: 'NO_KEY' })
      return {
        mode: 'live', key, name: key, weekStart: null, genrankUrl, questionCount: null, brandCount: null,
        region: null, questions: [], rankings: [], placeTypeId: placeType.id, topics, error: c, preview: false,
      }
    }
    const meta = previewCategory(key)
    if (!meta) {
      return {
        mode: 'preview', key, name: key, weekStart: PREVIEW_WEEK, genrankUrl, questionCount: null, brandCount: null,
        region: null, questions: [], rankings: [], placeTypeId: placeType.id, topics,
        notice: previewNotice(), preview: true,
        error: { ...errorCopy({ kind: 'NOT_FOUND' }), body: '예시 구조 프리뷰에는 이 카테고리의 예시가 없습니다. 홈에서 다른 장소 유형을 골라 주세요.' },
      }
    }
    const qs = previewQuestionsForCategory(key)
    const questions: CategoryQuestionView[] = qs.map((q) => {
      const answers: AnswerLike[] = q.responses.map((r) => ({
        model_id: r.modelId,
        model_name: r.modelId,
        status: r.status,
        response_text: r.responseText,
        entities: r.entities,
      }))
      const report = analyzeResponses(answers, topics)
      return {
        slug: q.slug,
        text: q.text,
        status: 'active',
        coverage: coverageOf(report, topics.length, 6),
      }
    })
    const places = previewPlacesForQuestion(qs[0]).slice(0, 5)
    const rankings: RankingView[] = places.map((p, i) => ({
      rank: i + 1, slug: p.slug, name: p.name, score: null, previousRank: null,
    }))
    const regionPreview = regionSlug ? PREVIEW_REGIONS.find((r) => r.slug === regionSlug) ?? null : null
    return {
      mode: 'preview', key, name: meta.name, weekStart: PREVIEW_WEEK, genrankUrl,
      questionCount: meta.questionCount, brandCount: meta.brands,
      region: regionPreview ? { slug: regionPreview.slug, name: regionPreview.name } : regionSlug ? { slug: regionSlug, name: regionSlug } : null,
      questions, rankings, placeTypeId: placeType.id, topics, notice: previewNotice(), preview: true,
    }
  }

  /* ---------- live ---------- */
  const catRes = await getCategory(key)
  if (!catRes.ok) {
    return {
      mode: 'live', key, name: key, weekStart: null, genrankUrl, questionCount: null, brandCount: null,
      region: null, questions: [], rankings: [], placeTypeId: placeType.id, topics,
      error: genrankErrorCopy(catRes.error), preview: false,
    }
  }
  const cat = catRes.data
  const node = cat.category ?? (cat as unknown as CategoryNode)
  const resolvedType = placeTypeForCategoryKeys([node.key, ...(cat.ancestors ?? []).map((a) => a.key)])
  const resolvedTopics = topicsForPlaceType(resolvedType.id)
  const weekStart = cat.latest_week ?? cat.rollup?.latest_week ?? null

  const [rankRes, regionsMap] = await Promise.all([
    getCategoryRankings(key, { limit: 8 }),
    regionSlug ? regionNameMap() : Promise.resolve(new Map<string, Region>()),
  ])

  const requestedRegionName = regionSlug ? regionsMap.get(regionSlug)?.name_ko ?? regionSlug : null
  let regionInfo: { slug: string; name: string } | null =
    regionSlug && requestedRegionName ? { slug: regionSlug, name: requestedRegionName } : null

  let qRes = await getCategoryQuestions(key, { region, limit: 30 })
  let questionRegion: string | undefined = region
  let notice: Notice | undefined

  // 실측: 숙소·병원처럼 지역 질문이 없는 유형은 region_id 를 줘도 total:0 으로 온다.
  // 이때 빈 화면 대신 전국 질문으로 넘어가고, 그 사실을 화면에 적는다.
  if (regionSlug && (!qRes.ok || (qRes.data.questions ?? []).length === 0)) {
    const national = await getCategoryQuestions(key, { limit: 30 })
    if (national.ok) {
      const originalError = !qRes.ok ? qRes.error : null
      qRes = national
      questionRegion = undefined
      regionInfo = null
      genrankUrl = genrankCategoryUrl(key)
      notice = {
        tone: 'info',
        title: `${requestedRegionName}에는 ${node.name_ko || key}의 지역 질문이 아직 없습니다`,
        body: `GenRank.com은 이 유형을 ${requestedRegionName} 지역 단위로 측정하지 않아, 전국 질문과 AI 답변으로 대신 보여 줍니다.${originalError ? ' (지역 값을 확인하지 못해 전국 기준으로 표시합니다)' : ''}`,
        hint: '홈에서 다른 장소 유형을 고르거나, 지역 질문이 있는 장소 유형을 골라 보세요.',
      }
    } else {
      notice = noticeFromError(!qRes.ok ? qRes.error : national.error)
    }
  } else if (!qRes.ok) {
    notice = noticeFromError(qRes.error)
  }

  let questions: CategoryQuestionView[] = []
  if (qRes.ok) {
    const list = qRes.data.questions ?? []
    const analysisSlugs = list.slice(0, 4).map((q) => q.slug)
    const bulk = analysisSlugs.length > 0 ? await getBulkQuestionResults(analysisSlugs, { region: questionRegion }) : null
    const resultBySlug = new Map<string, QuestionResultsResponse>()
    if (bulk && bulk.ok) for (const r of bulk.data.results ?? []) resultBySlug.set(r.question.slug, r)

    questions = list.map((q) => {
      const r = resultBySlug.get(q.slug)
      if (!r) return { slug: q.slug, text: q.text, status: q.status, coverage: null }
      const names = new Map((r.models ?? []).map((m) => [m.model_id, m.name]))
      const answers = toAnswers(r.responses ?? [], names)
      const report = analyzeResponses(answers, resolvedTopics)
      return {
        slug: q.slug,
        text: q.text,
        status: q.status,
        // 모델 수는 응답의 models[] 실측값을 쓴다(현재 6곳, 2027-01-10 방법론 8.0부터 늘어날 수 있음)
        coverage: coverageOf(report, resolvedTopics.length, (r.models ?? []).length),
      }
    })
    if (bulk && !bulk.ok) notice = noticeFromError(bulk.error)
  }

  let rankings: RankingView[] = []
  if (rankRes.ok) {
    rankings = (rankRes.data.rankings ?? []).map((r) => ({
      rank: r.rank, slug: r.slug, name: r.name, score: r.score, previousRank: r.previous_rank,
    }))
  }

  const resolvedWeek = weekStart ?? (rankRes.ok ? rankRes.data.week_start : null)

  return {
    mode: 'live',
    key,
    name: node.name_ko || key,
    weekStart: resolvedWeek,
    genrankUrl,
    questionCount: typeof node.questions === 'number' ? node.questions : questions.length,
    brandCount: typeof node.brands === 'number' ? node.brands : null,
    region: regionInfo,
    requestedRegionName,
    questions,
    rankings,
    questionsFailed: !qRes.ok,
    rankingsFailed: !rankRes.ok,
    placeTypeId: resolvedType.id,
    topics: resolvedTopics,
    notice,
    preview: false,
  }
}

/* ------------------------------------------------------------------ */
/* Check (question checklist)                                          */
/* ------------------------------------------------------------------ */

export async function loadCheckView(slug: string, regionSlug?: string): Promise<CheckView> {
  const region = regionSlug || undefined
  const genrankUrl = genrankQuestionUrl(slug)

  if (!hasGenrankKey()) {
    if (!isPreviewEnabled()) {
      const c = errorCopy({ kind: 'NO_KEY' })
      return {
        mode: 'live', slug, questionText: slug, weekStart: null, genrankUrl, region: null,
        placeTypeId: 'generic', topics: topicsForPlaceType('generic'), report: null, answers: [], modelCoverage: [],
        answeredModels: 0, totalModels: 0, places: [], error: c, preview: false,
      }
    }
    const q = previewQuestion(slug)
    if (!q) {
      return {
        mode: 'preview', slug, questionText: slug, weekStart: PREVIEW_WEEK, genrankUrl, region: null,
        placeTypeId: 'generic', topics: topicsForPlaceType('generic'), report: null, answers: [], modelCoverage: [],
        answeredModels: 0, totalModels: 0, places: [], notice: previewNotice(), preview: true,
        error: { ...errorCopy({ kind: 'NOT_FOUND' }), body: '예시 구조 프리뷰에는 이 질문의 예시가 없습니다.' },
      }
    }
    const placeType = placeTypeForCategoryKey(q.categoryKey)
    const topics = topicsForPlaceType(placeType.id)
    const modelName = new Map<string, string>(PREVIEW_MODELS.map((m) => [m.id, m.name]))
    const answers = q.responses.map<AnswerView>((r) => ({
      modelId: r.modelId,
      modelName: modelName.get(r.modelId) ?? r.modelId,
      status: r.status,
      measuredAt: null,
      text: r.responseText,
      entityNames: r.entities.map((e) => e.name),
      citationDomains: [],
      citations: [],
    }))
    const report = analyzeResponses(
      answers.map((a) => ({ model_id: a.modelId, model_name: a.modelName, status: a.status, response_text: a.text })),
      topics,
    )
    const regionPreview = regionSlug ? PREVIEW_REGIONS.find((r) => r.slug === regionSlug) : null
    return {
      mode: 'preview',
      slug,
      questionText: q.text,
      weekStart: PREVIEW_WEEK,
      genrankUrl,
      region: regionPreview ? { slug: regionPreview.slug, name: regionPreview.name } : null,
      placeTypeId: placeType.id,
      topics,
      report,
      answers,
      modelCoverage: modelCoverageOf(answers, topics),
      answeredModels: answers.filter((a) => a.status === 'ok' && a.text.length > 0).length,
      totalModels: PREVIEW_MODELS.length,
      places: previewPlacesForQuestion(q).map((p) => ({ ...p, mentions: q.responses.filter((r) => r.entities.some((e) => e.slug === p.slug)).length })),
      notice: previewNotice(),
      preview: true,
    }
  }

  /* ---------- live ---------- */
  let res = await getQuestionResults(slug, { region })
  let notice: Notice | undefined
  let usedRegion: string | null = regionSlug ? regionSlug : null

  // 실측: 전국 질문 슬러그에 region_id 를 주면 404 NOT_FOUND 다. 전국 질문이면 지역 없이 다시 읽는다.
  if (!res.ok && region && res.error.kind === 'NOT_FOUND') {
    const national = await getQuestionResults(slug)
    if (national.ok) {
      res = national
      usedRegion = null
      notice = {
        tone: 'info',
        title: '이 질문은 전국 단위로만 측정됩니다',
        body: '선택한 지역에서는 이 질문의 지역 결과가 없어 전국 결과를 보여 줍니다.',
        hint: '지역 질문은 지역 페이지에서 장소 유형별로 찾을 수 있습니다.',
      }
    }
  }

  if (!res.ok) {
    return {
      mode: 'live', slug, questionText: slug, weekStart: null, genrankUrl, region: null,
      placeTypeId: 'generic', topics: topicsForPlaceType('generic'), report: null, answers: [], modelCoverage: [],
      answeredModels: 0, totalModels: 0, places: [], error: genrankErrorCopy(res.error), errorKind: res.error.kind, preview: false,
    }
  }
  const data = res.data
  const categories = data.question.categories ?? []
  const placeType = placeTypeForCategoryKeys(categories)
  const topics = topicsForPlaceType(placeType.id)
  const modelNames = new Map((data.models ?? []).map((m) => [m.model_id, m.name]))
  const answers = toAnswers(data.responses ?? [], modelNames)
  const report = analyzeResponses(answers, topics)
  const answersView: AnswerView[] = (data.responses ?? []).map((r) => ({
    modelId: r.model_id,
    modelName: modelNames.get(r.model_id) ?? r.model_id,
    status: r.status,
    measuredAt: r.measured_at ?? null,
    text: r.response_text ?? '',
    entityNames: (r.entities ?? []).map((e) => e.name),
    citationDomains: (r.citations ?? []).map((c) => c.domain).filter(Boolean),
    citations: (r.citations ?? [])
      .filter((c) => Boolean(c.url))
      .slice(0, 8)
      .map((c) => ({ url: c.url, domain: c.domain, title: c.title ?? null })),
  }))
  const places = aggregatePlaces(data.responses ?? [])
  let regionInfo: { slug: string; name: string } | null = null
  if (usedRegion) {
    const map = await regionNameMap()
    regionInfo = { slug: usedRegion, name: map.get(usedRegion)?.name_ko ?? usedRegion }
  }
  return {
    mode: 'live',
    slug,
    questionText: data.question.text,
    weekStart: data.week_start ?? null,
    genrankUrl,
    region: regionInfo,
    placeTypeId: placeType.id,
    topics,
    report,
    answers: answersView,
    modelCoverage: modelCoverageOf(answersView, topics),
    answeredModels: report.answeredModels.length,
    totalModels: data.models?.length ?? answersView.length,
    places,
    notice,
    preview: false,
    methodologyVersion: data.methodology_version ?? null,
  }
}

/* ------------------------------------------------------------------ */
/* Place (entity)                                                      */
/* ------------------------------------------------------------------ */

export async function loadPlaceView(slug: string, fromSlug?: string, regionSlug?: string): Promise<PlaceView> {
  const genrankUrl = genrankEntityUrl(slug)
  const region = regionSlug || undefined

  if (!hasGenrankKey()) {
    if (!isPreviewEnabled()) {
      const c = errorCopy({ kind: 'NO_KEY' })
      return {
        mode: 'live', slug, name: slug, type: null, description: null, website: null, weekStart: null,
        genrankUrl, placeTypeId: 'generic', topics: topicsForPlaceType('generic'), report: null,
        usedQuestion: null, otherQuestions: [], mentions4w: null, categories: [], error: c, preview: false,
      }
    }
    const p = previewPlace(slug)
    if (!p) {
      return {
        mode: 'preview', slug, name: slug, type: null, description: null, website: null, weekStart: PREVIEW_WEEK,
        genrankUrl, placeTypeId: 'generic', topics: topicsForPlaceType('generic'), report: null,
        usedQuestion: null, otherQuestions: [], mentions4w: null, categories: [], notice: previewNotice(), preview: true,
        error: { ...errorCopy({ kind: 'NOT_FOUND' }), body: '예시 구조 프리뷰에는 이 장소의 예시가 없습니다.' },
      }
    }
    const q = fromSlug ? p.questions.find((x) => x.slug === fromSlug) ?? p.questions[0] : p.questions[0]
    const placeType = placeTypeForCategoryKey(q.categoryKey)
    const topics = topicsForPlaceType(placeType.id)
    const modelName = new Map<string, string>(PREVIEW_MODELS.map((m) => [m.id, m.name]))
    const answers: AnswerLike[] = q.responses.map((r) => ({
      model_id: r.modelId,
      model_name: modelName.get(r.modelId) ?? r.modelId,
      status: r.status,
      response_text: r.responseText,
      entities: r.entities,
    }))
    const report = analyzeForEntity(answers, { slug: p.slug, name: p.name }, topics)
    return {
      mode: 'preview', slug: p.slug, name: p.name, type: '예시 장소', description: '예시 구조 프리뷰의 가상 장소입니다.',
      website: null, weekStart: PREVIEW_WEEK, genrankUrl, placeTypeId: placeType.id, topics, report,
      usedQuestion: { slug: q.slug, text: q.text },
      otherQuestions: p.questions.filter((x) => x.slug !== q.slug).map((x) => ({ slug: x.slug, text: x.text })),
      mentions4w: report.answersOk, categories: [{ key: q.categoryKey, name: previewCategory(q.categoryKey)?.name ?? q.categoryKey, rank: 1, total: 3 }],
      notice: previewNotice(), preview: true,
    }
  }

  /* ---------- live ---------- */
  const ovRes = await getEntityOverview(slug, { region })
  if (!ovRes.ok) {
    return {
      mode: 'live', slug, name: slug, type: null, description: null, website: null, weekStart: null,
      genrankUrl, placeTypeId: 'generic', topics: topicsForPlaceType('generic'), report: null,
      usedQuestion: null, otherQuestions: [], mentions4w: null, categories: [], error: genrankErrorCopy(ovRes.error), errorKind: ovRes.error.kind, preview: false,
    }
  }
  const ov = ovRes.data
  const entity = ov.entity
  const catKeys = [...(ov.categories ?? []).map((c) => c.key), ...(entity.categories ?? []).map((c) => c.key)].filter(Boolean)
  const placeType = placeTypeForCategoryKeys(catKeys)
  const topics = topicsForPlaceType(placeType.id)

  const questions = ov.questions ?? []
  const targetSlug = fromSlug || questions[0]?.slug
  let report: GapReport | null = null
  let usedQuestion: { slug: string; text: string } | null = null
  // 실측 ov.runs[0] 은 수동 재실행(failed)일 수 있다. 완료된 실행의 주를 우선한다.
  const completedRun = (ov.runs ?? []).find((r) => r.status === 'completed') ?? ov.runs?.[0]
  let weekStart: string | null = completedRun?.week_start ?? null
  let notice: Notice | undefined

  if (targetSlug) {
    let qRes = await getQuestionResults(targetSlug, { region })
    // 전국 질문 슬러그에 region_id 를 주면 404 다. 전국 질문이면 지역 없이 다시 읽는다.
    if (!qRes.ok && region && qRes.error.kind === 'NOT_FOUND' && !targetSlug.includes('--')) {
      const national = await getQuestionResults(targetSlug)
      if (national.ok) qRes = national
    }
    if (qRes.ok) {
      const modelNames = new Map((qRes.data.models ?? []).map((m) => [m.model_id, m.name]))
      const answers = toAnswers(qRes.data.responses ?? [], modelNames)
      report = analyzeForEntity(answers, { slug: entity.slug, name: entity.name }, topics)
      usedQuestion = { slug: qRes.data.question.slug, text: qRes.data.question.text }
      weekStart = qRes.data.week_start ?? weekStart
    } else {
      notice = noticeFromError(qRes.error)
    }
  }

  return {
    mode: 'live',
    slug: entity.slug,
    name: entity.name,
    type: entity.type ?? null,
    description: entity.description ?? null,
    website: entity.website ?? null,
    weekStart,
    genrankUrl,
    placeTypeId: placeType.id,
    topics,
    report,
    usedQuestion,
    otherQuestions: questions.filter((q) => q.slug !== targetSlug).slice(0, 6).map((q) => ({ slug: q.slug, text: q.text })),
    mentions4w: entity.score_summary?.mentions_4w ?? null,
    categories: (ov.categories ?? []).slice(0, 4).map((c) => ({ key: c.key, name: c.name_ko, rank: c.rank, total: c.total })),
    notice,
    preview: false,
  }
}

/* ------------------------------------------------------------------ */
/* Region                                                              */
/* ------------------------------------------------------------------ */

export async function loadRegionView(slug: string): Promise<RegionView> {
  if (!hasGenrankKey()) {
    if (!isPreviewEnabled()) {
      const c = errorCopy({ kind: 'NO_KEY' })
      return { mode: 'live', slug, name: slug, level: null, leaves: [], totalLeafCount: 0, error: c, preview: false }
    }
    const r = PREVIEW_REGIONS.find((x) => x.slug === slug)
    if (!r) {
      return {
        mode: 'preview', slug, name: slug, level: null, leaves: [], totalLeafCount: 0, notice: previewNotice(), preview: true,
        error: { ...errorCopy({ kind: 'NOT_FOUND' }), body: '예시 구조 프리뷰에는 이 지역의 예시가 없습니다.' },
      }
    }
    return {
      mode: 'preview', slug: r.slug, name: r.name, level: r.level,
      leaves: Object.values(PREVIEW_CATEGORIES).map((c) => ({ key: c.key, name: c.name, published: true, weeksMeasured: 1 })),
      totalLeafCount: Object.values(PREVIEW_CATEGORIES).length,
      notice: previewNotice(), preview: true,
    }
  }
  const regionsRes = await getRegions()
  if (!regionsRes.ok) {
    return { mode: 'live', slug, name: slug, level: null, leaves: [], totalLeafCount: 0, error: genrankErrorCopy(regionsRes.error), preview: false }
  }
  const r = (regionsRes.data.regions ?? []).find((x) => x.slug === slug || x.id === slug)
  if (!r) {
    return { mode: 'live', slug, name: slug, level: null, leaves: [], totalLeafCount: 0, error: genrankErrorCopy({ kind: 'NOT_FOUND', message: '해당 지역이 /regions에 없습니다.' }), preview: false }
  }
  const catsRes = await getCategories({ limit: 1000 })
  const nameByKey = new Map<string, string>()
  if (catsRes.ok) for (const c of catsRes.data.categories ?? []) nameByKey.set(c.key, c.name_ko)
  const rawLeaves = r.leaves ?? []
  // 실측 /regions 의 leaves 에는 그 지역의 모든 업종이 들어 있다(부산 86개: 변호사·자동차정비·미용실…).
  // 이 도구가 안전 항목을 대조하는 8개 장소 유형과 연결된 leaf 만 남긴다.
  const typeOrder = new Map(PLACE_TYPES.map((pt, i) => [pt.id, i]))
  const appLeaves = rawLeaves
    .map((l) => ({ l, pt: PLACE_TYPES.find((p) => p.match.test(l.key)) }))
    .filter((x): x is { l: (typeof rawLeaves)[number]; pt: (typeof PLACE_TYPES)[number] } => Boolean(x.pt))
    .sort((a, b) => {
      const ta = typeOrder.get(a.pt.id) ?? 99
      const tb = typeOrder.get(b.pt.id) ?? 99
      if (ta !== tb) return ta - tb
      return (nameByKey.get(a.l.key) ?? a.l.key).localeCompare(nameByKey.get(b.l.key) ?? b.l.key, 'ko')
    })
  return {
    mode: 'live',
    slug: r.slug,
    name: r.name_ko,
    level: r.level,
    leaves: appLeaves.map(({ l }) => ({
      key: l.key,
      name: nameByKey.get(l.key) ?? l.key,
      published: l.published,
      weeksMeasured: l.weeks_measured,
    })),
    totalLeafCount: rawLeaves.length,
    preview: false,
  }
}

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

export async function loadSearchView(q: string): Promise<SearchView> {
  const query = q.trim()
  if (!hasGenrankKey()) {
    const ql = query.toLowerCase()
    const categories = Object.values(PREVIEW_CATEGORIES)
      .filter((c) => {
        if (!ql) return true
        const pt = PLACE_TYPES.find((p) => p.categoryKey === c.key)
        const hay = [c.name, c.key, pt?.label ?? '', pt?.blurb ?? ''].join(' ').toLowerCase()
        return hay.includes(ql)
      })
      .map((c) => ({ key: c.key, name: c.name, questions: c.questionCount, brands: c.brands }))
    const allPlaces = new Map<string, { slug: string; name: string; categories: string[] }>()
    for (const pq of PREVIEW_QUESTIONS) {
      for (const p of previewPlacesForQuestion(pq)) {
        if (ql && !p.name.toLowerCase().includes(ql) && !pq.text.toLowerCase().includes(ql)) continue
        const cur = allPlaces.get(p.slug) ?? { slug: p.slug, name: p.name, categories: [pq.categoryKey] }
        allPlaces.set(p.slug, cur)
      }
    }
    return { mode: 'preview', q: query, categories, entities: Array.from(allPlaces.values()).slice(0, 10), notice: previewNotice(), preview: true }
  }

  if (query.length < 2) {
    return { mode: 'live', q: query, categories: [], entities: [], preview: false }
  }
  const [catsRes, entRes] = await Promise.all([
    getCategories({ q: query, limit: 30 }),
    searchEntities(query, { limit: 10 }),
  ])
  const categories = catsRes.ok
    ? (catsRes.data.categories ?? []).map((c) => ({ key: c.key, name: c.name_ko, questions: c.questions, brands: c.brands }))
    : []
  const entities = entRes.ok
    ? (entRes.data.entities ?? []).map((e) => ({ slug: e.slug, name: e.name, categories: (e.categories ?? []).map((c) => c.name_ko).slice(0, 2) }))
    : []
  const err = !catsRes.ok ? catsRes.error : !entRes.ok ? entRes.error : null
  return {
    mode: 'live',
    q: query,
    categories,
    entities,
    notice: err ? noticeFromError(err) : undefined,
    error: err ? genrankErrorCopy(err) : undefined,
    preview: false,
  }
}
