/**
 * empty-state.ts — 빈 결과(Empty State) 판정과 안내 문구를 만드는 순수 함수.
 *
 * API가 200으로 답했지만 배열이 비었거나 0건인 경우만 다룬다.
 * 키 오류·한도 초과·시간 초과 같은 실패는 ErrorPanel / StatusNotice 가 맡는다.
 * 화면은 components/EmptyState.tsx 가 그린다. 검사: tests/v74.test.ts
 */

export type EmptyAction = { href: string; label: string }

export type EmptyCopy = {
  /** 제목 앞 라벨 뱃지 */
  badge: string
  title: string
  body: string
  /** 막다른 화면이 되지 않도록 늘 하나 이상 둔다 */
  actions: EmptyAction[]
}

const HOME: EmptyAction = { href: '/', label: '첫 화면에서 장소 고르기' }
const SEARCH: EmptyAction = { href: '/search', label: '다른 이름으로 찾기' }
const CARD: EmptyAction = { href: '/card?t=stay&w=kid', label: '질문 카드 만들기' }

/** 한글 받침에 맞는 조사. 한글이 아니면 '이(가)' 꼴로 둔다. */
export function subjectParticle(word: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00
  if (Number.isNaN(code) || code < 0 || code > 11171) return '이(가)'
  return code % 28 === 0 ? '가' : '이'
}

export type SearchEmpty = 'too-short' | 'all' | 'categories' | 'entities' | null

/** 검색 결과가 어디까지 비었나. 불러오기에 실패했으면 0건으로 보지 않는다. */
export function searchEmpty(v: { query: string; categories: number; entities: number; failed: boolean }): SearchEmpty {
  const q = v.query.trim()
  if (q.length === 0) return null
  if (q.length < 2) return 'too-short'
  if (v.failed) return null
  if (v.categories === 0 && v.entities === 0) return 'all'
  if (v.categories === 0) return 'categories'
  if (v.entities === 0) return 'entities'
  return null
}

export function searchEmptyCopy(kind: Exclude<SearchEmpty, null>, query: string): EmptyCopy {
  if (kind === 'too-short') {
    return {
      badge: '검색어 확인',
      title: '두 글자 이상 넣어 주세요',
      body: '한 글자로는 장소 유형과 장소를 가려내기 어렵습니다. 예: 호텔, 식당, 캠핑장',
      actions: [HOME],
    }
  }
  if (kind === 'all') {
    return {
      badge: '결과 0건',
      title: `“${query}”에 맞는 장소 유형과 장소가 없습니다`,
      body: 'GenRank.com이 측정한 이름만 찾을 수 있습니다. 상호 대신 호텔, 식당, 캠핑장처럼 업종으로 찾거나 첫 화면에서 장소를 골라 주세요.',
      actions: [SEARCH, HOME],
    }
  }
  return kind === 'categories'
    ? { badge: '유형 0건', title: '맞는 장소 유형이 없습니다', body: '아래 장소 결과에서 골라 주세요.', actions: [HOME] }
    : { badge: '장소 0건', title: '맞는 장소가 없습니다', body: '위 장소 유형을 누르면 그 유형의 점검표로 갑니다.', actions: [SEARCH] }
}

export function categoryQuestionsEmptyCopy(name: string, placeTypeId?: string | null): EmptyCopy {
  return {
    badge: '질문 0건',
    title: `${name}에는 이번 주에 측정된 질문이 없습니다`,
    body: '질문이 다시 측정되면 이 자리에 나옵니다. 그동안은 저장된 집계로 만든 점검표를 쓸 수 있습니다.',
    actions: placeTypeId && placeTypeId !== 'generic' ? [{ href: `/quick/${placeTypeId}`, label: '빠른 점검표 열기' }, HOME] : [HOME],
  }
}

export function rankingsEmptyCopy(name: string): EmptyCopy {
  return {
    badge: '순위 0건',
    title: '이번 주 순위에 오른 장소가 없습니다',
    body: `${name}의 질문 목록과 점검표는 그대로 쓸 수 있습니다.`,
    actions: [SEARCH],
  }
}

/** 지역: 측정된 업종이 아예 없을 때와, 있지만 이 도구의 장소 유형이 아닐 때를 나눈다. */
export function regionEmptyCopy(name: string, totalLeafCount: number): EmptyCopy {
  return totalLeafCount > 0
    ? {
        badge: '연결 0건',
        title: `${name}에는 이 도구가 다루는 장소 유형의 지역 질문이 없습니다`,
        body: `GenRank.com이 이 지역에서 측정한 업종 ${totalLeafCount}개는 숙소·식당·카페·캠핑·헬스·스파·병원·반려동물에 들지 않습니다. 전국 질문으로 만든 점검표를 써 주세요.`,
        actions: [HOME, CARD],
      }
    : {
        badge: '질문 0건',
        title: `${name}에는 아직 측정된 질문이 없습니다`,
        body: '전국 질문으로 만든 점검표와 질문 카드는 지역과 상관없이 쓸 수 있습니다.',
        actions: [HOME, CARD],
      }
}

/** 점검표: 답변이 0건이면 '0개 미언급'처럼 숫자로 읽히지 않게 이 안내로 바꾼다. */
export function answersEmptyCopy(placeTypeId?: string | null): EmptyCopy {
  return {
    badge: 'AI 답변 0건',
    title: '이번 주에 수집된 AI 답변이 없습니다',
    body: '대조할 답변이 없어 언급 여부를 세지 않았습니다. 아래 항목은 공공 기준에서 가져온 것이라 현장 점검표로 그대로 쓸 수 있습니다.',
    actions: placeTypeId && placeTypeId !== 'generic' ? [{ href: `/quick/${placeTypeId}`, label: '빠른 점검표 열기' }, HOME] : [HOME, CARD],
  }
}

/** 장소: 이름을 올린 답변이 0건 */
export function placeEmptyCopy(name: string, placeTypeId?: string | null): EmptyCopy {
  return {
    badge: '언급 0건',
    title: `${name}${subjectParticle(name)} 나온 AI 답변이 이번 주에는 없습니다`,
    body: '언급이 없다는 뜻이며, 이 장소가 안전하거나 위험하다는 뜻은 아닙니다. 같은 유형의 점검표로 직접 확인해 주세요.',
    actions: placeTypeId && placeTypeId !== 'generic' ? [{ href: `/quick/${placeTypeId}`, label: '빠른 점검표 열기' }, SEARCH] : [SEARCH, HOME],
  }
}

/** 하룻밤 자 보기: 주소에 적힌 이름이 등록 현황에 없거나, 글램핑·카라반이 없는 곳 */
export function nightEmptyCopy(name: string): EmptyCopy {
  return {
    badge: '캠핑장 0곳',
    title: `“${name}”에서는 자 볼 수 있는 동을 찾지 못했습니다`,
    body: '등록된 이름과 다르거나, 글램핑·카라반이 등록되지 않은 곳입니다. 이름으로 다시 찾거나 AI가 추천한 곳에서 골라 주세요.',
    actions: [{ href: '/camp', label: '캠핑장 이름으로 찾기' }, { href: '/night', label: 'AI가 추천한 곳 보기' }],
  }
}

/** 경보 시험: 이번 주 순위에 글램핑·카라반이 있는 등록 야영장이 하나도 없을 때 */
export function alarmEmptyCopy(): EmptyCopy {
  return {
    badge: '결과 0건',
    title: '이번 주 추천 순위에 글램핑·카라반이 있는 등록 야영장이 없습니다',
    body: '이름으로 찾으면 순위 밖의 캠핑장도 확인할 수 있습니다.',
    actions: [{ href: '/camp', label: '캠핑장 찾기' }],
  }
}
