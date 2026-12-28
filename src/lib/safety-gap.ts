/**
 * safety-gap.ts — GenRank.com 답변 원문에서 "안전·위생·대피" 언급 여부를 판별한다.
 *
 * 서버 전용 의존성이 없는 순수 모듈이다(유닛 테스트에서 그대로 import 한다).
 * 판별 방식은 키워드 기반이며, 의미 추론이 아니다. 판별 결과는 "AI 답변이 이 항목을
 * 말했는가"만 뜻하며, 실제 시설이 안전한지를 뜻하지 않는다.
 */

export type MentionState = 'mentioned' | 'negated' | 'absent' | 'no_data'

export type SafetyTopic = {
  id: string
  /** 점검표에 표시되는 이름 */
  label: string
  /** 좁은 자리(뱃지·표)에 쓰는 짧은 이름 */
  labelShort: string
  /** 답변 원문에서 찾을 키워드(어간 중심, 부분 일치) */
  keywords: string[]
  /** 이 항목이 왜 확인 대상인지 한 줄 */
  why: string
  /** 현장에서 무엇을 확인할지 */
  check: string
  /** safety-standards.ts 의 기준 id */
  standardIds: string[]
}

export type ResponseEntity = { id?: string; slug: string; name: string }

export type AnswerLike = {
  model_id: string
  model_name?: string
  status?: 'ok' | 'empty' | 'failed'
  response_text: string
  measured_at?: string
  entities?: ResponseEntity[]
}

export type Evidence = {
  modelId: string
  modelName: string
  state: 'mentioned' | 'negated'
  snippet: string
}

export type TopicFinding = {
  topicId: string
  state: MentionState
  answerCount: number
  mentionedModels: string[]
  negatedModels: string[]
  evidence: Evidence[]
}

export type GapReport = {
  answersAnalyzed: number
  answersOk: number
  answeredModels: string[]
  findings: TopicFinding[]
  mentionedCount: number
  negatedCount: number
  absentCount: number
  /** topicCount 대비 "확인 언급" 비율(0~1). 분석 답변이 없으면 null */
  coverage: number | null
  /** AI가 아예 언급하지 않았거나 부정적으로만 언급한 항목 id */
  gapTopicIds: string[]
}

/**
 * 안전·위생·대피 항목 사전.
 * 키워드는 명사 어간이라 조사가 붙어도 부분 일치("비상구는" ⊃ "비상구")로 잡힌다.
 */
export const SAFETY_TOPICS: SafetyTopic[] = [
  {
    id: 'fire-exit',
    label: '비상구·피난로',
    labelShort: '비상구',
    keywords: [
      '비상구', '비상 출구', '피난구', '피난 통로', '피난통로', '피난로', '대피로', '대피 경로',
      '비상계단', '비상 계단', '피난계단', '피난 계단', '유도등', '피난유도', '대피 안내', '대피안내',
    ],
    why: '불이 났을 때 가장 먼저 필요한 것은 막히지 않은 출구다.',
    check: '객실에서 가장 가까운 비상구까지 가는 길이 막혀 있지 않은지, 유도등이 켜지는지 직접 걸어 확인',
    standardIds: ['fire-exit-law', 'fire-exit-emergency-light'],
  },
  {
    id: 'fire-equipment',
    label: '소화기·화재경보',
    labelShort: '소화기',
    keywords: [
      '소화기', '소화전', '스프링클러', '화재경보', '화재 경보', '화재감지', '화재 감지',
      '연기감지', '연기 감지', '단독경보', '자동화재', '감지기',
    ],
    why: '초기 화재를 발견하고 알리는 장비가 눈에 보이는 곳에 있어야 한다.',
    check: '복도·객실 주변 소화기 위치와 화재감지기·경보기 상태를 눈으로 확인',
    standardIds: ['fire-equipment-law'],
  },
  {
    id: 'evac-ladder',
    label: '완강기·고층 대피',
    labelShort: '완강기',
    keywords: ['완강기', '구조대', '피난기구', '피난 사다리', '피난사다리', '고층 대피', '고층 탈출'],
    why: '숙박시설(휴양콘도미니엄 제외)은 층별 피난기구 외에 객실마다 완강기 1개 또는 객실별 수용인원 수 이상의 간이완강기를 추가로 설치해야 한다(2026. 3. 1. 시행).',
    check: '객실 창가·복도의 완강기(또는 피난기구) 위치와 사용법 안내판 확인',
    standardIds: ['evac-ladder-nftc301'],
  },
  {
    id: 'earthquake',
    label: '지진·옥외대피소',
    labelShort: '지진',
    keywords: ['지진', '옥외대피', '옥외 대피', '대피소', '대피 장소', '대피장소', '긴급재난문자', '국민행동요령'],
    why: '흔들림이 멈추면 계단으로 나와 운동장·공원 같은 넓은 곳으로 대피해야 한다.',
    check: '건물 밖 가까운 넓은 공터·옥외대피장소 위치와 대피 경로 확인',
    standardIds: ['earthquake-mois'],
  },
  {
    id: 'hygiene',
    label: '위생·청결·소독',
    labelShort: '위생',
    keywords: ['위생', '청결', '소독', '살균', '청소 상태', '청소상태', '침구', '먼지', '냄새'],
    why: '숙소·식당의 청결과 소독은 눈으로, 직원에게 직접 확인해야 한다.',
    check: '객실·침구·욕실·식기의 청결과 소독·교체 주기 확인',
    standardIds: ['hygiene-mfds'],
  },
  {
    id: 'food-safety',
    label: '식품안전·원산지',
    labelShort: '식품안전',
    keywords: ['식중독', '원산지', '유통기한', '유통 기한', '소비기한', '위생등급', '위생 등급', 'HACCP', '해썹', '조리 과정', '조리과정', '가열'],
    why: '음식점 위생등급과 원산지 표시는 예약 전에 확인할 수 있는 공개 정보다.',
    check: '음식점 위생등급·원산지 표시와 조리·보관 상태 확인',
    standardIds: ['food-safety-mfds', 'origin-label'],
  },
  {
    id: 'allergy',
    label: '알레르기·식이',
    labelShort: '알레르기',
    keywords: ['알레르기', '알러지', '유발물질', '글루텐', '채식', '비건', '견과', '복숭아', '갑각류'],
    why: 'AI 추천에는 메뉴의 알레르기 유발물질이 거의 나오지 않는다.',
    check: '사용 식재료·알레르기 유발물질을 직원에게 문의하고 표시 확인',
    standardIds: ['allergen-label'],
  },
  {
    id: 'accessibility',
    label: '장애인·유모차 접근성',
    labelShort: '접근성',
    keywords: ['장애인', '휠체어', '경사로', '엘리베이터', '승강기', '점자', '접근성', '유모차'],
    why: '경사로·승강기·장애인 화장실 유무는 편의증진법 편의시설이지만 AI 답변에는 드물다.',
    check: '출입구 경사로·승강기·장애인 화장실 유무를 예약 전 확인',
    standardIds: ['accessibility-law'],
  },
  {
    id: 'parking',
    label: '주차·진입로',
    labelShort: '주차',
    keywords: ['주차', '주차장', '발렛', '진입로', '셔틀', '대중교통'],
    why: '야간 도착·짐이 많을 때 진입로와 주차 높이 제한이 변수가 된다.',
    check: '주차 가능 대수·높이 제한·진입로와 야간 출입 방법 확인',
    standardIds: ['parking-law'],
  },
  {
    id: 'cctv',
    label: 'CCTV·안전요원·비상연락',
    labelShort: 'CCTV',
    keywords: ['CCTV', '시시티비', '안전요원', '안전 요원', '경비', '보안요원', '비상 연락', '비상연락', '비상벨'],
    why: '야간에 문제가 생겼을 때 연락할 곳과 감시·비상벨 위치를 알아야 한다.',
    check: 'CCTV·비상벨 위치와 야간 비상 연락처(프런트·당직) 확인',
    standardIds: ['cctv-pipa'],
  },
  {
    id: 'aed',
    label: '응급·AED',
    labelShort: 'AED',
    keywords: ['AED', '자동심장충격기', '구급함', '응급처치', '응급 처치', '심폐소생', '119'],
    why: '심정지가 생기면 4분 안에 AED를 써야 한다.',
    check: '가까운 AED·구급함 위치와 119 신고 후 대피 경로 확인',
    standardIds: ['aed-emergency-law'],
  },
  {
    id: 'gas-electric',
    label: '가스·전기·환기',
    labelShort: '가스·환기',
    keywords: ['일산화탄소', '가스', '누전', '차단기', '전기', '환기', '난방'],
    why: '캠핑·숙소에서 일산화탄소 중독과 누전은 치명적이다.',
    check: '가스·전기 차단기 위치와 환기, 일산화탄소 경보기 상태 확인',
    standardIds: ['camping-co-mois'],
  },
  {
    id: 'water',
    label: '물놀이·수영장',
    labelShort: '물놀이',
    // 실측 답변에서 '사우나'는 업체 이름·대욕탕 소개("대욕탕(사우나) 무료")에 자주 나와
    // 물놀이 안전과 무관한 언급이 잡히므로 뺐다. 수영장·물놀이·구명조끼만 본다.
    keywords: ['수영장', '물놀이', '구명조끼', '구명 조끼', '풀장', '안전요원'],
    why: '수영장·물놀이 시설은 안전요원 배치와 구명조끼가 기본이다.',
    check: '안전요원 배치·구명조끼 비치·수심 안내 확인',
    standardIds: ['water-safety-mois'],
  },
  {
    id: 'child',
    label: '어린이 안전',
    labelShort: '어린이',
    keywords: ['안전문', '안전 문', '난간', '아기 침대', '아기침대', '미끄럼', '놀이시설', '키즈', '어린이'],
    why: '창문·복층 난간, 침대 고정은 아이와 함께일 때 먼저 볼 것이다.',
    check: '창문·복층 난간, 안전문, 아기 침대 고정 상태 확인',
    standardIds: ['child-safety-kca'],
  },
  {
    id: 'pet',
    label: '반려동물 안전',
    labelShort: '반려동물',
    keywords: ['목줄', '리드줄', '입마개', '맹견', '예방접종', '동반', '반려동물'],
    why: '반려동물 동반 가능 여부와 안전 규정은 시설마다 다르다.',
    check: '반려동물 동반 규정·목줄/입마개·예방접종 확인',
    standardIds: ['pet-law'],
  },
]

export const TOPIC_BY_ID: Record<string, SafetyTopic> = Object.fromEntries(
  SAFETY_TOPICS.map((t) => [t.id, t]),
)

export function topicsByIds(ids: string[]): SafetyTopic[] {
  return ids.map((id) => TOPIC_BY_ID[id]).filter((t): t is SafetyTopic => Boolean(t))
}

/** 키워드 → 정규식 캐시. 라틴 약어(AED, CCTV, HACCP)는 대소문자를 구분하지 않는다. */
const keywordRegexCache = new Map<string, RegExp>()

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function keywordRegex(keyword: string): RegExp {
  let re = keywordRegexCache.get(keyword)
  if (!re) {
    re = new RegExp(escapeRegExp(keyword), 'i')
    keywordRegexCache.set(keyword, re)
  }
  return re
}

/** 부정 표현: 키워드 주변에 "없다·불가·어렵다" 가 있으면 "확인 언급"이 아니라 "부정 언급"으로 본다. */
const NEGATION_RE = /(없음|없다|없는|없어|없이|불가|어렵|미흡|미비|부족|마련되지|확인되지|안\s?된|않|미설치|폐쇄)/

/**
 * 실측 답변에서 확인된 동음·다의어 오탐을 막는 문맥 가드.
 * 키워드 주변(앞 8자 ~ 뒤 24자)이 이 정규식에 걸리면 그 키워드 일치는 버린다.
 */
const KEYWORD_FALSE_POSITIVE_GUARDS: Record<string, RegExp> = {
  // 소화기(消火器) vs 소화기(消化器): "소화기내과", "심장, 소화기, 내분비…" 같은 의료 문맥은 소방 장비가 아니다
  '소화기': /소화기\s*(내과|외과|계통|계|관|질환|암|출혈|장|검사|치료|점막|기관지|병원)|내분비|신경과|정형외과|호흡기|비뇨|혈액|종양|류마티스|임상/,
  // 119 가격(119,000원)·전화번호(…-1119)에 걸리지 않게: 앞뒤에 숫자·쉼표가 있으면 버린다
  '119': /\d119|119[\d,]|119\s*원/,
  // 라스베이거스·가스라이팅 같은 외래어 안의 '가스'
  '가스': /(라스|베)가스|가스라이팅|가스펠/,
}

/**
 * 문맥이 꼭 있어야 하는 키워드(예: '동반'은 반려동물·애견 문맥일 때만 반려동물 안전 언급).
 * 주변 문맥이 이 정규식과 맞지 않으면 그 키워드 일치는 버린다.
 */
const KEYWORD_REQUIRED_CONTEXT: Record<string, RegExp> = {
  '동반': /(반려|애견|강아지|고양이|펫|목줄|리드줄|입마개|맹견|동물)/,
}

export function normalizeText(text: string): string {
  return (text ?? '').replace(/\r\n/g, '\n').replace(/[ \t\u00a0]+/g, ' ').trim()
}

/** 답변을 문장 단위로 나눈다. 줄바꿈·마침표·물음표·느낌표 기준. */
export function splitSentences(text: string): string[] {
  return normalizeText(text)
    .split(/(?<=[.!?。！？])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
}

function findEvidence(text: string, keywords: string[]): { sentence: string; negated: boolean } | null {
  const sentences = splitSentences(text)
  for (const sentence of sentences) {
    for (const kw of keywords) {
      const m = keywordRegex(kw).exec(sentence)
      if (!m) continue
      const idx = m.index
      const context = sentence.slice(Math.max(0, idx - 8), Math.min(sentence.length, idx + kw.length + 24))
      const guard = KEYWORD_FALSE_POSITIVE_GUARDS[kw]
      if (guard && guard.test(context)) continue
      const required = KEYWORD_REQUIRED_CONTEXT[kw]
      if (required && !required.test(context)) continue
      // 키워드 뒤 24자(또는 문장 끝까지)와 문장 앞뒤를 함께 본다
      const around = sentence.slice(Math.max(0, idx - 16), Math.min(sentence.length, idx + kw.length + 24))
      const negated = NEGATION_RE.test(around)
      return { sentence: truncate(sentence, 140), negated }
    }
  }
  return null
}

function truncate(s: string, max: number): string {
  return s.length <= max ? s : s.slice(0, max - 1).trimEnd() + '…'
}

/** 한 답변에서 각 항목의 언급 상태를 판정한다. */
export function analyzeAnswer(
  answer: AnswerLike,
  topics: SafetyTopic[],
): { topicId: string; state: 'mentioned' | 'negated'; snippet: string }[] {
  const text = normalizeText(answer.response_text ?? '')
  if (!text) return []
  const hits: { topicId: string; state: 'mentioned' | 'negated'; snippet: string }[] = []
  for (const topic of topics) {
    const ev = findEvidence(text, topic.keywords)
    if (!ev) continue
    hits.push({
      topicId: topic.id,
      state: ev.negated ? 'negated' : 'mentioned',
      snippet: ev.sentence,
    })
  }
  return hits
}

/**
 * 답변 목록 전체를 분석해 항목별 "언급됨 / 부정 언급 / 미언급" 을 낸다.
 * status 가 'ok' 가 아니거나 response_text 가 비어 있는 답변은 분석 대상에서 빼되 개수는 남긴다.
 */
export function analyzeResponses(answers: AnswerLike[], topics: SafetyTopic[]): GapReport {
  const okAnswers = answers.filter((a) => (a.status ?? 'ok') === 'ok' && normalizeText(a.response_text ?? '').length > 0)
  const findings: TopicFinding[] = topics.map((topic) => ({
    topicId: topic.id,
    state: 'no_data',
    answerCount: okAnswers.length,
    mentionedModels: [],
    negatedModels: [],
    evidence: [],
  }))
  const byId = new Map(findings.map((f) => [f.topicId, f]))

  for (const a of okAnswers) {
    const modelId = a.model_id
    const modelName = a.model_name ?? a.model_id
    const hits = analyzeAnswer(a, topics)
    for (const hit of hits) {
      const f = byId.get(hit.topicId)
      if (!f) continue
      f.evidence.push({ modelId, modelName, state: hit.state, snippet: hit.snippet })
      if (hit.state === 'mentioned') {
        if (!f.mentionedModels.includes(modelId)) f.mentionedModels.push(modelId)
      } else {
        if (!f.negatedModels.includes(modelId)) f.negatedModels.push(modelId)
      }
    }
  }

  let mentionedCount = 0
  let negatedCount = 0
  let absentCount = 0
  const gapTopicIds: string[] = []

  for (const f of findings) {
    if (okAnswers.length === 0) {
      f.state = 'no_data'
      continue
    }
    if (f.mentionedModels.length > 0) {
      f.state = 'mentioned'
      mentionedCount += 1
    } else if (f.negatedModels.length > 0) {
      f.state = 'negated'
      negatedCount += 1
      gapTopicIds.push(f.topicId)
    } else {
      f.state = 'absent'
      absentCount += 1
      gapTopicIds.push(f.topicId)
    }
  }

  const topicCount = topics.length
  return {
    answersAnalyzed: answers.length,
    answersOk: okAnswers.length,
    answeredModels: dedupe(okAnswers.map((a) => a.model_id)),
    findings,
    mentionedCount,
    negatedCount,
    absentCount,
    coverage: topicCount > 0 && okAnswers.length > 0 ? mentionedCount / topicCount : null,
    gapTopicIds,
  }
}

function dedupe<T>(arr: T[]): T[] {
  return Array.from(new Set(arr))
}

/** 특정 장소(엔티티)가 이름을 올린 답변만 골라 같은 분석을 반복한다. */
export function analyzeForEntity(
  answers: AnswerLike[],
  entity: { slug: string; name: string },
  topics: SafetyTopic[],
): GapReport {
  const name = normalizeText(entity.name)
  const scoped = answers.filter((a) => {
    if (a.entities?.some((e) => e.slug === entity.slug || e.name === entity.name)) return true
    // GenRank가 엔티티를 못 붙인 답변도 원문에 정확한 이름이 있으면 포함한다(짧은 이름은 오탐 방지)
    if (name.length >= 3 && normalizeText(a.response_text ?? '').includes(name)) return true
    return false
  })
  const report = analyzeResponses(scoped, topics)
  return { ...report, answersAnalyzed: scoped.length }
}

/** 사람이 읽는 한 줄 요약. */
export function summarizeGap(report: GapReport, topicCount: number): string {
  if (report.answersOk === 0) return '분석할 답변이 없습니다'
  if (report.absentCount + report.negatedCount === 0) {
    return `${topicCount}개 항목 모두 AI 답변에 언급됨`
  }
  return `${topicCount}개 항목 중 ${report.absentCount + report.negatedCount}개 미확인 (미언급 ${report.absentCount} · 부정 언급 ${report.negatedCount})`
}

/** 점검표·공유 텍스트에 쓰는 상태 라벨 */
export function stateLabel(state: MentionState): string {
  switch (state) {
    case 'mentioned':
      return '언급됨'
    case 'negated':
      return '부정 언급'
    case 'absent':
      return '미언급'
    default:
      return '답변 없음'
  }
}
