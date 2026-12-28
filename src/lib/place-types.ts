/**
 * place-types.ts — 장소 유형(숙소·식당·시설)과 각 유형이 볼 안전 항목, 그리고
 * GenRank.com 공개 카테고리(예약 전 확인이 필요한 곳)의 연결표.
 *
 * categoryKey 는 GenRank.com 공개 사이트의 카테고리 주소(https://www.genrank.com/ko-kr/c/{key})
 * 에서 확인한 실제 slug 다. 2026-12-28 실측 /categories?language=ko 로 8개 키 모두와
 * 이름·질문 수(활성 전국 질문)·장소 수를 다시 확인했다.
 * (참고: 실측 지수에는 places-bathhouses(사우나 및 목욕 시설, 질문 4·장소 68)와
 *  places-study-cafes(스터디카페 및 독서실, 질문 5·장소 153)도 있지만 이 앱의
 *  8개 장소 유형에는 넣지 않았다. 바꾸려면 categoryKey·match·topicIds 를 함께 고칠 것.)
 */

import { topicsByIds, type SafetyTopic } from './safety-gap.ts'

export type PlaceTypeId =
  | 'stay'
  | 'camping'
  | 'dining'
  | 'cafe'
  | 'fitness'
  | 'spa'
  | 'clinic'
  | 'pet'
  | 'generic'

export type PlaceType = {
  id: PlaceTypeId
  label: string
  /** 홈 선택 카드에 쓰는 짧은 설명 */
  blurb: string
  /** 아이콘 이름(components/Icons.tsx) */
  icon: string
  /** 대표 GenRank.com 카테고리 key */
  categoryKey: string
  /** 이 유형으로 묶는 카테고리 key 접두어/정규식 */
  match: RegExp
  topicIds: string[]
}

export const PLACE_TYPES: PlaceType[] = [
  {
    id: 'stay',
    label: '숙소',
    blurb: '호텔·리조트·펜션·한옥 숙소',
    icon: 'bed',
    categoryKey: 'places-accommodations',
    match: /^places-accommodations/,
    topicIds: [
      'fire-exit', 'fire-equipment', 'evac-ladder', 'earthquake', 'hygiene',
      'allergy', 'accessibility', 'parking', 'cctv', 'aed', 'child',
    ],
  },
  {
    id: 'camping',
    label: '캠핑·글램핑',
    blurb: '캠핑장·야영장·글램핑',
    icon: 'tent',
    categoryKey: 'places-campsites',
    match: /^places-campsites/,
    topicIds: [
      'fire-exit', 'fire-equipment', 'earthquake', 'hygiene', 'gas-electric',
      'water', 'parking', 'cctv', 'child', 'pet',
    ],
  },
  {
    id: 'dining',
    label: '식당',
    blurb: '한식·중식·일식·양식·일반 음식점',
    icon: 'bowl',
    categoryKey: 'places-dining',
    match: /^places-dining/,
    topicIds: ['hygiene', 'food-safety', 'allergy', 'accessibility', 'parking', 'fire-exit', 'cctv'],
  },
  {
    id: 'cafe',
    label: '카페·베이커리',
    blurb: '카페·제과점·디저트',
    icon: 'cup',
    categoryKey: 'places-cafes',
    match: /^places-cafes/,
    topicIds: ['hygiene', 'food-safety', 'allergy', 'accessibility', 'parking', 'fire-exit'],
  },
  {
    id: 'fitness',
    label: '헬스·운동 시설',
    blurb: '헬스장·PT·요가·클라이밍',
    icon: 'dumbbell',
    categoryKey: 'services-fitness-gyms',
    match: /^services-fitness/,
    topicIds: ['fire-exit', 'fire-equipment', 'hygiene', 'accessibility', 'parking', 'cctv', 'aed'],
  },
  {
    id: 'spa',
    label: '스파·마사지',
    blurb: '스파·마사지·테라피',
    icon: 'steam',
    categoryKey: 'services-beauty-spa',
    match: /^services-beauty-spa/,
    topicIds: ['fire-exit', 'fire-equipment', 'hygiene', 'water', 'accessibility', 'parking', 'cctv'],
  },
  {
    id: 'clinic',
    label: '병원·클리닉',
    blurb: '병원·의원·한의원·검진센터',
    icon: 'cross',
    categoryKey: 'places-healthcare',
    match: /^(places-healthcare|services-health)/,
    topicIds: ['fire-exit', 'fire-equipment', 'accessibility', 'parking', 'aed', 'hygiene', 'cctv'],
  },
  {
    id: 'pet',
    label: '반려동물 시설',
    blurb: '애견호텔·펫시팅·유치원',
    icon: 'paw',
    categoryKey: 'services-pets-boarding',
    match: /^services-pets-boarding/,
    topicIds: ['fire-exit', 'hygiene', 'cctv', 'pet', 'aed', 'parking'],
  },
]

export const GENERIC_TOPICS =
  'fire-exit,fire-equipment,earthquake,hygiene,allergy,accessibility,parking,cctv,aed'

export function placeTypeById(id: PlaceTypeId | string): PlaceType | undefined {
  return PLACE_TYPES.find((p) => p.id === id)
}

/** 질문의 categories(또는 카테고리 key)에서 장소 유형을 정한다. */
export function placeTypeForCategoryKeys(keys: string[]): PlaceType {
  for (const key of keys) {
    const hit = PLACE_TYPES.find((p) => p.match.test(key))
    if (hit) return hit
  }
  return {
    id: 'generic',
    label: '일반 시설',
    blurb: '그 밖의 장소',
    icon: 'pin',
    categoryKey: '',
    match: /^$/,
    topicIds: GENERIC_TOPICS.split(','),
  }
}

export function topicsForPlaceType(id: PlaceTypeId | string): SafetyTopic[] {
  const pt = placeTypeById(id)
  const ids = pt ? pt.topicIds : GENERIC_TOPICS.split(',')
  return topicsByIds(ids)
}

/** 카테고리 key → 장소 유형(숙소 등) */
export function placeTypeForCategoryKey(key: string): PlaceType {
  return placeTypeForCategoryKeys([key])
}
