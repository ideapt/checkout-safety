/**
 * safety-standards.ts — 공공 안전·위생·대피 기준의 인용 원본.
 *
 * 각 항목은 "무엇을 확인해야 하는가"의 근거가 되는 법령·행동요령·기준이다.
 * 기준은 바뀔 수 있으므로 링크한 원문에서 시행일·대상 범위를 확인해야 한다.
 * 이 파일의 문장은 요약이며 법적 판단을 대신하지 않는다.
 */

export type SafetyStandard = {
  id: string
  topicId: string
  title: string
  authority: string
  requirement: string
  sourceName: string
  url: string
}

export const SAFETY_STANDARDS: Record<string, SafetyStandard> = {
  'fire-exit-law': {
    id: 'fire-exit-law',
    topicId: 'fire-exit',
    title: '다중이용업소 피난시설 확보·유지',
    authority: '소방청 · 다중이용업소의 안전관리에 관한 특별법',
    requirement:
      '다중이용업소 영업자는 피난시설을 설치·유지하고, 비상구 주변에 장애물을 두거나 출입문을 잠가 막아서는 안 된다. 피난유도선·피난유도등으로 피난 방향을 안내한다.',
    sourceName: '국가법령정보센터',
    url: 'https://www.law.go.kr/법령/다중이용업소의안전관리에관한특별법',
  },
  'fire-exit-emergency-light': {
    id: 'fire-exit-emergency-light',
    topicId: 'fire-exit',
    title: '숙박시설 휴대용 비상조명등 설치',
    authority: '소방청 · 소방시설 설치 및 관리에 관한 법률 시행령 별표 4',
    requirement:
      '숙박시설은 정전·화재 시 피난을 돕는 휴대용 비상조명등을 설치해야 한다(시행령 별표 4 제3호 라목 5).',
    sourceName: '국가법령정보센터',
    url: 'https://www.law.go.kr/법령/소방시설설치및관리에관한법률시행령',
  },
  'fire-equipment-law': {
    id: 'fire-equipment-law',
    topicId: 'fire-equipment',
    title: '소화기구·자동화재탐지설비 설치 기준',
    authority: '소방청 · 소방시설 설치 및 관리에 관한 법률 시행령 별표 4',
    requirement:
      '특정소방대상물(숙박시설·다중이용업소 포함)은 연면적·층수 등에 따라 소화기구, 자동화재탐지설비, 단독경보형감지기 등을 설치·관리해야 한다.',
    sourceName: '국가법령정보센터',
    url: 'https://www.law.go.kr/법령/소방시설설치및관리에관한법률시행령',
  },
  'evac-ladder-nftc301': {
    id: 'evac-ladder-nftc301',
    topicId: 'evac-ladder',
    title: '숙박시설 객실마다 완강기·간이완강기',
    authority: '국립소방연구원 · 피난기구의 화재안전기술기준(NFTC 301) 2.1.2.2',
    requirement:
      '숙박시설(휴양콘도미니엄 제외)은 층별 피난기구 외에 객실마다 완강기 1개 또는 객실별 수용인원 수 이상의 간이완강기를 추가로 설치해야 한다(2026. 3. 1. 시행). 표 2.1.1의 적응성 기준상 4층 이상 10층 이하 층의 피난기구로는 완강기·구조대·피난사다리 등을 정하고 있다.',
    sourceName: '국가법령정보센터·국립소방연구원',
    url: 'https://www.law.go.kr/LSW/flDownload.do?flSeq=162230245',
  },
  'earthquake-mois': {
    id: 'earthquake-mois',
    topicId: 'earthquake',
    title: '지진 국민행동요령(상황별)',
    authority: '행정안전부 · 국민안전24',
    requirement:
      '흔들릴 때는 탁자 아래로 들어가 몸을 보호하고, 흔들림이 멈추면 전기·가스를 차단하고 문을 열어 출구를 확보한다. 건물 밖으로 나갈 때는 계단을 이용하며 엘리베이터는 타지 않는다. 운동장·공원 등 넓은 곳(옥외대피장소)으로 대피한다.',
    sourceName: '국민안전24(safekorea.go.kr)',
    url: 'https://safekorea.go.kr/safekorea-kor/em/emergency/emergency_eq2.html',
  },
  'hygiene-mfds': {
    id: 'hygiene-mfds',
    topicId: 'hygiene',
    title: '식중독 예방 수칙(손·보·구·가·세)',
    authority: '식품의약품안전처',
    requirement:
      '손씻기(흐르는 물에 비누로 30초 이상), 보관온도(냉장 5℃ 이하·냉동 -18℃ 이하), 구분사용(칼·도마 분리), 가열조리(육류 중심 75℃·어패류 85℃에서 1분 이상), 세척·소독을 지킨다. 위생등급 지정 업소는 식품안전나라에서 확인할 수 있다.',
    sourceName: '식품의약품안전처(mfds.go.kr)',
    url: 'https://www.mfds.go.kr',
  },
  'food-safety-mfds': {
    id: 'food-safety-mfds',
    topicId: 'food-safety',
    title: '음식점 위생등급제',
    authority: '식품의약품안전처',
    requirement:
      '식약처가 음식점의 위생 수준을 평가해 매우 우수·우수·좋음 등급을 지정한다. 등급은 식품안전나라에서 업소명으로 조회할 수 있다.',
    sourceName: '식품안전나라(foodsafetykorea.go.kr)',
    url: 'https://www.foodsafetykorea.go.kr',
  },
  'origin-label': {
    id: 'origin-label',
    topicId: 'food-safety',
    title: '음식점 원산지 표시',
    authority: '농림축산식품부 · 농수산물의 원산지 표시에 관한 법률',
    requirement:
      '음식점은 배추김치, 쌀, 콩 등 주요 품목의 원산지를 메뉴판·게시판에 표시해야 한다.',
    sourceName: '국가법령정보센터',
    url: 'https://www.law.go.kr/법령/농수산물의원산지표시에관한법률',
  },
  'allergen-label': {
    id: 'allergen-label',
    topicId: 'allergy',
    title: '알레르기 유발물질 표시',
    authority: '식품의약품안전처 · 식품등의 표시·광고에 관한 법률 시행규칙',
    requirement:
      '포장식품은 난류·우유·메밀·땅콩·대두·밀·고등어·게·새우·돼지고기·복숭아·토마토·아황산류·호두·닭고기·쇠고기·오징어·조개류·잣 등 알레르기 유발물질을 표시해야 한다. 조리 음식(식당 메뉴)은 직원에게 직접 물어야 한다.',
    sourceName: '국가법령정보센터',
    url: 'https://www.law.go.kr/법령/식품등의표시광고에관한법률시행규칙',
  },
  'accessibility-law': {
    id: 'accessibility-law',
    topicId: 'accessibility',
    title: '편의시설 설치 기준(숙박업·음식점 등)',
    authority: '보건복지부 · 장애인ㆍ노인ㆍ임산부 등의 편의증진 보장에 관한 법률',
    requirement:
      '숙박업·음식점 등 일정 규모 이상의 시설은 출입구 경사로, 장애인 화장실, 승강기 등 편의시설을 설치해야 한다. 규모·용도별 기준은 같은 법 시행령 별표에서 정한다.',
    sourceName: '국가법령정보센터',
    url: 'https://www.law.go.kr/법령/장애인ㆍ노인ㆍ임산부등의편의증진보장에관한법률',
  },
  'parking-law': {
    id: 'parking-law',
    topicId: 'parking',
    title: '부설주차장 설치·진입로',
    authority: '국토교통부 · 주차장법',
    requirement: '시설 용도·규모에 따라 부설주차장을 설치해야 하며, 진입로·주차 대수는 시설별로 다르다.',
    sourceName: '국가법령정보센터',
    url: 'https://www.law.go.kr/법령/주차장법',
  },
  'cctv-pipa': {
    id: 'cctv-pipa',
    topicId: 'cctv',
    title: '공개된 장소 CCTV 설치 안내판',
    authority: '개인정보보호위원회 · 개인정보 보호법',
    requirement:
      '공개된 장소에 CCTV를 설치할 때는 설치 목적·촬영 범위·시간·관리자 등을 안내판에 적어야 한다.',
    sourceName: '국가법령정보센터',
    url: 'https://www.law.go.kr/법령/개인정보보호법',
  },
  'aed-emergency-law': {
    id: 'aed-emergency-law',
    topicId: 'aed',
    title: '자동심장충격기(AED) 설치·관리',
    authority: '보건복지부·소방청 · 응급의료에 관한 법률',
    requirement:
      '다중이용시설 등 일정 시설은 자동심장충격기를 설치하고, 심정지 환자 발생 시 119 신고 후 가까운 AED 위치와 사용법을 확인해야 한다.',
    sourceName: '국가법령정보센터',
    url: 'https://www.law.go.kr/법령/응급의료에관한법률',
  },
  'camping-co-mois': {
    id: 'camping-co-mois',
    topicId: 'gas-electric',
    title: '캠핑·야영 안전수칙(일산화탄소)',
    authority: '행정안전부 · 국민안전24',
    requirement:
      '텐트·차량 안에서는 숯이나 화로를 사용하지 말고, 일산화탄소 경보기를 준비하며 환기를 유지한다. 취침 전 가스·전기 차단기 위치를 확인한다.',
    sourceName: '국민안전24(safekorea.go.kr)',
    url: 'https://www.safekorea.go.kr',
  },
  'water-safety-mois': {
    id: 'water-safety-mois',
    topicId: 'water',
    title: '물놀이 안전수칙',
    authority: '행정안전부 · 국민안전24',
    requirement:
      '구명조끼를 착용하고 안전요원의 지시를 따르며, 음주 후 입수하거나 안전요원 없는 곳에서 물놀이하지 않는다.',
    sourceName: '국민안전24(safekorea.go.kr)',
    url: 'https://www.safekorea.go.kr',
  },
  'child-safety-kca': {
    id: 'child-safety-kca',
    topicId: 'child',
    title: '어린이 이용시설 안전 점검',
    authority: '한국소비자원 · 어린이 제품·시설 안전 정보',
    requirement:
      '추락·끼임·미끄럼 사고를 막기 위해 창문·복층 난간, 안전문, 침대 고정 상태를 확인한다.',
    sourceName: '한국소비자원(kca.go.kr)',
    url: 'https://www.kca.go.kr',
  },
  'pet-law': {
    id: 'pet-law',
    topicId: 'pet',
    title: '반려동물 동반·안전 관리',
    authority: '농림축산식품부 · 동물보호법',
    requirement:
      '반려동물과 외출할 때는 목줄·입마개(맹견) 등 안전 조치를 하고, 시설별 동반 규정과 예방접종 여부는 미리 확인한다.',
    sourceName: '국가법령정보센터',
    url: 'https://www.law.go.kr/법령/동물보호법',
  },
}

export function standardsForTopic(topicId: string): SafetyStandard[] {
  return Object.values(SAFETY_STANDARDS).filter((s) => s.topicId === topicId)
}
