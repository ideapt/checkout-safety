import test from 'node:test'
import assert from 'node:assert/strict'
import {
  analyzeAnswer,
  analyzeForEntity,
  analyzeResponses,
  splitSentences,
  summarizeGap,
  topicsByIds,
  type AnswerLike,
} from '../src/lib/safety-gap.ts'
import { weekNumber, weekLabel, weekRange } from '../src/lib/format.ts'

const topics = topicsByIds(['fire-exit', 'fire-equipment', 'evac-ladder', 'hygiene', 'aed'])

const ok = (model: string, text: string, entities: AnswerLike['entities'] = []): AnswerLike => ({
  model_id: model,
  model_name: model.toUpperCase(),
  status: 'ok',
  response_text: text,
  entities,
})

test('키워드가 있는 문장을 언급으로 판별하고 근거 문장을 남긴다', () => {
  const hits = analyzeAnswer(ok('chatgpt', '객실이 넓습니다. 비상구는 복도 끝에 있어 안심입니다. 조식이 좋습니다.'), topics)
  const exit = hits.find((h) => h.topicId === 'fire-exit')
  assert.ok(exit, 'fire-exit hit expected')
  assert.equal(exit.state, 'mentioned')
  assert.match(exit.snippet, /비상구/)
})

test('부정 표현과 함께 나오면 negated 로 판별한다', () => {
  const hits = analyzeAnswer(ok('claude', '예시 리조트는 가족에게 인기입니다. 완강기 위치는 답변에 담기 어렵습니다.'), topics)
  const ladder = hits.find((h) => h.topicId === 'evac-ladder')
  assert.ok(ladder)
  assert.equal(ladder.state, 'negated')
})

test('언급이 없는 항목은 absent 로 남고 gapTopicIds 에 들어간다', () => {
  const report = analyzeResponses(
    [
      ok('chatgpt', '예시 호텔은 객실이 넓고 주차가 편합니다.'),
      ok('gemini', '예시 호텔은 조식이 좋습니다. 비상구가 가까워 안심입니다.'),
    ],
    topics,
  )
  assert.equal(report.answersOk, 2)
  assert.equal(report.mentionedCount, 1)
  assert.equal(report.negatedCount, 0)
  assert.equal(report.absentCount, 4)
  assert.equal(report.findings.find((f) => f.topicId === 'fire-exit')?.state, 'mentioned')
  assert.deepEqual(report.findings.find((f) => f.topicId === 'fire-exit')?.mentionedModels, ['gemini'])
  assert.ok(report.gapTopicIds.includes('hygiene'))
  assert.ok(!report.gapTopicIds.includes('fire-exit'))
  assert.equal(report.coverage, 1 / 5)
})

test('status 가 ok 가 아니거나 본문이 빈 답변은 분석에서 빠진다', () => {
  const report = analyzeResponses(
    [
      ok('chatgpt', '소화기가 복도에 있습니다.'),
      { model_id: 'naver-ai-tab', status: 'empty', response_text: '' },
      { model_id: 'gemini', status: 'failed', response_text: '비상구' },
    ],
    topics,
  )
  assert.equal(report.answersAnalyzed, 3)
  assert.equal(report.answersOk, 1)
  assert.deepEqual(report.answeredModels, ['chatgpt'])
  assert.equal(report.findings.find((f) => f.topicId === 'fire-equipment')?.state, 'mentioned')
  assert.equal(report.findings.find((f) => f.topicId === 'fire-exit')?.state, 'absent')
})

test('답변이 하나도 없으면 모든 항목이 no_data 이고 coverage 는 null', () => {
  const report = analyzeResponses([], topics)
  assert.equal(report.coverage, null)
  assert.ok(report.findings.every((f) => f.state === 'no_data'))
  assert.equal(summarizeGap(report, topics.length), '분석할 답변이 없습니다')
})

test('라틴 약어는 대소문자를 구분하지 않는다 (aed / AED)', () => {
  const hits = analyzeAnswer(ok('chatgpt', '프런트 옆에 aed가 있고 119 신고 안내가 있습니다.'), topics)
  assert.equal(hits.find((h) => h.topicId === 'aed')?.state, 'mentioned')
})

test('엔티티별 분석은 그 장소가 이름을 올린 답변만 골라 다시 센다', () => {
  const answers = [
    ok('chatgpt', '예시 호텔 가는 비상구가 가깝습니다.', [{ slug: 'example-stay-a', name: '예시 호텔 가' }]),
    ok('claude', '예시 리조트 나는 수영장이 좋습니다.', [{ slug: 'example-stay-b', name: '예시 리조트 나' }]),
    ok('gemini', '예시 호텔 가는 소화기가 있습니다.', [{ slug: 'example-stay-a', name: '예시 호텔 가' }]),
  ]
  const forA = analyzeForEntity(answers, { slug: 'example-stay-a', name: '예시 호텔 가' }, topics)
  assert.equal(forA.answersOk, 2)
  assert.equal(forA.findings.find((f) => f.topicId === 'fire-exit')?.state, 'mentioned')
  assert.equal(forA.findings.find((f) => f.topicId === 'fire-equipment')?.state, 'mentioned')
  assert.equal(forA.findings.find((f) => f.topicId === 'hygiene')?.state, 'absent')

  const forB = analyzeForEntity(answers, { slug: 'example-stay-b', name: '예시 리조트 나' }, topics)
  assert.equal(forB.answersOk, 1)
  assert.equal(forB.mentionedCount, 0)
})

test('엔티티 목록에 없어도 원문에 긴 이름이 정확히 있으면 포함한다', () => {
  const answers = [ok('chatgpt', '예시 리조트 나는 비상구가 가깝습니다.')]
  const report = analyzeForEntity(answers, { slug: 'x', name: '예시 리조트 나' }, topics)
  assert.equal(report.answersOk, 1)
})

test('문장 분리는 마침표·줄바꿈을 기준으로 한다', () => {
  const sentences = splitSentences('첫 문장입니다. 둘째 문장!\n셋째 줄')
  assert.equal(sentences.length, 3)
  assert.equal(sentences[2], '셋째 줄')
})

test('실측 데이터 오탐 가드: 병원의 "소화기내과"는 소화기(消火器) 언급이 아니다', () => {
  const clinic = analyzeAnswer(
    ok('gemini', '서울아산병원은 심장, 소화기, 내분비, 신경, 정형외과 등 다수의 중증 임상 분야에서 1위입니다.'),
    topicsByIds(['fire-equipment']),
  )
  assert.equal(clinic.length, 0)
  const clinic2 = analyzeAnswer(ok('naver', '내분비내과 1위 | 서울아산병원 | 2위 | 소화기내과 | 서울아산병원 | 5위'), topicsByIds(['fire-equipment']))
  assert.equal(clinic2.length, 0)
  // 반대로 실제 소화기 언급은 그대로 잡는다
  const fire = analyzeAnswer(ok('claude', '복도 끝에 소화기가 비치되어 있습니다.'), topicsByIds(['fire-equipment']))
  assert.equal(fire[0]?.state, 'mentioned')
})

test('실측 데이터 오탐 가드: 전화번호·가격의 119는 응급 언급이 아니다', () => {
  const phone = analyzeAnswer(ok('google', '강천면 걸촌동길 40 · 010-4278-1119 · 일요일 08:00~21:30'), topicsByIds(['aed']))
  assert.equal(phone.length, 0)
  const price = analyzeAnswer(ok('google', '1박 119,000원입니다.'), topicsByIds(['aed']))
  assert.equal(price.length, 0)
  const call = analyzeAnswer(ok('claude', '심정지가 보이면 119에 신고하고 AED를 사용하세요.'), topicsByIds(['aed']))
  assert.equal(call[0]?.state, 'mentioned')
})

test("실측 데이터 오탐 가드: '동반'은 반려동물 문맥일 때만 반려동물 안전 언급이다", () => {
  const kids = analyzeAnswer(ok('gemini', '영유아 동반 가족에게 인기 있는 키즈 리조트입니다.'), topicsByIds(['pet']))
  assert.equal(kids.length, 0)
  const pets = analyzeAnswer(ok('luna', '아이·반려견 동반 여부를 알려 주시면 추려 드릴게요.'), topicsByIds(['pet']))
  assert.equal(pets[0]?.state, 'mentioned')
})

test("실측 데이터 오탐 가드: '사우나'는 물놀이 안전 언급으로 세지 않는다", () => {
  const sauna = analyzeAnswer(ok('gemini', '객실과 무엇보다 대욕탕(사우나)을 무료로 이용할 수 있습니다.'), topicsByIds(['water']))
  assert.equal(sauna.length, 0)
  const pool = analyzeAnswer(ok('naver', '아이들이 좋아하는 사계절 온수풀 수영장이 있습니다.'), topicsByIds(['water']))
  assert.equal(pool[0]?.state, 'mentioned')
})

test('측정 주 라벨: 2026-12-27 → 2026-53주, 2027-01-03 → 2027-01주', () => {
  assert.equal(weekNumber('2026-12-27'), '2026-53')
  assert.equal(weekNumber('2027-01-03'), '2027-01')
  // 2025-12-28(일) 주의 월요일은 2025-12-29 → ISO 2026-W01
  assert.equal(weekNumber('2025-12-28'), '2026-01')
  assert.equal(weekNumber('2026-01-04'), '2026-02')
  assert.equal(weekLabel('2026-12-27'), '2026-53주')
  assert.equal(weekRange('2026-12-27'), '2026-12-27 ~ 2027-01-02')
  assert.equal(weekLabel(null), '측정 주 확인 중')
})
