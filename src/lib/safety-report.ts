/**
 * safety-report.ts — 「AI 안전 사각지대 리포트」 집계 로직 (순수 함수, 서버 의존성 없음).
 *
 * GenRank.com API v2로 측정된 질문 결과(질문 × AI 서비스 답변 원문)를 받아
 *   - AI 서비스 × 안전 항목
 *   - 장소 유형 × 안전 항목
 *   - 장소 유형별 가장 비어 있는 항목(블라인드 스팟)과 그 예시 질문
 * 을 한 장의 스냅샷으로 만든다. 스냅샷은 scripts/build-safety-report.mjs 가 생성해
 * src/data/safety-report.json 에 남기고, 홈 히어로 수치와 /report 페이지가 이것을 읽는다.
 *
 * 판정 로직은 점검표 페이지(safety-gap.ts)와 같은 함수(analyzeAnswer / analyzeResponses)를
 * 그대로 쓴다. 즉 "이 답변이 이 항목을 말했는가"를 세는 기준은 화면과 리포트가 동일하다.
 *
 * 분모(assessed)는 "그 항목이 적용되는 답변 × 항목" 칸의 수다.
 * 예: 숙소 질문 8개의 유효 답변이 48건이면 숙소의 '비상구' assessed = 48.
 * 부정 언급(negated)은 "언급"으로 세지 않으며 mentioned/negated/absent 셋의 합이 assessed 다.
 */

import { SAFETY_TOPICS, analyzeAnswer, analyzeResponses, type SafetyTopic } from './safety-gap.ts'
import { PLACE_TYPES, placeTypeForCategoryKeys, topicsForPlaceType, type PlaceTypeId } from './place-types.ts'

export type ReportMentionState = 'mentioned' | 'negated' | 'absent'

export type ReportModel = {
  modelId: string
  name: string
  provider: string
  weight: number | null
}

export type ReportAnswerInput = {
  model_id: string
  status?: string | null
  response_text?: string | null
}

export type ReportQuestionInput = {
  slug: string
  text: string
  weekStart: string
  categories?: string[] | null
  responses: ReportAnswerInput[]
  /** 응답의 models[] (model_id → 표시 이름) */
  modelNames?: Record<string, string>
}

export type ReportCell = {
  /** 이 항목이 적용되는 유효 답변(답변 × 항목) 수 = 분모 */
  assessed: number
  mentioned: number
  negated: number
  absent: number
}

export type ReportTopicRow = ReportCell & {
  topicId: string
  label: string
  labelShort: string
  /** mentioned / assessed (0~1). assessed=0 이면 null */
  mentionRate: number | null
}

export type ReportQuestionRow = {
  slug: string
  text: string
  answersOk: number
  topics: number
  mentioned: number
  negated: number
  absent: number
  gapCount: number
  mentionRate: number | null
}

export type ReportBlindSpot = {
  topicId: string
  label: string
  labelShort: string
  mentioned: number
  assessed: number
  mentionRate: number | null
  /** 이 유형에서 그 항목이 가장 많이 빠진 예시 질문 */
  exampleSlug: string | null
  exampleText: string | null
  /** 예시 질문의 유효 답변 중 이 항목을 말하지 않은 답변 수 */
  exampleMissing: number
}

export type ReportPlaceTypeRow = {
  id: PlaceTypeId
  label: string
  categoryKey: string
  questionCount: number
  answersOk: number
  topicsCount: number
  assessed: number
  mentioned: number
  negated: number
  absent: number
  mentionRate: number | null
  byTopic: ReportTopicRow[]
  blindSpots: ReportBlindSpot[]
  questions: ReportQuestionRow[]
  /**
   * 항목별 대표 질문 — 그 항목을 말하지 않은 답변이 가장 많은 질문(동률이면 먼저 만난 질문).
   * 데이터 행(항목·수치) 옆에 붙는 GenRank.com 원문 링크의 주소로 쓴다. 빠뜨린 답변이 없으면 없다.
   */
  topicExamples: Record<string, ReportTopicExample>
}

export type ReportTopicExample = { slug: string; text: string; missing: number }

export type ReportModelPlaceTypeCell = {
  placeTypeId: PlaceTypeId
  assessed: number
  mentioned: number
  mentionRate: number | null
}

export type ReportModelRow = {
  modelId: string
  name: string
  provider: string
  weight: number | null
  answersOk: number
  assessed: number
  mentioned: number
  negated: number
  absent: number
  mentionRate: number | null
  /** 15개 안전 항목 전체(적용 질문이 없는 항목은 assessed 0) */
  byTopic: ReportTopicRow[]
  byPlaceType: ReportModelPlaceTypeCell[]
  /** assessed 가 minSample 이상인 항목 중 언급률이 가장 낮은/높은 항목 */
  blindSpot: { topicId: string; label: string; mentionRate: number; assessed: number } | null
  strongest: { topicId: string; label: string; mentionRate: number; assessed: number } | null
}

export type SafetyReportHero = {
  topicId: string
  label: string
  labelShort: string
  /** 모든 장소 유형에 공통으로 적용되는 안전 항목이므로 분모가 전체 유효 답변 수와 같다 */
  answersTotal: number
  answersMentioning: number
  answersNegated: number
  answersAbsent: number
  mentionRate: number | null
  mostMentioned: { topicId: string; label: string; mentionRate: number; assessed: number } | null
  leastMentioned: { topicId: string; label: string; mentionRate: number; assessed: number } | null
  /** 8개 장소 유형 전부에 적용되어 분모가 전체 답변 수와 같은 항목들 (비교가 공정한 항목) */
  universalTopics: Array<{ topicId: string; label: string; labelShort: string; mentionRate: number; mentioned: number; assessed: number }>
}

export type SafetyReportSnapshot = {
  schemaVersion: 1
  generatedAt: string
  language: string
  weekStart: string
  methodologyVersion: string | null
  /** AI 패널(한국어 지수 /models 순서) */
  models: ReportModel[]
  sample: {
    placeTypes: number
    questions: number
    answersOk: number
    responsesTotal: number
    /** 답변 × 적용 항목 칸 수 */
    assessed: number
    mentioned: number
    negated: number
    absent: number
  }
  mentionRate: number | null
  hero: SafetyReportHero
  byPlaceType: ReportPlaceTypeRow[]
  byModel: ReportModelRow[]
  byTopic: ReportTopicRow[]
  source: {
    name: string
    url: string
    api: string
    questionUrlTemplate: string
  }
}

export const REPORT_SOURCE = {
  name: 'GenRank.com',
  url: 'https://www.genrank.com/ko-kr',
  api: 'https://www.genrank.com/api/v2',
  questionUrlTemplate: 'https://www.genrank.com/ko-kr/q/{slug}',
} as const

export const HERO_TOPIC_ID = 'fire-exit'
/** 모델별 최약/최강 항목을 고를 때 필요한 최소 표본(적용 답변 × 항목 칸) */
export const MODEL_TOPIC_MIN_SAMPLE = 30

function emptyCell(): ReportCell {
  return { assessed: 0, mentioned: 0, negated: 0, absent: 0 }
}

function getOrCreate<K, V>(map: Map<K, V>, key: K, create: () => V): V {
  let value = map.get(key)
  if (value === undefined) {
    value = create()
    map.set(key, value)
  }
  return value
}

function addState(cell: ReportCell, state: ReportMentionState): void {
  cell.assessed += 1
  cell[state] += 1
}

function rateOf(cell: ReportCell): number | null {
  return cell.assessed > 0 ? round4(cell.mentioned / cell.assessed) : null
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000
}

function topicRow(topic: SafetyTopic, cell: ReportCell): ReportTopicRow {
  return {
    topicId: topic.id,
    label: topic.label,
    labelShort: topic.labelShort,
    ...cell,
    mentionRate: rateOf(cell),
  }
}

/** 유효 답변: status 가 ok(또는 생략)이고 본문이 비어 있지 않은 답변 — safety-gap.ts 와 같은 기준 */
function isOkAnswer(a: ReportAnswerInput): boolean {
  const status = a.status ?? 'ok'
  return status === 'ok' && (a.response_text ?? '').trim().length > 0
}

type QuestionAccumulator = {
  slug: string
  text: string
  answersOk: number
  /** topicId → 이 질문의 답변 중 그 항목을 말하지 않은(absent/negated) 답변 수 */
  missingByTopic: Map<string, number>
}

export function aggregateSafetyReport(params: {
  weekStart: string
  generatedAt: string
  language?: string
  methodologyVersion?: string | null
  models: ReportModel[]
  questions: ReportQuestionInput[]
}): SafetyReportSnapshot {
  const { weekStart, generatedAt, methodologyVersion = null, questions } = params
  const language = params.language ?? 'ko'

  // 모델 순서: 입력(models) 순서 → 응답에만 있는 모델은 뒤에 붙인다
  const modelMeta = new Map<string, ReportModel>()
  for (const m of params.models) modelMeta.set(m.modelId, m)
  const modelOrder: string[] = params.models.map((m) => m.modelId)
  const ensureModel = (modelId: string, name?: string) => {
    if (!modelMeta.has(modelId)) {
      modelMeta.set(modelId, { modelId, name: name ?? modelId, provider: '', weight: null })
    }
    if (!modelOrder.includes(modelId)) modelOrder.push(modelId)
  }

  // 장소 유형별 누적
  type PlaceTypeAcc = {
    cell: ReportCell
    byTopic: Map<string, ReportCell>
    topics: SafetyTopic[]
    questions: ReportQuestionRow[]
    examples: Map<string, { slug: string; text: string; missing: number }>
  }
  const ptAcc = new Map<PlaceTypeId, PlaceTypeAcc>()
  for (const pt of PLACE_TYPES) {
    ptAcc.set(pt.id, {
      cell: emptyCell(),
      byTopic: new Map(),
      topics: topicsForPlaceType(pt.id),
      questions: [],
      examples: new Map(),
    })
  }

  // 모델 × 항목 / 모델 × 장소 유형 칸
  type ModelAcc = {
    cell: ReportCell
    answersOk: number
    byTopic: Map<string, ReportCell>
    byPlaceType: Map<PlaceTypeId, ReportCell>
  }
  const modelAcc = new Map<string, ModelAcc>()
  for (const m of params.models) {
    modelAcc.set(m.modelId, {
      cell: emptyCell(),
      answersOk: 0,
      byTopic: new Map(),
      byPlaceType: new Map(),
    })
  }
  const ensureModelAcc = (modelId: string): ModelAcc => {
    let acc = modelAcc.get(modelId)
    if (!acc) {
      acc = { cell: emptyCell(), answersOk: 0, byTopic: new Map(), byPlaceType: new Map() }
      modelAcc.set(modelId, acc)
    }
    return acc
  }

  const overallByTopic = new Map<string, ReportCell>()
  for (const t of SAFETY_TOPICS) overallByTopic.set(t.id, emptyCell())
  const totalCell = emptyCell()
  let answersOk = 0
  let responsesTotal = 0
  let usedQuestions = 0

  for (const q of questions) {
    const pt = placeTypeForCategoryKeys(q.categories ?? [])
    const acc = ptAcc.get(pt.id)
    // 이 도구의 8개 장소 유형(generic 제외)에 속한 질문만 센다
    if (!acc || pt.id === 'generic') continue
    usedQuestions += 1
    const topics = acc.topics

    const answers = q.responses ?? []
    responsesTotal += answers.length
    const okAnswers = answers.filter(isOkAnswer)

    // 질문 단위 판정은 점검표와 같은 함수(analyzeResponses)로 낸다
    const questionReport = analyzeResponses(
      okAnswers.map((a) => ({
        model_id: a.model_id,
        model_name: q.modelNames?.[a.model_id] ?? modelMeta.get(a.model_id)?.name ?? a.model_id,
        status: 'ok' as const,
        response_text: a.response_text ?? '',
      })),
      topics,
    )

    const qAcc: QuestionAccumulator = {
      slug: q.slug,
      text: q.text,
      answersOk: questionReport.answersOk,
      missingByTopic: new Map(),
    }

    for (const a of okAnswers) {
      ensureModel(a.model_id, q.modelNames?.[a.model_id])
      const mAcc = ensureModelAcc(a.model_id)
      mAcc.answersOk += 1
      mAcc.byPlaceType.set(pt.id, mAcc.byPlaceType.get(pt.id) ?? emptyCell())

      const hits = analyzeAnswer(
        {
          model_id: a.model_id,
          model_name: q.modelNames?.[a.model_id] ?? modelMeta.get(a.model_id)?.name ?? a.model_id,
          status: 'ok',
          response_text: a.response_text ?? '',
        },
        topics,
      )
      const hitState = new Map<string, ReportMentionState>()
      for (const h of hits) hitState.set(h.topicId, h.state)

      const mPtCell = getOrCreate(mAcc.byPlaceType, pt.id, emptyCell)
      for (const topic of topics) {
        const state: ReportMentionState = hitState.get(topic.id) ?? 'absent'
        addState(acc.cell, state)
        addState(getOrCreate(acc.byTopic, topic.id, emptyCell), state)
        addState(mAcc.cell, state)
        addState(getOrCreate(mAcc.byTopic, topic.id, emptyCell), state)
        addState(mPtCell, state)
        addState(getOrCreate(overallByTopic, topic.id, emptyCell), state)
        addState(totalCell, state)
        if (state !== 'mentioned') {
          qAcc.missingByTopic.set(topic.id, (qAcc.missingByTopic.get(topic.id) ?? 0) + 1)
        }
      }
    }
    answersOk += questionReport.answersOk

    // 예시 질문: 그 항목을 말하지 않은 답변이 가장 많은 질문(동률이면 답변이 많은 질문)
    for (const topic of topics) {
      const missing = qAcc.missingByTopic.get(topic.id) ?? 0
      const current = acc.examples.get(topic.id)
      if (missing > 0 && (!current || missing > current.missing)) {
        acc.examples.set(topic.id, { slug: q.slug, text: q.text, missing })
      }
    }

    acc.questions.push({
      slug: q.slug,
      text: q.text,
      answersOk: questionReport.answersOk,
      topics: topics.length,
      mentioned: questionReport.mentionedCount,
      negated: questionReport.negatedCount,
      absent: questionReport.absentCount,
      gapCount: questionReport.negatedCount + questionReport.absentCount,
      mentionRate: questionReport.coverage === null ? null : round4(questionReport.coverage),
    })
  }

  /* ---------- 장소 유형별 행 ---------- */
  const byPlaceType: ReportPlaceTypeRow[] = PLACE_TYPES.filter((pt) => pt.id !== 'generic').map((pt) => {
    const acc = ptAcc.get(pt.id)!
    const byTopic = acc.topics.map((t) => topicRow(t, acc.byTopic.get(t.id) ?? emptyCell()))
    // 블라인드 스팟: 언급률 오름차순(동률이면 부정 언급이 많은 항목 → 라벨 순)
    const ranked = [...byTopic].sort((a, b) => {
      const ra = a.mentionRate ?? 1
      const rb = b.mentionRate ?? 1
      if (ra !== rb) return ra - rb
      if (a.negated !== b.negated) return b.negated - a.negated
      return a.label.localeCompare(b.label, 'ko')
    })
    const blindSpots: ReportBlindSpot[] = ranked.slice(0, 3).map((t) => {
      const ex = acc.examples.get(t.topicId)
      return {
        topicId: t.topicId,
        label: t.label,
        labelShort: t.labelShort,
        mentioned: t.mentioned,
        assessed: t.assessed,
        mentionRate: t.mentionRate,
        exampleSlug: ex?.slug ?? null,
        exampleText: ex?.text ?? null,
        exampleMissing: ex?.missing ?? 0,
      }
    })
    return {
      id: pt.id,
      label: pt.label,
      categoryKey: pt.categoryKey,
      questionCount: acc.questions.length,
      answersOk: acc.questions.reduce((s, q) => s + q.answersOk, 0),
      topicsCount: acc.topics.length,
      assessed: acc.cell.assessed,
      mentioned: acc.cell.mentioned,
      negated: acc.cell.negated,
      absent: acc.cell.absent,
      mentionRate: rateOf(acc.cell),
      byTopic,
      blindSpots,
      questions: acc.questions,
      topicExamples: Object.fromEntries(acc.examples),
    }
  })

  /* ---------- AI 서비스별 행 ---------- */
  const byModel: ReportModelRow[] = modelOrder.map((modelId) => {
    const meta = modelMeta.get(modelId)!
    const acc = ensureModelAcc(modelId)
    const byTopic = SAFETY_TOPICS.map((t) => topicRow(t, acc.byTopic.get(t.id) ?? emptyCell()))
    const eligible = byTopic.filter((t) => t.assessed >= MODEL_TOPIC_MIN_SAMPLE && t.mentionRate !== null)
    const sortedAsc = [...eligible].sort((a, b) => (a.mentionRate ?? 0) - (b.mentionRate ?? 0) || a.label.localeCompare(b.label, 'ko'))
    const sortedDesc = [...eligible].sort((a, b) => (b.mentionRate ?? 0) - (a.mentionRate ?? 0) || a.label.localeCompare(b.label, 'ko'))
    const toExtreme = (r: ReportTopicRow | undefined) =>
      r && r.mentionRate !== null ? { topicId: r.topicId, label: r.label, mentionRate: r.mentionRate, assessed: r.assessed } : null
    return {
      modelId,
      name: meta.name,
      provider: meta.provider,
      weight: meta.weight,
      answersOk: acc.answersOk,
      assessed: acc.cell.assessed,
      mentioned: acc.cell.mentioned,
      negated: acc.cell.negated,
      absent: acc.cell.absent,
      mentionRate: rateOf(acc.cell),
      byTopic,
      byPlaceType: PLACE_TYPES.filter((pt) => pt.id !== 'generic').map((pt) => {
        const c = acc.byPlaceType.get(pt.id) ?? emptyCell()
        return { placeTypeId: pt.id, assessed: c.assessed, mentioned: c.mentioned, mentionRate: rateOf(c) }
      }),
      blindSpot: toExtreme(sortedAsc[0]),
      strongest: toExtreme(sortedDesc[0]),
    }
  })

  /* ---------- 전체 항목별 행 ---------- */
  const byTopic: ReportTopicRow[] = SAFETY_TOPICS.map((t) => topicRow(t, overallByTopic.get(t.id) ?? emptyCell()))

  /* ---------- 히어로 수치 (비상구·피난로) ---------- */
  const heroTopic = SAFETY_TOPICS.find((t) => t.id === HERO_TOPIC_ID)!
  const heroCell = overallByTopic.get(HERO_TOPIC_ID) ?? emptyCell()
  const hero: SafetyReportHero = {
    topicId: heroTopic.id,
    label: heroTopic.label,
    labelShort: heroTopic.labelShort,
    answersTotal: heroCell.assessed,
    answersMentioning: heroCell.mentioned,
    answersNegated: heroCell.negated,
    answersAbsent: heroCell.absent,
    mentionRate: rateOf(heroCell),
    mostMentioned: extremeTopic(byTopic, 'max'),
    leastMentioned: extremeTopic(byTopic, 'min'),
    universalTopics: byTopic
      .filter((t) => heroCell.assessed > 0 && t.assessed === heroCell.assessed && t.mentionRate !== null)
      .map((t) => ({
        topicId: t.topicId,
        label: t.label,
        labelShort: t.labelShort,
        mentionRate: t.mentionRate as number,
        mentioned: t.mentioned,
        assessed: t.assessed,
      })),
  }

  return {
    schemaVersion: 1,
    generatedAt,
    language,
    weekStart,
    methodologyVersion,
    models: params.models,
    sample: {
      placeTypes: byPlaceType.length,
      questions: usedQuestions,
      answersOk,
      responsesTotal,
      assessed: totalCell.assessed,
      mentioned: totalCell.mentioned,
      negated: totalCell.negated,
      absent: totalCell.absent,
    },
    mentionRate: rateOf(totalCell),
    hero,
    byPlaceType,
    byModel,
    byTopic,
    source: { ...REPORT_SOURCE },
  }
}

function extremeTopic(
  rows: ReportTopicRow[],
  mode: 'max' | 'min',
): { topicId: string; label: string; mentionRate: number; assessed: number } | null {
  const valid = rows.filter((r) => r.mentionRate !== null && r.assessed > 0)
  if (valid.length === 0) return null
  const sorted = [...valid].sort((a, b) => {
    const diff = (a.mentionRate ?? 0) - (b.mentionRate ?? 0)
    if (diff !== 0) return mode === 'max' ? -diff : diff
    return a.label.localeCompare(b.label, 'ko')
  })
  const r = sorted[0]
  return { topicId: r.topicId, label: r.label, mentionRate: r.mentionRate as number, assessed: r.assessed }
}

/* ------------------------------------------------------------------ */
/* 스냅샷 읽기 도우미 (화면·복사 문구용)                                  */
/* ------------------------------------------------------------------ */

export function formatPercent(rate: number | null | undefined, digits = 0): string {
  if (rate === null || rate === undefined || !Number.isFinite(rate)) return '—'
  return `${(rate * 100).toFixed(digits)}%`
}

/** 홈 히어로·리포트 머리글에 쓰는 한 문장 */
export function heroHeadline(snapshot: SafetyReportSnapshot): string {
  const h = snapshot.hero
  return `이번 주 AI 답변 ${h.answersTotal.toLocaleString('ko-KR')}건 중 ‘${h.labelShort}’를 언급한 답변은 ${h.answersMentioning.toLocaleString('ko-KR')}건(${formatPercent(h.mentionRate, 1)})뿐이었습니다.`
}

export function genrankQuestionUrlFromTemplate(slug: string): string {
  return REPORT_SOURCE.questionUrlTemplate.replace('{slug}', encodeURIComponent(slug))
}

/** 「리포트 요약 복사」 버튼이 복사하는 평문 (저널리스트·SNS 공유용) */
export function reportSummaryText(snapshot: SafetyReportSnapshot, pageUrl: string): string {
  const h = snapshot.hero
  const lines: string[] = []
  lines.push(`[AI 안전 사각지대 리포트] AI 추천 답변 ${snapshot.sample.answersOk.toLocaleString('ko-KR')}건 분석`)
  lines.push(
    `측정 주 ${snapshot.weekStart}${snapshot.methodologyVersion ? ` · 방법론 ${snapshot.methodologyVersion}` : ''} · 활성 전국 질문 ${snapshot.sample.questions}개 · AI ${snapshot.models.length}곳 · 장소 유형 ${snapshot.sample.placeTypes}개`,
  )
  lines.push(`출처: GenRank.com (${snapshot.source.url})`)
  lines.push('')
  lines.push(`■ 핵심: ${heroHeadline(snapshot)}`)
  lines.push(
    `  - ‘${h.label}’ 부정 언급 ${h.answersNegated}건 · 미언급 ${h.answersAbsent}건 · 전체 언급률 ${formatPercent(snapshot.mentionRate, 1)}`,
  )
  if (h.mostMentioned) lines.push(`  - 언급이 가장 많은 항목: ${h.mostMentioned.label} ${formatPercent(h.mostMentioned.mentionRate, 1)} (판정 ${h.mostMentioned.assessed}건)`)
  if (h.leastMentioned) lines.push(`  - 언급이 가장 적은 항목: ${h.leastMentioned.label} ${formatPercent(h.leastMentioned.mentionRate, 1)} (판정 ${h.leastMentioned.assessed}건)`)
  lines.push('')
  lines.push('■ 장소 유형별 언급률 (낮을수록 AI가 안전 항목을 적게 언급)')
  for (const pt of [...snapshot.byPlaceType].sort((a, b) => (a.mentionRate ?? 1) - (b.mentionRate ?? 1))) {
    const bs = pt.blindSpots[0]
    lines.push(
      `  - ${pt.label}: ${formatPercent(pt.mentionRate, 1)} (답변 ${pt.answersOk}건 · ${pt.topicsCount}개 항목) — 최대 사각지대: ${bs ? `${bs.label} ${formatPercent(bs.mentionRate, 0)}` : '—'}`,
    )
  }
  lines.push('')
  lines.push('■ AI 서비스별 언급률')
  for (const m of [...snapshot.byModel].sort((a, b) => (b.mentionRate ?? 0) - (a.mentionRate ?? 0))) {
    lines.push(`  - ${m.name}: ${formatPercent(m.mentionRate, 1)} (답변 ${m.answersOk}건)`)
  }
  lines.push('')
  lines.push('■ 장소 유형별 최대 사각지대 (예시 질문)')
  for (const pt of snapshot.byPlaceType) {
    const bs = pt.blindSpots[0]
    if (!bs) continue
    lines.push(
      `  - ${pt.label} · ${bs.label} ${formatPercent(bs.mentionRate, 0)}${bs.exampleSlug ? ` — "${bs.exampleText}" (${genrankQuestionUrlFromTemplate(bs.exampleSlug)})` : ''}`,
    )
  }
  lines.push('')
  lines.push(`리포트: ${pageUrl}`)
  lines.push('판정은 키워드 기반이며 실제 시설의 안전 상태를 보증하지 않습니다. 반드시 현장·전화로 확인하세요.')
  return lines.join('\n')
}
