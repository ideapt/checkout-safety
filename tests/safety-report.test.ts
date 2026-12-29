import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  aggregateSafetyReport,
  formatPercent,
  heroHeadline,
  reportSummaryText,
  type ReportModel,
  type ReportQuestionInput,
  type SafetyReportSnapshot,
} from '../src/lib/safety-report.ts'
import { buildInquiryScript, isGapState, type InquiryItem } from '../src/lib/inquiry-script.ts'
import { PLACE_TYPES } from '../src/lib/place-types.ts'

/* ------------------------------------------------------------------ */
/* aggregateSafetyReport — 합성 데이터                                  */
/* ------------------------------------------------------------------ */

const models: ReportModel[] = [
  { modelId: 'm1', name: 'Model One', provider: 'P', weight: 0.6 },
  { modelId: 'm2', name: 'Model Two', provider: 'Q', weight: 0.4 },
]

const questions: ReportQuestionInput[] = [
  {
    slug: 'stay-q1',
    text: '예시 숙소 질문',
    weekStart: '2026-12-27',
    categories: ['places-accommodations'],
    responses: [
      { model_id: 'm1', status: 'ok', response_text: '예시 호텔은 비상구가 복도 끝에 있어 안심입니다. 조식이 좋습니다.' },
      { model_id: 'm2', status: 'ok', response_text: '예시 호텔은 객실이 넓고 전망이 좋습니다.' },
    ],
    modelNames: { m1: 'Model One', m2: 'Model Two' },
  },
  {
    slug: 'dining-q1',
    text: '예시 식당 질문',
    weekStart: '2026-12-27',
    categories: ['places-dining-korean'],
    responses: [
      { model_id: 'm1', status: 'ok', response_text: '음식점 위생등급이 우수하고 주차장이 넓습니다.' },
      { model_id: 'm2', status: 'ok', response_text: '주차가 불가능하고 알레르기 안내가 없는 집입니다.' },
    ],
    modelNames: { m1: 'Model One', m2: 'Model Two' },
  },
  {
    slug: 'unrelated-q',
    text: '이 도구의 8개 유형에 없는 질문',
    weekStart: '2026-12-27',
    categories: ['software-industry-booking'],
    responses: [{ model_id: 'm1', status: 'ok', response_text: '비상구 얘기를 아무리 해도 이 질문은 제외된다.' }],
  },
]

function makeSnapshot() {
  return aggregateSafetyReport({
    weekStart: '2026-12-27',
    generatedAt: '2026-12-28T01:00:00.000Z',
    methodologyVersion: '7.3',
    models,
    questions,
  })
}

test('장소 유형 × 안전 항목 집계: 유효 답변 × 적용 항목 칸을 분모로 센다', () => {
  const s = makeSnapshot()
  // 8개 유형에 속하지 않는 질문은 빠진다
  assert.equal(s.sample.questions, 2)
  assert.equal(s.sample.answersOk, 4)
  assert.equal(s.sample.responsesTotal, 4)

  const stay = s.byPlaceType.find((p) => p.id === 'stay')!
  const dining = s.byPlaceType.find((p) => p.id === 'dining')!
  // 숙소 11개 항목 × 답변 2건 = 22칸, 식당 7개 항목 × 2건 = 14칸
  assert.equal(stay.topicsCount, 11)
  assert.equal(stay.assessed, 22)
  assert.equal(dining.topicsCount, 7)
  assert.equal(dining.assessed, 14)
  assert.equal(s.sample.assessed, 36)

  // 숙소: m1 이 비상구만 언급
  assert.equal(stay.mentioned, 1)
  assert.equal(stay.byTopic.find((t) => t.topicId === 'fire-exit')?.mentioned, 1)
  assert.equal(stay.byTopic.find((t) => t.topicId === 'fire-exit')?.assessed, 2)

  // 식당: 언급 3(위생등급→식품안전 포함, 주차), 부정 2(주차·알레르기), 칸 합 = assessed
  assert.equal(dining.mentioned, 3)
  assert.equal(dining.negated, 2)
  assert.equal(dining.mentioned + dining.negated + dining.absent, dining.assessed)
  assert.equal(dining.byTopic.find((t) => t.topicId === 'allergy')?.negated, 1)
  assert.equal(dining.byTopic.find((t) => t.topicId === 'food-safety')?.mentioned, 1)

  // 전체 합 = 유형별 합
  assert.equal(s.sample.mentioned, 4)
  assert.equal(s.sample.negated, 2)
  assert.equal(s.byPlaceType.reduce((sum, p) => sum + p.mentioned, 0), s.sample.mentioned)
  assert.equal(s.sample.mentioned + s.sample.negated + s.sample.absent, s.sample.assessed)
})

test('질문 행은 analyzeResponses 와 같은 판정을 낸다 (부정보다 언급이 우선)', () => {
  const s = makeSnapshot()
  const dining = s.byPlaceType.find((p) => p.id === 'dining')!
  const row = dining.questions[0]
  // 위생등급(식품안전), 주차(언급+부정 → 언급) = 3 언급 · 알레르기 부정 1 · 나머지 3 미언급
  assert.equal(row.mentioned, 3)
  assert.equal(row.negated, 1)
  assert.equal(row.absent, 3)
  assert.equal(row.gapCount, 4)
  assert.equal(row.topics, 7)
  assert.equal(row.mentionRate, Math.round((3 / 7) * 10000) / 10000)
})

test('AI 서비스 × 안전 항목: 서비스별 언급·부정·분모와 최약·최강 항목', () => {
  const s = makeSnapshot()
  const m1 = s.byModel.find((m) => m.modelId === 'm1')!
  const m2 = s.byModel.find((m) => m.modelId === 'm2')!
  assert.equal(m1.assessed, 18)
  assert.equal(m1.mentioned, 4)
  assert.equal(m2.mentioned, 0)
  assert.equal(m2.negated, 2)
  assert.equal(m2.mentionRate, 0)
  assert.equal(m1.byPlaceType.find((p) => p.placeTypeId === 'dining')?.mentioned, 3)
  // 합성 표본은 항목당 최대 2칸이라 최소 표본(30칸)에 못 미쳐 최약·최강 항목을 고르지 않는다
  assert.equal(m1.blindSpot, null)
  assert.equal(m1.strongest, null)
})

test('히어로 수치: 모든 유형에 적용되는 비상구는 분모가 전체 유효 답변 수다', () => {
  assert.ok(PLACE_TYPES.every((pt) => pt.topicIds.includes('fire-exit')))
  const s = makeSnapshot()
  assert.equal(s.hero.topicId, 'fire-exit')
  assert.equal(s.hero.answersTotal, s.sample.answersOk)
  assert.equal(s.hero.answersTotal, 4)
  assert.equal(s.hero.answersMentioning, 1)
  assert.equal(s.hero.mentionRate, 0.25)
  assert.equal(s.hero.answersAbsent, 3)
  assert.equal(s.hero.universalTopics[0].topicId, 'fire-exit')
  assert.match(heroHeadline(s), /AI 답변 4건 중 ‘비상구’를 언급한 답변은 1건\(25\.0%\)/)
})

test('블라인드 스팟: 언급률이 낮은 항목부터, 예시 질문과 빠진 답변 수를 남긴다', () => {
  const s = makeSnapshot()
  const dining = s.byPlaceType.find((p) => p.id === 'dining')!
  assert.equal(dining.blindSpots.length, 3)
  // 0% 중 부정 언급이 있는 알레르기가 먼저
  assert.equal(dining.blindSpots[0].topicId, 'allergy')
  assert.equal(dining.blindSpots[0].exampleSlug, 'dining-q1')
  assert.equal(dining.blindSpots[0].exampleMissing, 2)
  assert.equal(dining.mentionRate, Math.round((3 / 14) * 10000) / 10000)
})

test('요약 문구와 백분율 형식', () => {
  const s = makeSnapshot()
  assert.equal(formatPercent(0), '0%')
  assert.equal(formatPercent(0.0962, 1), '9.6%')
  assert.equal(formatPercent(null), '—')
  const text = reportSummaryText(s, 'https://example.test/report')
  assert.match(text, /출처: GenRank\.com/)
  assert.match(text, /https:\/\/example\.test\/report/)
  assert.match(text, /측정 주 2026-12-27/)
  assert.match(text, /리포트: https:\/\/example\.test\/report/)
})

/* ------------------------------------------------------------------ */
/* 전화·문자 문의 스크립트                                              */
/* ------------------------------------------------------------------ */

const items: InquiryItem[] = [
  { id: 'fire-exit', label: '비상구·피난로', state: 'absent' },
  { id: 'hygiene', label: '위생·청결·소독', state: 'mentioned' },
  { id: 'evac-ladder', label: '완강기·고층 대피', state: 'negated' },
  { id: 'aed', label: '응급·AED', state: 'no_data' },
]

test('문의 스크립트는 체크되지 않은 미언급·부정 언급 항목만 담는다', () => {
  assert.equal(isGapState('absent'), true)
  assert.equal(isGapState('negated'), true)
  assert.equal(isGapState('mentioned'), false)
  assert.equal(isGapState('no_data'), false)

  const script = buildInquiryScript({ items, placeLabel: '숙소' })
  assert.equal(script.count, 2)
  assert.deepEqual(script.topicIds, ['fire-exit', 'evac-ladder'])
  assert.match(script.text, /숙소 예약 전에/)
  assert.match(script.text, /비상구·피난로/)
  assert.match(script.text, /완강기·고층 대피/)
  assert.match(script.text, /①/)
  assert.match(script.text, /②/)
  assert.match(script.text, /알려 주실 수 있을까요\?/)
  assert.match(script.text, /감사합니다\.$/)
  // 언급됨·답변 없음 항목은 문장에 들어가지 않는다
  assert.ok(!script.text.includes('위생·청결·소독'))
  assert.ok(!script.text.includes('응급·AED'))
  // 한 줄(단일 문단) 스크립트
  assert.ok(!script.text.includes('\n'))
})

test('항목이 하나면 ① 없이 한 문장으로 묻고, 남은 항목이 없으면 빈 스크립트다', () => {
  const one = buildInquiryScript({ items: [{ id: 'fire-exit', label: '비상구·피난로', state: 'absent' }] })
  assert.equal(one.count, 1)
  assert.match(one.text, /혹시/)
  assert.ok(!one.text.includes('①'))
  assert.match(one.text, /안녕하세요, 예약 전에/)

  const none = buildInquiryScript({ items: [{ id: 'hygiene', label: '위생·청결·소독', state: 'mentioned' }] })
  assert.equal(none.count, 0)
  assert.equal(none.text, '')
  assert.deepEqual(none.topicIds, [])
})

test('모르는 항목 id 는 라벨로 문장을 만든다 (ASK 표에 없어도 깨지지 않음)', () => {
  const script = buildInquiryScript({ items: [{ id: 'custom-topic', label: '맞춤 항목', state: 'absent' }] })
  assert.match(script.text, /맞춤 항목/)
})

/* ------------------------------------------------------------------ */
/* 커밋된 스냅샷(src/data/safety-report.json) 무결성                      */
/* ------------------------------------------------------------------ */

test('커밋된 실측 스냅샷: 표본·합계·교차표가 서로 맞는다', () => {
  const raw = readFileSync(new URL('../src/data/safety-report.json', import.meta.url), 'utf8')
  const s = JSON.parse(raw) as SafetyReportSnapshot
  assert.equal(s.schemaVersion, 1)
  assert.match(s.weekStart, /^\d{4}-\d{2}-\d{2}$/)
  assert.ok(s.sample.questions > 0 && s.sample.answersOk > 0)
  assert.equal(s.sample.mentioned + s.sample.negated + s.sample.absent, s.sample.assessed)
  assert.equal(s.byPlaceType.length, 8)
  assert.equal(s.byModel.length, s.models.length)
  // 히어로(비상구)는 8개 유형 전부에 적용되므로 분모 = 전체 유효 답변 수
  assert.equal(s.hero.answersTotal, s.sample.answersOk)
  assert.equal(s.hero.answersMentioning + s.hero.answersNegated + s.hero.answersAbsent, s.hero.answersTotal)
  assert.equal(s.hero.answersMentioning, s.byTopic.find((t) => t.topicId === 'fire-exit')?.mentioned)
  // 유형별 질문 수·합계
  assert.equal(s.byPlaceType.reduce((n, p) => n + p.questionCount, 0), s.sample.questions)
  for (const pt of s.byPlaceType) {
    assert.equal(pt.questions.length, pt.questionCount)
    assert.equal(pt.mentioned + pt.negated + pt.absent, pt.assessed)
    assert.equal(pt.blindSpots.length, 3)
    for (const bs of pt.blindSpots) assert.ok(bs.exampleSlug, `${pt.id} ${bs.topicId} 예시 질문`)
  }
  assert.equal(s.byPlaceType.reduce((n, p) => n + p.mentioned, 0), s.sample.mentioned)
  assert.equal(s.byModel.reduce((n, m) => n + m.mentioned, 0), s.sample.mentioned)
  assert.equal(s.byModel.reduce((n, m) => n + m.assessed, 0), s.sample.assessed)
  for (const m of s.byModel) {
    assert.equal(m.mentioned + m.negated + m.absent, m.assessed)
    // 실측 표본에서는 모든 서비스의 최약 항목이 비상구(0%)로 계산된다
    assert.ok(m.blindSpot, `${m.name} 최약 항목`)
    assert.equal(m.blindSpot?.topicId, 'fire-exit')
    assert.equal(m.blindSpot?.mentionRate, 0)
    assert.ok(m.strongest && m.strongest.mentionRate > 0)
  }
  // 출처 표기
  assert.equal(s.source.name, 'GenRank.com')
  assert.match(s.source.url, /^https:\/\/www\.genrank\.com/)
})
