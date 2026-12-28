/**
 * verify-links.ts — 장소 유형별 "공개 정보로 직접 확인하기" 링크.
 *
 * AI 답변이 말하지 않은 항목을 예약 전에 공공 웹사이트에서 직접 대조할 수 있게
 * 공식 기관의 조회 화면으로 연결한다. URL 은 모두 2026-12-28 에 직접 요청해
 * 응답(HTTP 200, 리다이렉트 포함)을 확인한 주소만 넣었다.
 *   - safekorea.go.kr           → 200 (https, /safekorea-kor/main/main.do 로 이동)
 *   - safetyreport.go.kr        → 200
 *   - foodsafetykorea.go.kr     → 200 (위생등급·식품안심업소 목록 딥링크도 200)
 *   - gocamping.or.kr           → 200 (/bsite/camp/info/list.do 딥링크 200)
 *   - hira.or.kr 병원평가        → 200 (/ra/eval/getDiagEvlList.do?pgmid=HIRAA030004000100)
 *   - e-gen.or.kr               → 200 (공식 응급의료포털. 검증 환경에서는 https 핸드셰이크가
 *                                  막혀 http 로만 200 확인 — 주소는 정책브리핑·공식 안내 기준)
 *   - animal.go.kr              → 200
 * 사이트 구조가 바뀌면 딥링크가 404가 될 수 있으므로, 각 기관의 홈 주소를 함께 둔다.
 */

import type { PlaceTypeId } from './place-types.ts'

export type VerifyLink = {
  id: string
  /** 링크에 보이는 이름 */
  label: string
  /** 운영 기관 */
  authority: string
  /** 이 사이트에서 무엇을 확인하는지 */
  what: string
  url: string
}

const SAFE_KOREA: VerifyLink = {
  id: 'safekorea',
  label: '국민재난안전포털',
  authority: '행정안전부',
  what: '가까운 지진 옥외대피장소·대피소와 지진·캠핑·물놀이 국민행동요령 확인',
  url: 'https://www.safekorea.go.kr/',
}

const SAFETY_REPORT: VerifyLink = {
  id: 'safetyreport',
  label: '안전신문고',
  authority: '행정안전부',
  what: '비상구 폐쇄·소화기 미비 등 시설 위험 요소 신고',
  url: 'https://www.safetyreport.go.kr/',
}

const FOOD_SAFETY_GRADE: VerifyLink = {
  id: 'foodsafety-grade',
  label: '식품안전나라 — 식품안심업소(위생등급) 지정현황',
  authority: '식품의약품안전처',
  what: '업체명으로 음식점 위생등급(식품안심업소) 지정 여부 검색',
  url: 'https://www.foodsafetykorea.go.kr/portal/fooddanger/foodSafetyInfo/hgledgList.do?menu_grp=MENU_NEW02&menu_no=3405',
}

const FOOD_SAFETY_HOME: VerifyLink = {
  id: 'foodsafety',
  label: '식품안전나라 — 업체 검색',
  authority: '식품의약품안전처',
  what: '업체 기본 정보와 행정처분 이력, 식중독 예방 정보 확인',
  url: 'https://www.foodsafetykorea.go.kr/',
}

const GOCAMPING: VerifyLink = {
  id: 'gocamping',
  label: '고캠핑 — 등록 야영장 찾기',
  authority: '한국관광공사',
  what: '등록 야영장(캠핑·글램핑·카라반)의 위치, 시설, 안전 정보 조회',
  url: 'https://www.gocamping.or.kr/bsite/camp/info/list.do',
}

const HIRA_EVAL: VerifyLink = {
  id: 'hira',
  label: '건강보험심사평가원 — 병원평가 검색',
  authority: '건강보험심사평가원',
  what: '병원별 적정성 평가 등급과 우리 지역 좋은 병원 검색',
  url: 'https://www.hira.or.kr/ra/eval/getDiagEvlList.do?pgmid=HIRAA030004000100',
}

const E_GEN: VerifyLink = {
  id: 'e-gen',
  label: '응급의료포털 E-Gen',
  authority: '보건복지부·국립중앙의료원',
  what: '가까운 응급실·병원·약국과 자동심장충격기(AED) 위치 확인',
  url: 'https://www.e-gen.or.kr/',
}

const ANIMAL_SYSTEM: VerifyLink = {
  id: 'animal',
  label: '동물보호관리시스템',
  authority: '농림축산식품부',
  what: '동물 관련 업체(위탁관리·펫시팅 등) 등록 현황과 동물 학대 신고 안내 확인',
  url: 'https://www.animal.go.kr/',
}

const GENERIC: VerifyLink[] = [SAFE_KOREA, SAFETY_REPORT]

const BY_PLACE_TYPE: Record<string, VerifyLink[]> = {
  stay: [SAFE_KOREA, SAFETY_REPORT],
  camping: [GOCAMPING, SAFE_KOREA, SAFETY_REPORT],
  dining: [FOOD_SAFETY_GRADE, FOOD_SAFETY_HOME, SAFETY_REPORT],
  cafe: [FOOD_SAFETY_GRADE, FOOD_SAFETY_HOME, SAFETY_REPORT],
  fitness: [E_GEN, SAFE_KOREA, SAFETY_REPORT],
  spa: [SAFE_KOREA, SAFETY_REPORT],
  clinic: [HIRA_EVAL, E_GEN, SAFETY_REPORT],
  pet: [ANIMAL_SYSTEM, SAFETY_REPORT],
  generic: GENERIC,
}

/** 이 장소 유형에서 예약 전에 직접 대조해 볼 공공 사이트 */
export function verifyLinksForPlaceType(id: PlaceTypeId | string): VerifyLink[] {
  return BY_PLACE_TYPE[id] ?? GENERIC
}

/** 체크일(화면 각주용) */
export const VERIFY_LINKS_CHECKED_ON = '2026-12-28'
