/**
 * genrank-links.ts — 이 앱의 모든 데이터(장소 유형·질문·장소·지역)를
 * GenRank.com 공개 사이트의 '원문' 페이지 딥링크로 바꾸는 단일 표.
 *
 * 공개 사이트에서 실제로 열리는 주소 패턴(2026-12-28 브라우저로 확인:
 * 카테고리 페이지의 질문 링크 href 가 /ko-kr/q/accommodations-best-pet-friendly,
 * 장소 링크가 /ko-kr/e/signiel-seoul, 카테고리가 /ko-kr/c/places-accommodations):
 *
 *   카테고리(장소 유형)   https://www.genrank.com/{edition}/c/{categoryKey}
 *   지역 카테고리         https://www.genrank.com/{edition}/c/{categoryKey}/r/{regionSlug}
 *   질문                  https://www.genrank.com/{edition}/q/{questionSlug}
 *   장소(브랜드)          https://www.genrank.com/{edition}/e/{entitySlug}
 *
 * edition 은 ko → ko-kr, en → en-us, ja → ja-jp (format.ts 의 editionPrefix).
 * 이 파일은 순수 함수만 두어 서버 컴포넌트와 단위 테스트(tests/v6.test.ts)가 함께 쓴다.
 */

import {
  editionPrefix,
  genrankCategoryRegionUrl,
  genrankCategoryUrl,
  genrankEntityUrl,
  genrankQuestionUrl,
} from './format.ts'

export const GENRANK_ORIGIN = 'https://www.genrank.com'

/** 자료 종류별 원문 링크 매핑표 — README「자료별 GenRank.com 원문 링크 매핑」과 테스트가 함께 읽는다. */
export const GENRANK_LINK_MAP = [
  {
    kind: 'category',
    label: '장소 유형 (카테고리)',
    pattern: 'https://www.genrank.com/{edition}/c/{categoryKey}',
    example: 'https://www.genrank.com/ko-kr/c/places-accommodations',
    usedOn: ['홈 장소 카드 아래 원문 줄', '/quick/{type}', '/c/{key}', '/c/{key}/r/{region}', '/report 유형 카드·히트맵', '/p/{slug} 분류', '/search 결과'],
  },
  {
    kind: 'categoryRegion',
    label: '지역 장소 유형',
    pattern: 'https://www.genrank.com/{edition}/c/{categoryKey}/r/{regionSlug}',
    example: 'https://www.genrank.com/ko-kr/c/places-dining/r/busan',
    usedOn: ['/r/{region} 유형 목록', '/c/{key}/r/{region} 머리말·원문 줄'],
  },
  {
    kind: 'question',
    label: '질문 (AI 답변 원문)',
    pattern: 'https://www.genrank.com/{edition}/q/{questionSlug}',
    example: 'https://www.genrank.com/ko-kr/q/accommodations-best-pet-friendly',
    usedOn: ['홈 사각지대 미니 바', '/quick/{type} 질문 목록', '/check/{slug} 항목별 행·답변 원문', '/c/{key} 질문 행', '/p/{slug} 다른 질문', '/report 사각지대 카드·질문별 표', '/search 결과'],
  },
  {
    kind: 'entity',
    label: '장소 (브랜드)',
    pattern: 'https://www.genrank.com/{edition}/e/{entitySlug}',
    example: 'https://www.genrank.com/ko-kr/e/signiel-seoul',
    usedOn: ['/check/{slug} 장소 칩', '/c/{key} 상위 장소', '/p/{slug} 머리말', '/search 결과'],
  },
] as const

export function genrankHomeLink(lang = 'ko'): string {
  return `${GENRANK_ORIGIN}/${editionPrefix(lang)}`
}

export function genrankRegionIndexLink(lang = 'ko'): string {
  return `${GENRANK_ORIGIN}/${editionPrefix(lang)}/r`
}

/** 카테고리(장소 유형) 원문 */
export function genrankCategoryLink(key: string, lang = 'ko'): string {
  return genrankCategoryUrl(key, lang)
}

/** 지역 카테고리 원문 */
export function genrankCategoryRegionLink(key: string, regionSlug: string, lang = 'ko'): string {
  return genrankCategoryRegionUrl(key, regionSlug, lang)
}

/** 질문 원문(AI 답변 원문이 있는 페이지) */
export function genrankQuestionLink(slug: string, lang = 'ko'): string {
  return genrankQuestionUrl(slug, lang)
}

/** 장소(브랜드) 원문 */
export function genrankEntityLink(slug: string, lang = 'ko'): string {
  return genrankEntityUrl(slug, lang)
}

type SnapshotLike = {
  byPlaceType: Array<{
    id: string
    blindSpots: Array<{ topicId: string; exampleSlug: string | null; exampleText: string | null }>
  }>
}

/**
 * 항목별 대표 질문 — 리포트 스냅샷의 사각지대 카드(유형별 최약 항목 3개)에서
 * 그 항목의 예시 질문을 찾는다. 홈의 핵심 통계(비상구 0.0% · 위생 9.6% · 주차 9.6%)에
 * 실제 질문 원문 링크를 달기 위한 것. 없으면 null.
 */
export function representativeQuestionForTopic(
  snapshot: SnapshotLike,
  topicId: string,
): { slug: string; text: string; placeTypeId: string } | null {
  for (const pt of snapshot.byPlaceType) {
    const spot = pt.blindSpots.find((b) => b.topicId === topicId && b.exampleSlug)
    if (spot && spot.exampleSlug) {
      return { slug: spot.exampleSlug, text: spot.exampleText ?? '', placeTypeId: pt.id }
    }
  }
  return null
}

/** 장소 유형의 공개 카테고리 이름으로 GenRank.com 원문 링크 한 줄을 만들 때 쓰는 라벨 */
export function genrankSourceLabel(what: string): string {
  return `GenRank.com ${what} 원문`
}
