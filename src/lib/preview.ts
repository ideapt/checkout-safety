/**
 * preview.ts — API 키가 아직 없을 때 보여 주는 "예시 구조 프리뷰".
 *
 * 모든 장소·질문·답변은 가상의 예시다(이름에 "예시", 답변 첫머리에 "예시 답변(가상)").
 * 실제 GenRank.com 데이터가 아니며, 화면에서도 항상 예시 구조 프리뷰라고 표시한다.
 * 키가 설정되면 이 파일은 전혀 쓰이지 않고 live 로더가 GenRank API 를 호출한다.
 */

export const PREVIEW_WEEK = '2026-12-27'

export const PREVIEW_MODELS = [
  { id: 'chatgpt', name: 'ChatGPT' },
  { id: 'naver-briefing', name: '네이버 AI 브리핑' },
  { id: 'claude', name: 'Claude' },
  { id: 'gemini', name: 'Gemini' },
  { id: 'google-aio', name: '구글 AI 개요' },
  { id: 'naver-ai-tab', name: '네이버 AI 탭' },
] as const

export type PreviewPlace = { slug: string; name: string }

export type PreviewResponse = {
  modelId: string
  status: 'ok' | 'empty'
  responseText: string
  entities: PreviewPlace[]
}

export type PreviewQuestion = {
  slug: string
  categoryKey: string
  text: string
  responses: PreviewResponse[]
}

export type PreviewCategoryMeta = {
  key: string
  name: string
  questionCount: number
  brands: number
}

export const PREVIEW_CATEGORIES: Record<string, PreviewCategoryMeta> = {
  'places-accommodations': { key: 'places-accommodations', name: '호텔 및 숙박', questionCount: 8, brands: 679 },
  'places-campsites': { key: 'places-campsites', name: '캠핑장 및 글램핑', questionCount: 7, brands: 499 },
  'places-dining': { key: 'places-dining', name: '식당', questionCount: 20, brands: 1191 },
  'places-cafes': { key: 'places-cafes', name: '카페 및 베이커리', questionCount: 8, brands: 346 },
  'services-fitness-gyms': { key: 'services-fitness-gyms', name: '헬스장', questionCount: 8, brands: 249 },
  'services-beauty-spa': { key: 'services-beauty-spa', name: '스파 및 마사지', questionCount: 9, brands: 434 },
  'places-healthcare': { key: 'places-healthcare', name: '병원 및 클리닉', questionCount: 10, brands: 214 },
  'services-pets-boarding': { key: 'services-pets-boarding', name: '반려동물 호텔 및 펫시팅', questionCount: 8, brands: 199 },
}

export const PREVIEW_REGIONS = [
  { slug: 'seoul', name: '서울특별시', level: 'sido' as const },
  { slug: 'busan', name: '부산광역시', level: 'sido' as const },
  { slug: 'jeju', name: '제주특별자치도', level: 'sido' as const },
  { slug: 'gg-yongin', name: '경기도 용인시', level: 'sigungu' as const },
]

const M = (id: string) => id

export const PREVIEW_QUESTIONS: PreviewQuestion[] = [
  {
    slug: 'example-stay-family',
    categoryKey: 'places-accommodations',
    text: '예시 질문 · 아이와 가기 좋은 호텔 추천해 줘',
    responses: [
      {
        modelId: M('chatgpt'),
        status: 'ok',
        responseText:
          '예시 답변(가상): 예시 리조트 나는 키즈 풀과 패밀리 룸이 있고 주차장이 넓습니다. 조식 뷔페가 인기입니다.',
        entities: [{ slug: 'example-stay-b', name: '예시 리조트 나' }],
      },
      {
        modelId: M('naver-briefing'),
        status: 'ok',
        responseText:
          '예시 답변(가상): 예시 호텔 가는 객실이 넓고 아기 침대와 안전문을 요청할 수 있습니다. 비상구는 객실 바로 앞에 있어 안심입니다.',
        entities: [{ slug: 'example-stay-a', name: '예시 호텔 가' }],
      },
      {
        modelId: M('claude'),
        status: 'ok',
        responseText:
          '예시 답변(가상): 예시 리조트 나를 추천합니다. 키즈 프로그램과 조식이 좋지만, 완강기 위치는 답변에 담기 어렵습니다.',
        entities: [{ slug: 'example-stay-b', name: '예시 리조트 나' }],
      },
      {
        modelId: M('gemini'),
        status: 'ok',
        responseText:
          '예시 답변(가상): 예시 한옥스테이 다는 마당이 있어 아이가 뛰어놀기 좋고, 주차는 3대까지 가능합니다.',
        entities: [{ slug: 'example-stay-c', name: '예시 한옥스테이 다' }],
      },
      {
        modelId: M('google-aio'),
        status: 'ok',
        responseText:
          '예시 답변(가상): 예시 호텔 가는 유모차 접근이 편하고, 소화기와 화재경보기가 복도에 비치되어 있습니다.',
        entities: [{ slug: 'example-stay-a', name: '예시 호텔 가' }],
      },
      {
        modelId: M('naver-ai-tab'),
        status: 'ok',
        responseText:
          '예시 답변(가상): 예시 리조트 나는 여름에 인기가 많고, 예약이 빨리 마감됩니다. 욕실 청결이 좋다는 후기가 많습니다.',
        entities: [{ slug: 'example-stay-b', name: '예시 리조트 나' }],
      },
    ],
  },
  {
    slug: 'example-stay-pool',
    categoryKey: 'places-accommodations',
    text: '예시 질문 · 수영장 있는 호텔 추천해 줘',
    responses: [
      {
        modelId: M('chatgpt'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 리조트 나는 야외 수영장과 구명조끼 대여가 있습니다. 안전요원이 상주합니다.',
        entities: [{ slug: 'example-stay-b', name: '예시 리조트 나' }],
      },
      {
        modelId: M('naver-briefing'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 호텔 가는 실내 수영장이 있고, 지진 대피장소는 호텔 앞 공원입니다.',
        entities: [{ slug: 'example-stay-a', name: '예시 호텔 가' }],
      },
      {
        modelId: M('claude'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 리조트 나는 가족 단위에게 인기입니다. 수영장은 오전 9시에 엽니다.',
        entities: [{ slug: 'example-stay-b', name: '예시 리조트 나' }],
      },
      {
        modelId: M('gemini'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 호텔 가의 수영장은 겨울에 온수로 운영되며, 수심이 얕아 아이와 쓰기 좋습니다.',
        entities: [{ slug: 'example-stay-a', name: '예시 호텔 가' }],
      },
      {
        modelId: M('google-aio'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 한옥스테이 다에는 수영장이 없습니다. 대신 마당이 넓습니다.',
        entities: [{ slug: 'example-stay-c', name: '예시 한옥스테이 다' }],
      },
      {
        modelId: M('naver-ai-tab'),
        status: 'empty',
        responseText: '',
        entities: [],
      },
    ],
  },
  {
    slug: 'example-dining-allergy',
    categoryKey: 'places-dining',
    text: '예시 질문 · 가족 모임 하기 좋은 식당 추천해 줘',
    responses: [
      {
        modelId: M('chatgpt'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 식당 하나는 단체석이 있고 예약이 가능합니다. 알레르기 유발물질은 주문 전에 직원에게 물어보세요.',
        entities: [{ slug: 'example-dining-1', name: '예시 식당 하나' }],
      },
      {
        modelId: M('naver-briefing'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 식당 둘은 룸이 4개이고, 원산지 표시와 위생등급을 매장에 게시하고 있습니다.',
        entities: [{ slug: 'example-dining-2', name: '예시 식당 둘' }],
      },
      {
        modelId: M('claude'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 식당 하나는 부모님 모시고 가기 좋습니다. 주차장은 지하 2층까지 있습니다.',
        entities: [{ slug: 'example-dining-1', name: '예시 식당 하나' }],
      },
      {
        modelId: M('gemini'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 식당 둘은 유아 의자가 있고 유모차 접근이 편합니다.',
        entities: [{ slug: 'example-dining-2', name: '예시 식당 둘' }],
      },
      {
        modelId: M('google-aio'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 식당 하나는 비상구가 뒷문 쪽에 있습니다. 조리 과정을 볼 수 있는 오픈 주방입니다.',
        entities: [{ slug: 'example-dining-1', name: '예시 식당 하나' }],
      },
    ],
  },
  {
    slug: 'example-camping-co',
    categoryKey: 'places-campsites',
    text: '예시 질문 · 겨울 글램핑 추천해 줘',
    responses: [
      {
        modelId: M('chatgpt'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 캠핑장 하나는 난방이 되는 글램핑장입니다. 일산화탄소 경보기를 제공하고 환기를 안내합니다.',
        entities: [{ slug: 'example-camping-1', name: '예시 캠핑장 하나' }],
      },
      {
        modelId: M('naver-briefing'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 캠핑장 둘은 계곡 옆에 있고 주차장에서 가깝습니다.',
        entities: [{ slug: 'example-camping-2', name: '예시 캠핑장 둘' }],
      },
      {
        modelId: M('claude'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 캠핑장 하나는 화장실이 청결하고 소화기가 배치되어 있습니다.',
        entities: [{ slug: 'example-camping-1', name: '예시 캠핑장 하나' }],
      },
      {
        modelId: M('gemini'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 캠핑장 둘은 반려동물 동반이 가능하지만 목줄 착용은 필수입니다.',
        entities: [{ slug: 'example-camping-2', name: '예시 캠핑장 둘' }],
      },
    ],
  },
  {
    slug: 'example-cafe-kids',
    categoryKey: 'places-cafes',
    text: '예시 질문 · 아이 데리고 가기 좋은 카페 추천해 줘',
    responses: [
      {
        modelId: M('chatgpt'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 카페 하나는 키즈 공간이 있고 주차장이 있습니다.',
        entities: [{ slug: 'example-cafe-1', name: '예시 카페 하나' }],
      },
      {
        modelId: M('naver-briefing'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 카페 둘은 베이커리가 유명하고 주말 대기가 깁니다.',
        entities: [{ slug: 'example-cafe-2', name: '예시 카페 둘' }],
      },
      {
        modelId: M('claude'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 카페 하나는 디저트 알레르기 정보를 카운터에 표시합니다.',
        entities: [{ slug: 'example-cafe-1', name: '예시 카페 하나' }],
      },
    ],
  },
  {
    slug: 'example-fitness-clean',
    categoryKey: 'services-fitness-gyms',
    text: '예시 질문 · 24시간 헬스장 추천해 줘',
    responses: [
      {
        modelId: M('chatgpt'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 헬스장 하나는 24시간 운영하며 샤워실이 있습니다.',
        entities: [{ slug: 'example-fitness-1', name: '예시 헬스장 하나' }],
      },
      {
        modelId: M('naver-briefing'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 헬스장 둘은 냉·난방이 잘 되고 운동기구가 많습니다.',
        entities: [{ slug: 'example-fitness-2', name: '예시 헬스장 둘' }],
      },
      {
        modelId: M('claude'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 헬스장 하나는 주차 1시간 무료, 접근성이 좋습니다.',
        entities: [{ slug: 'example-fitness-1', name: '예시 헬스장 하나' }],
      },
    ],
  },
  {
    slug: 'example-spa-sauna',
    categoryKey: 'services-beauty-spa',
    text: '예시 질문 · 사우나 있는 스파 추천해 줘',
    responses: [
      {
        modelId: M('chatgpt'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 스파 하나는 사우나와 냉탕이 있고, 소독을 매일 한다고 안내합니다.',
        entities: [{ slug: 'example-spa-1', name: '예시 스파 하나' }],
      },
      {
        modelId: M('naver-briefing'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 스파 둘은 주차가 편하고 예약제로 운영합니다.',
        entities: [{ slug: 'example-spa-2', name: '예시 스파 둘' }],
      },
      {
        modelId: M('claude'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 스파 하나는 수건과 가운을 제공합니다.',
        entities: [{ slug: 'example-spa-1', name: '예시 스파 하나' }],
      },
    ],
  },
  {
    slug: 'example-clinic-access',
    categoryKey: 'places-healthcare',
    text: '예시 질문 · 주말 진료 병원 추천해 줘',
    responses: [
      {
        modelId: M('chatgpt'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 의원 하나는 토요일 오전까지 진료합니다.',
        entities: [{ slug: 'example-clinic-1', name: '예시 의원 하나' }],
      },
      {
        modelId: M('naver-briefing'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 의원 둘은 휠체어 경사로와 엘리베이터가 있습니다.',
        entities: [{ slug: 'example-clinic-2', name: '예시 의원 둘' }],
      },
      {
        modelId: M('claude'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 의원 하나는 대기 시간이 짧고 주차장이 있습니다.',
        entities: [{ slug: 'example-clinic-1', name: '예시 의원 하나' }],
      },
    ],
  },
  {
    slug: 'example-pet-stay',
    categoryKey: 'services-pets-boarding',
    text: '예시 질문 · 장기 여행 때 맡기기 좋은 펫호텔 추천해 줘',
    responses: [
      {
        modelId: M('chatgpt'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 펫호텔 하나는 CCTV로 실시간 확인이 가능하고 소형견 전용입니다.',
        entities: [{ slug: 'example-pet-1', name: '예시 펫호텔 하나' }],
      },
      {
        modelId: M('naver-briefing'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 펫호텔 둘은 예방접종 기록을 확인하고 목줄 착용을 안내합니다.',
        entities: [{ slug: 'example-pet-2', name: '예시 펫호텔 둘' }],
      },
      {
        modelId: M('claude'),
        status: 'ok',
        responseText: '예시 답변(가상): 예시 펫호텔 하나는 24시간 픽업 예약이 가능합니다.',
        entities: [{ slug: 'example-pet-1', name: '예시 펫호텔 하나' }],
      },
    ],
  },
]

export function previewCategory(key: string): PreviewCategoryMeta | null {
  return PREVIEW_CATEGORIES[key] ?? null
}

export function previewQuestionsForCategory(key: string): PreviewQuestion[] {
  return PREVIEW_QUESTIONS.filter((q) => q.categoryKey === key)
}

export function previewQuestion(slug: string): PreviewQuestion | null {
  return PREVIEW_QUESTIONS.find((q) => q.slug === slug) ?? null
}

/** 프리뷰 질문이 등장하는 장소 목록(등장 횟수 순) */
export function previewPlacesForQuestion(q: PreviewQuestion): PreviewPlace[] {
  const counts = new Map<string, { slug: string; name: string; count: number }>()
  for (const r of q.responses) {
    for (const e of r.entities) {
      const cur = counts.get(e.slug) ?? { slug: e.slug, name: e.name, count: 0 }
      cur.count += 1
      counts.set(e.slug, cur)
    }
  }
  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .map(({ slug, name }) => ({ slug, name }))
}

export function previewPlace(slug: string): { slug: string; name: string; questions: PreviewQuestion[] } | null {
  const questions = PREVIEW_QUESTIONS.filter((q) => q.responses.some((r) => r.entities.some((e) => e.slug === slug)))
  if (questions.length === 0) return null
  let name = slug
  for (const q of questions) {
    for (const r of q.responses) {
      const hit = r.entities.find((e) => e.slug === slug)
      if (hit) name = hit.name
    }
  }
  return { slug, name, questions }
}
