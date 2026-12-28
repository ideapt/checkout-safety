# 퇴실 전 체크 — GenRank.com API v2 스펙 정리 · 안전 빈칸 탐지 · 아키텍처 설계서

- 작성: 2026-12-27 (KST)
- 대상 대회: GenRank.com 개발·영상 공모전 2027 — **개발 트랙**
- 마감: 2027-01-11(월) 23:59 KST · 인기상 집계 2027-01-15 18:00 · 발표 2027-01-19
- API 문서 원문: <https://www.genrank.com/api/v2/docs.md> (사본: [`docs/genrank-api-v2-docs.md`](./genrank-api-v2-docs.md), API version **2.13.1**, 2026-12-22 기준)
- 대회 페이지: <https://www.genrank.com/ko-kr/contest>
- 현재 상태 (2026-12-28): **`GENRANK_API_KEY` 연결·실데이터 검증 완료.** 12개 라우트 HTTP 검증·실데이터 스크린샷(`checks/live_*.png`)·유닛 테스트 29건·프로덕션 빌드 통과. 실측 측정 주 **2026-12-27(2026-53주)**, 방법론 **7.3**, 한국어 AI 패널 **6곳**(`/models`). 키가 없을 때만 "예시 구조 프리뷰"를 보여 준다. GitHub 공개 저장소 `ideapt/checkout-safety` 푸시 준비 완료(로컬 `main` 커밋, 저장소 생성 권한 대기). 외부 배포는 아직(배포 플랫폼 환경변수 설정 필요).

---

## 1. 한 줄 포지셔닝

> **예약 버튼을 누르기 직전, AI가 추천한 숙소·식당·시설의 답변에서 빠진 안전·위생·대피 항목을 공공 안전 기준과 대조해 현장 점검표로 저장·공유하는 도구.**

- 대시보드·표·차트·AI 합의 비교·챗봇을 만들지 않는다. 산출물은 **점검표(체크리스트)** 하나다.
- "AI 추천" 자체를 다시 평가하지 않는다. GenRank.com이 모은 **AI 패널(한국어 지수 현재 6곳 — `/models` 실측, 2027-01-10 방법론 8.0부터 8곳 예정)의 실제 답변 원문**을 입력으로, 그 답변이 **말하지 않은 안전 항목**(미언급/부정 언급)을 찾는다.
- "미언급"은 "안전하다/위험하다"가 아니라 **"아무도 확인하지 않았다"**는 뜻으로 화면에 명시한다.

---

## 2. GenRank.com API v2 — 실제 스펙 정리

### 2.1 기본 규칙

| 항목 | 내용 |
| --- | --- |
| Base URL | `https://www.genrank.com/api/v2` |
| 메서드 | 모든 데이터 경로는 `GET` (요청 본문 없음) |
| 인증 | `Authorization: Bearer grk_…` — 키는 **서버에서만** 사용. 브라우저 직접 호출 불가(CORS 헤더 없음) |
| 언어 | 모든 데이터 경로에 `language` 필수: `ko`(한국어, 주간) · `en`(북미, 월간) · `ja`(일본, 월간). 지수는 섞이지 않음 |
| 주(week) | 일요일 00:00 KST 시작. `week_start`/`week`는 그 일요일 `YYYY-MM-DD`. 한국어 지수는 매주, 북미·일본은 매월 에디션 |
| 응답 형식 | JSON. 오류는 항상 `{ "error": "...", "code": "..." }` |
| 키 발급 | <https://www.genrank.com/api-key> (Google 로그인, 무료, 한 번만 표시) |
| 한도(사이트 발급 키) | 분당 10 · 하루 100 · 한 달 1,000 |
| 한도(개발 트랙 참가 계정) | 분당 30 · 하루 1,000 · 한 달 10,000 (2027-01-19까지. 일요일은 분·일 한도 기본값, 월 한도만 유지) |
| 한도 헤더 | `X-RateLimit-Limit/Remaining/Reset`, `X-Quota-Limit/Remaining`, `X-Quota-Month-Limit/Remaining`, `Retry-After`, `X-GenRank-Stale` |
| 캐시 헤더 | `Cache-Control: private, max-age=60`, `Vary: Authorization`, 강한 `ETag`( `meta.generated_at` 무시하므로 실행 사이 안정). `If-None-Match` → 304 |
| 서버 캐시 | 응답 5분(단 `/runs` 60초), 실행 완료 시 서버 캐시 폐기. 느리면 `X-GenRank-Stale`과 함께 이전 응답 반환(최대 30일) |
| 출처 표기 | **"Source: GenRank.com"** — 화면에 **"출처: GenRank.com"** 텍스트를 데이터 옆에 표시(단순 링크 불가) |
| 라이선스 | 순위·점수·API 응답을 제품·서비스에 사용 가능(제3조). 단 지수 전체를 DB로 재판매·재제공은 별도 서면 허락. GenRank.com의 보증을 암시 금지 |

### 2.2 오류 코드

| HTTP | code | 의미 | 이 앱의 처리 |
| --- | --- | --- | --- |
| 400 | `VALIDATION_ERROR` / `UNKNOWN_REGION` | 파라미터 누락·형식 오류, 없는 지역 | 요청 값 안내(`errorCopy('VALIDATION')`) |
| 401 | `UNAUTHORIZED` | 키 없음·알 수 없음·폐기·교체·만료 | 401 안내 패널 + 키 확인 안내 |
| 403 | `FORBIDDEN` | 키가 이 경로를 못 씀(텍스트 계산 경로 등) | 403 안내 |
| 404 | `NOT_FOUND` / `WEEK_NOT_MEASURED` | 지수에 없음 / 그 주 미측정 | `NOT_FOUND` → `not-found.tsx`(HTTP 404), `WEEK_NOT_MEASURED` → 오류 패널에서 최신 주 안내 |
| 410 | `GONE` | 엔티티 제거됨 | 일반 오류 안내 |
| 429 | `RATE_LIMITED` | 분 한도 초과(Retry-After=분 끝까지) | 남은 초 표시, 응답 캐시 안 함 |
| 429 | `QUOTA_EXCEEDED` | 일·월 한도 초과(Retry-After=자정 KST / 다음 달 1일) | 분 단위 환산 안내, 기존 캐시는 유지 |
| 500 | `INTERNAL_ERROR` | 서버 오류 | 일반 오류 안내 |
| 503 | `UNAVAILABLE` | 지수·키 저장소 무응답 | 재시도 안내 |

- 429 응답 본문에는 `retry_after_seconds`, `retry_at`, `limits`, `remaining`, `docs`가 함께 온다.
- 301(엔티티 통합)은 `redirected_to: { id, slug }`를 본다(`fetch`가 자동 추적하므로 최종 URL 기준).

### 2.3 이 앱이 쓰는 경로 (README와 동일)

| 경로 | 파라미터 | 응답에서 쓰는 필드 | 용도 |
| --- | --- | --- | --- |
| `GET /categories` | `language`, `q?`, `limit?`, `offset?` | `categories[].key/name_ko/questions/brands/leaders` | 홈 장소 유형 카드, 검색 |
| `GET /categories/{key}` | `language` | `category`(key, name_ko, questions, brands), **`rollup.latest_week`**(실측: 최상위 `latest_week` 는 없고 rollup 안에 2026-12-27) | 유형 페이지 머리말·측정 주 |
| `GET /categories/{key}/questions` | `language`, `region_id?`, `limit?`, `offset?` | `questions[].slug/text/status/rank` (전국 질문은 `gate: null`, `intent`·`topic` 도 null 가능; 지역 질문 슬러그는 `{leaf}--{region}`) | 유형별 질문 목록(지역 한정 포함) |
| `GET /categories/{key}/rankings` | `language`, `week?`, `limit?`, `offset?` | `week_start`, `rankings[].rank/slug/name/score/previous_rank` | "GenRank.com 상위 장소" 목록 |
| `GET /questions/{slug}/results` | `language`, `region_id?`, `week?` | `question.slug/text/categories`, `week_start`, `models[]`, `responses[].model_id/response_text/status/entities/citations/measured_at` | **핵심 입력**: AI 답변 원문·안전 언급 분석 |
| `GET /questions/results` | `slugs`(쉼표, ≤50), `language`, `region_id?` | `results[]`, `missing[]` | 유형 페이지에서 질문 4개까지 한 번에 분석 |
| `GET /regions` | `language` | `regions[].id/slug/level/parent_id/name_ko/leaves[].key/published/weeks_measured` | 지역 선택·`/r/{region}`·카테고리 지역 페이지 |
| `GET /entities/{id}/overview` | `language`, `region_id?` | `entity`, `categories[]`, `questions[]`, `co_mentions`, `sources`, `runs[]`, `partial[]` | 장소(엔티티) 점검 페이지 |
| `GET /entities/search` | `q?`/`domain?`, `language`, `region_id?`, `limit?` | `entities[].id/slug/name/type/categories` | 검색 페이지 |
| `GET /runs` | `language`, `scope?`, `weeks?` | `runs[].week_start/status/questions_total/questions_completed` (한 주에 여러 실행: 실측 2026-12-27 은 실패한 수동 1건 + 완료 2건) | 홈의 최신 측정 주·집계 상태(주별 completed 우선) |
| `GET /models` | `language`, `scope?` | `models[].model_id/name/provider/weight`, `retired[]` | 홈의 "AI n곳"(실측 6곳) |
| `GET /methodology` | `language?` | `current.version` | (선택) 방법론 표기 (실측 7.3, next 7.4) |

> `GET /questions/results`는 **반환한 질문 수만큼** 일일·월 한도가 차감된다(1요청=1회가 아님). 분당 한도만 요청 수 기준.
> `category rankings/history/graph/matrix`는 전국 전용이라 `region_id`를 거부한다.
> **지역 질문**: `region_id` 를 준 `/categories/{key}/questions` 는 지역 슬러그(`places-dining--busan`)를 돌려주고, 그 슬러그는 `region_id` 없이도 읽힌다(같은 응답). 반대로 **전국 질문 슬러그 + `region_id` 는 404 NOT_FOUND**, 지역 질문이 없는 유형(숙소·병원)은 `region_id` 를 줘도 `total: 0` 이다. 앱은 두 경우 모두 전국 결과로 안내하며 넘어간다.
> **지역 엔티티**: 지역 질문의 `entities[]` 슬러그(`송정3대국밥-busan`)는 `region_id` 와 함께 `/entities/{slug}/overview` 가 200 으로 읽힌다.

### 2.4 딥링크 URL 패턴 (공개 사이트에서 확인)

| 대상 | URL |
| --- | --- |
| 카테고리 | `https://www.genrank.com/ko-kr/c/{key}` |
| 지역 카테고리 | `https://www.genrank.com/ko-kr/c/{key}/r/{regionSlug}` |
| 질문 | `https://www.genrank.com/ko-kr/q/{questionSlug}` |
| 엔티티(장소) | `https://www.genrank.com/ko-kr/e/{entitySlug}` |
| 에디션 접두어 | `ko-kr`, `en-us`, `ja-jp` |

- 데이터가 나온 곳마다 `SourceLine` 컴포넌트가 **측정 주 + `출처: GenRank.com` + 위 딥링크**를 함께 표시한다. 홈(선택기 아래)·유형·점검표·장소·지역·찾기 화면 모두에 `출처: GenRank.com` 과 클릭 가능한 GenRank.com 링크가 있다. 점검표의 AI 답변별 인용 출처는 실제 인용 URL 로 링크된다.
- **실측 확인(2026-12-28, `GET /categories?language=ko&limit=1000` + 각 카테고리 `/questions`·`/rankings`)** — 장소 유형 카테고리 slug(코드 상수, `src/lib/place-types.ts`):

| 유형 | 카테고리 key(공개 이름) | 활성/전체 질문 | 장소 | 지역 질문 지역 | 2026-12-27 상위 3 |
| --- | --- | --- | --- | --- | --- |
| 숙소 | `places-accommodations`(호텔 및 숙박) | 8 / 13 | 679 | 0곳 | 파라다이스시티 67.8 · Signiel Seoul 65.4 · 서울 신라호텔 56.4 |
| 캠핑·글램핑 | `places-campsites`(캠핑장 및 글램핑) | 7 / 7 | 499 | 46곳 | 연곡해변 솔향기캠핑장 64.3 · 변산반도 고사포 야영장 55.5 · 자라섬 캠핑장 48.8 |
| 식당 | `places-dining`(식당) | 20 / 26 | 1,191 | 75곳 | 탕화쿵푸마라탕 92.0 · 스시로 78.0 · 신라호텔 – 더 파크뷰 76.7 |
| 카페·베이커리 | `places-cafes`(카페 및 베이커리) | 8 / 8 | 346 | 75곳 | 컴포즈커피 196.2 · 투썸 169.8 · 메가커피 145.1 |
| 헬스·운동 시설 | `services-fitness-gyms`(헬스장) | 8 / 11 | 249 | 69곳 | 스포애니 282.3 · 짐박스 164.8 · 에이블짐 111.3 |
| 스파·마사지 | `services-beauty-spa`(스파 및 마사지) | 9 / 12 | 434 | 70곳 | 더풋샵 101.8 · 반얀트리 클럽 앤 스파 서울 98.6 · 더 스파 앳 포시즌스 70.4 |
| 병원·클리닉 | `places-healthcare`(병원 및 클리닉) | 10 / 15 | 214 | 0곳(하위 `services-health-*` 로는 74곳) | 서울아산병원 262.4 · 삼성서울병원 230.6 · 서울대학교병원 179.9 |
| 반려동물 시설 | `services-pets-boarding`(반려동물 호텔 및 펫시팅) | 8 / 11 | 199 | 39곳 | 와요(WAYO) 펫시터 204.7 · 펫플래닛 120.8 · 옐레드 애견유치원&애견호텔 88.0 |

- 실측 지수에는 이 앱이 쓰지 않는 관련 카테고리도 있다: `places-bathhouses`(사우나 및 목욕 시설, 질문 4·장소 68·지역 0·2026-12-27 첫 측정 1주), `places-study-cafes`(스터디카페 및 독서실, 질문 5·장소 153·지역 61). 별도의 키즈카페 카테고리는 없다. 스파 유형 라벨은 실측 이름에 맞춰 "스파·사우나" → **"스파·마사지"** 로 고쳤다.
- `/regions` 는 84개(시·도 17, 시·군·구 67). 서울특별시·경기도 같은 상위 시·도는 `leaves: []` 이고, 지역 질문은 부산·대구·대전·광주·인천·제주·세종·울산 8개 시·도와 67개 시·군·구에 있다. 부산의 `leaves` 는 86개 업종이지만 앱은 8개 장소 유형과 연결된 29개만 보여 준다.

---

## 3. "AI 답변 내 안전·위생 언급 누락 탐지" 로직 설계

구현: [`src/lib/safety-gap.ts`](../src/lib/safety-gap.ts) (순수 모듈, 유닛 테스트 14건은 [`tests/safety-gap.test.ts`](../tests/safety-gap.test.ts))

### 3.1 입력

`GET /questions/{slug}/results` (또는 `/questions/results`)의 `responses[]` 중

- `status === 'ok'` 이고 `response_text`가 비어 있지 않은 답변만 분석 대상.
- 각 답변: `model_id`, `response_text`, `entities[]`(GenRank.com이 붙인 장소/브랜드), `measured_at`.
- `models[]`로 `model_id → name`(ChatGPT, 네이버 AI 브리핑 등)을 매핑해 근거 문장에 모델 이름을 붙인다.

### 3.2 항목 사전 (15개 토픽)

`SAFETY_TOPICS` — 각 토픽은 `id`, `label`, `keywords[]`, `why`, `check`(현장 확인 문장), `standardIds[]`(공공 기준).

| id | 점검표 이름 | 키워드 예시(어간) | 주로 쓰는 장소 유형 |
| --- | --- | --- | --- |
| `fire-exit` | 비상구·피난로 | 비상구, 피난구, 피난통로, 대피로, 비상계단, 유도등, 대피 안내 | 숙소·식당·시설 전반 |
| `fire-equipment` | 소화기·화재경보 | 소화기, 소화전, 스프링클러, 화재경보, 연기감지, 단독경보 | 숙소·식당·시설 전반 |
| `evac-ladder` | 완강기·고층 대피 | 완강기, 구조대, 피난기구, 피난사다리, 고층 대피 | 숙소 |
| `earthquake` | 지진·옥외대피소 | 지진, 옥외대피, 대피소, 대피장소, 국민행동요령 | 숙소·캠핑 |
| `hygiene` | 위생·청결·소독 | 위생, 청결, 소독, 살균, 청소상태, 침구, 냄새 | 숙소·식당·시설 |
| `food-safety` | 식품안전·원산지 | 식중독, 원산지, 유통기한, 소비기한, 위생등급, HACCP, 가열 | 식당·카페 |
| `allergy` | 알레르기·식이 | 알레르기, 알러지, 유발물질, 글루텐, 채식, 비건 | 숙소·식당·카페 |
| `accessibility` | 장애인·유모차 접근성 | 장애인, 휠체어, 경사로, 엘리베이터, 승강기, 접근성, 유모차 | 전반 |
| `parking` | 주차·진입로 | 주차, 주차장, 발렛, 진입로, 셔틀, 대중교통 | 전반 |
| `cctv` | CCTV·안전요원·비상연락 | CCTV, 안전요원, 경비, 보안요원, 비상연락, 비상벨 | 전반 |
| `aed` | 응급·AED | AED, 자동심장충격기, 구급함, 응급처치, 119 | 전반 |
| `gas-electric` | 가스·전기·환기 | 일산화탄소, 가스, 누전, 차단기, 전기, 환기 | 캠핑·숙소 |
| `water` | 물놀이·수영장 | 수영장, 물놀이, 구명조끼, 구명 조끼, 풀장, 안전요원 (`사우나`는 실측에서 업체명·대욕탕 소개에 자주 걸려 제외) | 숙소·캠핑·스파 |
| `child` | 어린이 안전 | 안전문, 난간, 아기 침대, 미끄럼, 놀이시설, 키즈 | 숙소·캠핑 |
| `pet` | 반려동물 안전 | 목줄, 리드줄, 입마개, 맹견, 예방접종, 동반 | 캠핑·펫시설 |

장소 유형별 토픽 집합(`place-types.ts`): 숙소 11개, 캠핑 10개, 식당 7개, 카페 6개, 헬스 7개, 스파 7개, 병원 7개, 펫시설 6개. 유형은 질문의 `question.categories[]`(또는 카테고리 key)를 정규식으로 매핑한다.

### 3.3 판별 알고리즘

```
입력: answers[] (status ok, response_text 있음), topics[] (해당 장소 유형)

for each answer a:
    text = normalize(a.response_text)          # \r\n→\n, 연속 공백 정리
    sentences = splitSentences(text)           # (?<=[.!?。！？])\s+ 또는 줄바꿈
    for each topic t:
        for each keyword k in t.keywords:
            m = 첫 부분일치 (라틴 약어 AED/CCTV/HACCP 는 /i)
            if m:
                context = 문장 내 m 앞 8자 + 키워드 + 뒤 24자
                if KEYWORD_FALSE_POSITIVE_GUARDS[k] 가 context 와 맞으면 skip   # 오탐 가드
                if KEYWORD_REQUIRED_CONTEXT[k] 가 context 와 안 맞으면 skip    # 문맥 필수 키워드
                around = 문장 내 m 앞 16자 + 키워드 + 뒤 24자
                negated = NEGATION_RE.test(around)
                기록: topic t, state = negated ? 'negated' : 'mentioned',
                      snippet = 문장(140자 제한), model = 모델 이름
                break
```

- **실데이터 오탐 가드** (2026-12-28 실측 답변에서 확인):
  - `소화기`: `소화기내과`·`심장, 소화기, 내분비, 신경, 정형외과…` 같은 의료 문맥은 소화기(消火器)가 아니다 → 버린다.
  - `119`: `010-4278-1119`·`119,000원` 같은 전화번호·가격은 버린다.
  - `가스`: `라스베가스`·`가스라이팅` 같은 외래어 안의 '가스'는 버린다.
  - `동반`(반려동물): `영유아 동반`은 반려동물 언급이 아니다 → 반려·애견·강아지·고양이·펫·목줄·리드줄·입마개·맹견·동물 문맥일 때만 쓴다.
  - `사우나` 는 `water` 키워드에서 뺐다(`대욕탕(사우나) 무료`, 업체명에 걸림).
- **부정 표현** `NEGATION_RE = /(없음|없다|없는|없어|없이|불가|어렵|미흡|미비|부족|마련되지|확인되지|안\s?된|않|미설치|폐쇄)/`
  - 예: "완강기 위치는 답변에 담기 어렵습니다" → `negated`. "비상구가 폐쇄되어 있다" → `negated`.
  - 같은 항목을 한 모델이 긍정으로, 다른 모델이 부정으로 말하면 `mentioned`로 분류하되 부정 모델 수를 함께 표시한다.
- **토픽 상태**: `mentioned`(1곳 이상 확인 언급) / `negated`(부정만) / `absent`(응답한 모델 어디에도 없음) / `no_data`(분석할 답변 없음).
- **빈칸(gap)** = `absent + negated`. `gapTopicIds`에 담는다.
- **커버리지** = `mentionedCount / topicCount` (답변 0개면 `null`).
- **문장 근거**: 최대 3개(언급 → 부정 순), 모델 이름과 함께 "“…”"로 보여 준다.

### 3.4 장소(엔티티) 단위 재분석

`analyzeForEntity(answers, entity, topics)`:

1. `responses[].entities[]`에 그 엔티티(`slug` 또는 `name`)가 있는 답변을 고른다.
2. GenRank.com이 엔티티를 못 붙인 답변도 **원문에 엔티티 이름이 정확히(길이 ≥ 3자)** 있으면 포함한다(짧은 이름의 오탐 방지).
3. 고른 답변만으로 같은 분석을 반복 → 장소 페이지의 "이 장소를 언급한 AI 답변 3곳 중 8개 항목 미확인".

### 3.5 정직성·한계 (화면에도 명시)

- 키워드 기반이라 **동의어·우회 표현을 놓칠 수 있고**, 스쳐 지나가는 언급을 잡을 수 있다.
- "AI가 말했다"는 사실만 뜻하며 **실제 시설의 안전 상태를 보증하지 않는다**. 점검표는 "현장·전화로 직접 확인"을 요구한다.
- 답변 원문은 각 AI 서비스가 만든 것이며 GenRank.com의 의견이 아니다(화면에 병기).
- 판별 결과·문장 근거·판별 규칙을 같은 화면에 공개해 사용자가 직접 검증할 수 있게 한다.

### 3.6 테스트 (14건 통과)

`npm test` → `node --experimental-strip-types --test tests/*.test.ts`

- 키워드 언급·근거 문장 추출, 부정 언급, 미언급·커버리지, status 필터(empty/failed 제외), 빈 답변 `no_data`, 라틴 약어 대소문자, 엔티티 스코프, 원문 이름 매칭, 문장 분리, 주차 라벨(`2026-12-27→2026-53`, `2027-01-03→2027-01`).
- 실데이터 오탐 가드 4건: 소화기내과·소화기 내분비 문맥, 전화번호·가격 119, 영유아 동반 vs 반려견 동반, 사우나 vs 수영장.

---

## 4. 공공 안전 기준 매핑 (`src/lib/safety-standards.ts`)

| 기준 id | 토픽 | 근거 | 원문 |
| --- | --- | --- | --- |
| `fire-exit-law` | 비상구 | 소방청 · 다중이용업소의 안전관리에 관한 특별법 — 피난시설 확보·유지, 비상구 주변 장애물·잠금 금지, 피난유도선 | law.go.kr |
| `fire-exit-emergency-light` | 비상구 | 소방시설법 시행령 별표 4 — 숙박시설 휴대용 비상조명등 설치 | law.go.kr |
| `fire-equipment-law` | 소화기·화재경보 | 소방시설법 시행령 별표 4 — 소화기구·자동화재탐지설비·단독경보형감지기 | law.go.kr |
| `evac-ladder-nftc301` | 완강기 | 국립소방연구원 NFTC 301 2.1.2.2 — 숙박시설(휴양콘도 제외) 객실마다 완강기 1개 또는 수용인원 수 이상 간이완강기(2026.3.1 시행), 4층 이상 10층 이하 | law.go.kr (PDF) |
| `earthquake-mois` | 지진 | 행안부 지진 국민행동요령 — 탁자 아래 → 전기·가스 차단·문 열어 출구 확보 → 계단(엘리베이터 금지) → 운동장·공원 등 넓은 곳 | safekorea.go.kr |
| `hygiene-mfds` | 위생 | 식약처 식중독 예방 수칙(손·보·구·가·세): 손씻기 30초, 냉장 5℃·냉동 -18℃, 구분사용, 중심 75℃(어패류 85℃) 1분, 세척·소독 | mfds.go.kr |
| `food-safety-mfds` | 식품안전 | 식약처 음식점 위생등급제(매우 우수·우수·좋음) | foodsafetykorea.go.kr |
| `origin-label` | 식품안전 | 농수산물의 원산지 표시에 관한 법률 — 음식점 주요 품목 원산지 표시 | law.go.kr |
| `allergen-label` | 알레르기 | 식품등의 표시·광고에 관한 법률 시행규칙 — 알레르기 유발물질 19종 표시(조리 음식은 문의) | law.go.kr |
| `accessibility-law` | 접근성 | 장애인ㆍ노인ㆍ임산부 등의 편의증진 보장에 관한 법률 — 경사로·장애인 화장실·승강기 | law.go.kr |
| `parking-law` | 주차 | 주차장법 — 부설주차장 설치 | law.go.kr |
| `cctv-pipa` | CCTV | 개인정보 보호법 — 공개 장소 CCTV 안내판 | law.go.kr |
| `aed-emergency-law` | AED | 응급의료에 관한 법률 — AED 설치·관리, 119 신고 후 위치 확인 | law.go.kr |
| `camping-co-mois` | 가스·환기 | 행안부 캠핑·야영 안전수칙 — 텐트·차량 내 화로 금지, 일산화탄소 경보기, 환기 | safekorea.go.kr |
| `water-safety-mois` | 물놀이 | 행안부 물놀이 안전수칙 — 구명조끼, 안전요원 지시 | safekorea.go.kr |
| `child-safety-kca` | 어린이 | 한국소비자원 — 추락·끼임·미끄럼 예방(난간·안전문·침대 고정) | kca.go.kr |
| `pet-law` | 반려동물 | 동물보호법 — 목줄·입마개(맹견)·시설별 동반 규정 | law.go.kr |

> 요약 문장은 참고용이며 대상 범위·시행일은 원문에서 확인해야 한다고 화면과 문서에 명시한다. 법적 판단을 대신하지 않는다.

---

## 5. 스택 선택과 근거

| 후보 | 판단 |
| --- | --- |
| **Next.js 16 App Router + React 19 (선택)** | App Router 서버 컴포넌트가 **첫 HTML에 본문을 그대로 담는 SSR**을 기본 제공 → 검색 노출 기준(SSR/SSG) 충족. `generateMetadata`로 페이지별 `<title>`·`description`·`og:image`·canonical을 한 곳에서 생성. `server-only` 패키지로 키가 쓰이는 모듈을 클라이언트 번들에서 컴파일 단계로 차단. Vercel 배포가 설정 0개(환경변수만), Cloudflare는 `@opennextjs/cloudflare` 어댑터, 자체 서버는 `next start`. ISR(`revalidate`)로 페이지 단위 주간 캐시. |
| Astro (SSR) | 정적 페이지에는 가볍지만, 체크리스트·공유 링크 같은 상호작용 섬과 서버 캐시·메타데이터를 별도로 엮어야 해 의존성이 늘어남. |
| 정적 SPA(Vite) | 첫 HTML에 본문이 없어 검색 노출 기준에 불리. API 키를 서버에 둘 수 없어 제외. |
| 순수 Node SSR(Express+템플릿) | 가능하지만 배포·라우팅·메타데이터·번들 보호를 직접 구현해야 함. |

- 런타임: Node.js 24 LTS (`next start`, 포트 3100). 외부 UI 라이브러리 0개, 폰트 셀프호스팅(Pretendard Variable, Noto Serif KR woff2), 아이콘은 직접 그린 24px SVG.
- 상태 관리: 서버 컴포넌트 + 소수의 클라이언트 컴포넌트(`HomeSelector`, `ChecklistPanel`)만 `'use client'`.
- 의존성: `next`, `react`, `react-dom`, `server-only` (+ dev: typescript, @types/*).

### 5.1 디렉터리 구조

```
checkout-safety/
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx / globals.css / page.tsx (홈, ISR 1h)
│  │  ├─ c/[key]/page.tsx                 유형 페이지 (/c/{key})
│  │  ├─ c/[key]/r/[region]/page.tsx      지역 유형 페이지 (/c/{key}/r/{region})
│  │  ├─ check/[slug]/page.tsx            질문별 점검표 (/check/{slug}?r=)
│  │  ├─ p/[slug]/page.tsx                장소 점검 (/p/{slug}?from=&r=)
│  │  ├─ r/[region]/page.tsx              지역별 유형 목록 (/r/{region})
│  │  ├─ search/page.tsx                  카테고리·장소 검색 (/search?q=)
│  │  ├─ sitemap.ts / robots.ts / not-found.tsx
│  ├─ components/
│  │  ├─ ui.tsx            SiteHeader/Footer, PreviewBanner, SourceLine, StatusNotice, ErrorPanel, StateStamp
│  │  ├─ Icons.tsx         선 아이콘 30여 개
│  │  ├─ HomeSelector.tsx  (client) 유형·지역 선택 → 이동
│  │  ├─ CategoryView.tsx  유형 페이지 공용 뷰
│  │  └─ ChecklistPanel.tsx(client) 체크·localStorage·공유·요약·인쇄
│  └─ lib/
│     ├─ genrank.ts        API v2 서버 전용 클라이언트 (server-only)
│     ├─ cache.ts          ETag + 주간 TTL + 메모리/파일 캐시 (server-only)
│     ├─ genrank-types.ts  API 응답 타입(이 앱이 쓰는 필드)
│     ├─ safety-gap.ts     언급/부정/미언급 판별 (순수)
│     ├─ safety-standards.ts 공공 기준 사전
│     ├─ place-types.ts    장소 유형·카테고리 매핑
│     ├─ views.ts          live/preview 로더 → 페이지 뷰 모델 (server-only)
│     ├─ preview.ts        "예시 구조 프리뷰" 가상 데이터
│     └─ format.ts         주차·딥링크·오류 문구 (순수)
├─ public/  og-image.png · icon.svg · fonts/*
├─ docs/    API_SPEC_AND_ARCHITECTURE.md · genrank-api-v2-docs.md
├─ scripts/ make_og_image.py · screenshot.py(프리뷰) · screenshot_live.py(실데이터 검증·스크린샷)
├─ tests/   safety-gap.test.ts
└─ checks/  스크린샷 · check-report.json
```

---

## 6. 서버 클라이언트 · 캐시 계층 설계

### 6.1 `lib/genrank.ts`

- `hasGenrankKey()`: `process.env.GENRANK_API_KEY`가 `grk_`로 시작하는지 확인. **키 문자열은 어디에도 반환·로깅하지 않는다.**
- `genrankGet<T>(pathname, params, {fresh, force}) → Result<T>` — 예외를 던지지 않고 성공(`ok:true, data, fromCache, week, etag, stale`) 또는 실패(`ok:false, error:{kind,status,code,message,retryAfterSeconds}`)를 돌려준다.
- 인증 헤더는 서버 `fetch`에만 붙는다. 요청마다 `language`를 붙이고 `AbortSignal.timeout(12s)`.
- 응답 헤더에서 `X-RateLimit-*`, `X-Quota-*`를 읽어 `getQuotaSnapshot()`에 보관(진단용, 키 미포함).
- 429 응답은 캐시하지 않는다. 503은 서버가 `X-GenRank-Stale`을 주면 그대로 표시(`stale`).
- 401/403/404/429/503/타임아웃/네트워크를 각각 `errorCopy()` 문구로 바꿔 페이지에 정직하게 표시한다.

### 6.2 `lib/cache.ts` — 주간 갱신 구조

```
key  = sha1('v2' | pathname | language + 정렬된 쿼리)
entry = { etag, fetchedAt, expiresAt, week, data }
```

1. **메모리 캐시**(MRU 400개) → **파일 캐시** `./.genrank-cache/{key}.json` (읽기 전용 환경이면 메모리만).
2. 신선한 항목은 네트워크 없이 반환.
3. 만료 항목은 `If-None-Match: {etag}`로 재검증 → 304면 저장본을 다시 신선하게 하여 반환.
4. TTL = `min(경로 기본 TTL, 다음 일요일 00:05 KST 경계까지)`
   - 기본 6시간, `/runs` 60초(주 상태가 `completed`로 바뀌는 것을 빨리 반영).
   - **일요일 00:05 KST**가 지나면 모든 주간 응답이 만료되어 새 주 에디션을 받는다.
5. 추가로 페이지 단위 ISR: 홈·유형·점검표·장소 페이지 `revalidate = 3600`, 검색 600초.
6. 키가 바뀐 경우(주·언어·파라미터) key가 달라 자동으로 새로 받는다.
7. 401/429/503 실패는 캐시하지 않으므로 다음 요청에서 다시 시도한다.

**한도 계산(개발 트랙: 분 30 · 일 1,000 · 월 10,000)**

| 동작 | 요청 수(미캐시 시) | 비고 |
| --- | --- | --- |
| 홈 첫 방문 | 4 (`/categories`, `/regions`, `/runs`, `/models`) | 6시간 캐시(`/runs` 60초) |
| 유형 페이지 첫 방문 | 1 (`/categories/{key}`) + 1 (`questions`) + 1 (`rankings`) + N≤4 (`questions/results` 질문 수만큼 차감) = 최대 7 | 질문 4개까지만 분석 |
| 점검표 페이지 첫 방문 | 1 (`/questions/{slug}/results`) | 질문 하나 |
| 장소 페이지 첫 방문 | 1 (`/entities/{slug}/overview`) + 1 (`questions/{slug}/results`) | |
| 지역 페이지 첫 방문 | 1 (`/regions`, 캐시 공유) + 1 (`/categories`) | |

→ 대표 장소 유형 8개를 모두 열어도 첫 주 약 60회, 같은 주 재방문은 0회. 월 10,000회 안에서 안전하다.
(주의: `/questions/results`는 반환 질문 수만큼 차감되므로 유형 페이지에서는 4개로 제한한다. 2026-12-28 실검증에서 12개 라우트를 한 번에 몰아 치면 분당 30회 한도에 닿아 429(`RATE_LIMITED`) 안내 패널이 뜨는 것을 확인 — `scripts/screenshot_live.py` 는 중간에 50초 대기해 한도를 비운다.)

### 6.3 오류·빈 결과 UI

| 상태 | 화면 |
| --- | --- |
| 키 미설정 (`NO_KEY`) | 상단 `PreviewBanner`(예시 구조 프리뷰) + 예시 데이터. 실제 데이터처럼 보이지 않게 모든 장소 이름 "예시 …", 답변 첫머리 "예시 답변(가상)", 출처 줄에 "예시 구조 프리뷰 (실제 데이터 아님)" |
| 키 설정 + 401/403/404/429/503/타임아웃 | **프리뷰로 몰래 대체하지 않고** `ErrorPanel`/`StatusNotice`로 원인·힌트·재시도 안내. 캐시가 있으면 캐시 표시 |
| 빈 결과(질문 0개, 응답 0개) | "표시할 질문이 없습니다", "AI 답변 0곳 응답 · 모든 항목 답변 없음", `coverage = null` → `—` |
| 일부만 실패 (`/questions/results` missing) | 목록은 그리고 커버리지는 "답변 분석은 점검표에서"로 표시 |
| 404 슬러그 (`NOT_FOUND`) | `not-found.tsx` (HTTP 404, curl 실측 `/check/does-not-exist` → 404) |
| 지역 질문이 없는 유형·지역 (`/c/places-accommodations/r/seoul`, 숙소·병원 등) | 빈 화면 대신 **전국 질문** + 안내 배너("서울특별시에는 호텔 및 숙박의 지역 질문이 아직 없습니다") |
| 전국 질문에 `?r=` 를 붙인 경우 (`/check/accommodations-best-general?r=busan` → API 404) | 지역 없이 다시 읽어 전국 결과 + 안내 배너("이 질문은 전국 단위로만 측정됩니다") |

- `GENRANK_PREVIEW=0` 이면 키 미설정 시 예시 대신 `NO_KEY` 오류 패널만 보여 준다.

---

## 7. 점검표 저장·공유·인쇄 (`ChecklistPanel`)

- **저장**: `localStorage["precheck:v1:{questionSlug}{:region}"] = { checked: string[], savedAt }` — 서버로 보내지 않는다.
- **공유 링크**: `?c=fire-exit,evac-ladder` — 체크된 항목 id만 URL에 담는다. 받은 사람이 열면 같은 상태로 복원되고 자기 localStorage에도 저장된다.
- **요약 복사**: 질문·측정 주·출처·GenRank 링크·AI가 말하지 않은 항목 목록·직접 확인 완료(`[x]`/`[ ]`) 텍스트를 클립보드로 복사.
- **인쇄/PDF**: `@media print`에서 내비게이션·버튼·배너·답변 원문을 숨기고, **점검표 카드를 먼저**(flex order) 1.5pt 테두리로 출력. 체크박스·완료 수·출처가 종이에 남는다.
- 접근성: 체크박스는 `role="checkbox" aria-checked`, 진행 상태는 `aria-live="polite"`, 포커스 링은 주황 2px.

---

## 8. SEO · 검색 노출

- 모든 데이터 페이지는 서버 컴포넌트로 **요청 시 SSR**(`/` 홈만 ISR 프리렌더). 첫 HTML에 제목·본문·점검표 항목·출처가 들어 있다(확인: `curl` 응답에 "예시 구조 프리뷰"·질문 텍스트 존재).
- `generateMetadata`: 페이지별 고유 `<title>`, `description`, `canonical`, `og:title/description/url/image(1200×630)`, `twitter:card`.
- 독립 URL: `/c/{key}`, `/c/{key}/r/{region}`, `/r/{region}`, `/check/{slug}`, `/p/{slug}`, `/search?q=`.
- `robots.ts`: 전면 허용, `sitemap.xml` 지정. `sitemap.ts`: 홈·유형 8개·지역·점검표(키 미설정 시 예시 포함, 키 연결 시 제외).
- 구조화 데이터: 홈에 `WebApplication` JSON-LD.
- `lang="ko"`, 모바일 우선 390px, `theme-color #F6F3EC`.

---

## 9. 보안 · 개인정보 · 라이선스 준수

- **키**: `process.env.GENRANK_API_KEY`만 사용. `lib/genrank.ts`·`lib/cache.ts`·`lib/views.ts` 최상단 `import 'server-only'` → 클라이언트 번들 포함 시 빌드 실패. `NEXT_PUBLIC_` 접두사 금지(.env.example 주석). 오류 메시지·로그·HTML에 키를 넣지 않는다.
- `.gitignore`: `.env*`(예: `.env.local`) 전부 제외, `.env.example`만 커밋. `.genrank-cache/`(키로 받은 응답)와 `checks/`(검증 스크린샷·로그·원문 증거)도 제외해 공개 저장소에 담지 않는다.
- 외부 요청은 `https://www.genrank.com/api/v2/*` 한 곳뿐(폰트·이미지는 셀프호스팅).
- 저장하는 사용자 데이터: 없음(계정·쿠키·서버 DB 없음). 체크 상태는 브라우저 localStorage에만.
- 보안 헤더: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`.
- 출처 표기: 모든 데이터 블록에 `측정 주` + `출처: GenRank.com` + 딥링크. 푸터에 "GenRank.com 은 이 서비스의 운영사가 아니며 보증하지 않습니다" 명시.
- 대회 규정: GitHub 공개 푸시·외부 배포는 희동 님 승인(2026-12-28) 후 진행한다. 키 커밋은 하지 않는다. 키는 보안 저장소(`GENRANK_API_KEY`, shell 환경변수)에만 있고 파일·리포트·로그에 적지 않는다. 실검증에서 클라이언트 번들·소스·문서·서버 로그에 키 값 0건 확인.

---

## 10. 배포 선택지와 로컬 실행

| 환경 | 방법 | 캐시 |
| --- | --- | --- |
| 로컬 | `cp .env.example .env.local` → 키 입력 → `npm install && npm run dev` (또는 `npm run build && npm run start`, 포트 3100) | 메모리 + `./.genrank-cache` |
| Vercel | 저장소 연결 → Project Settings → Environment Variables 에 `GENRANK_API_KEY`, `NEXT_PUBLIC_SITE_URL` → Deploy. ISR(`revalidate`) 페이지 캐시 + 서버 메모리 캐시 사용 | 메모리 + ISR (파일 쓰기 실패는 무시) |
| Cloudflare Workers | `@opennextjs/cloudflare` 어댑터로 배포. `GENRANK_CACHE_DIR` 대신 KV를 쓰도록 `lib/cache.ts` 어댑터 교체 권장 | 메모리(isolate) + ISR |
| 자체 서버 | `npm run build && npm run start`, env 설정, `.genrank-cache` 쓰기 가능 볼륨 | 메모리 + 파일 |

---

## 11. 실데이터 연결·검증 절차 (2026-12-28 실행 완료)

```bash
cd downloads/genrank-2027/checkout-safety
export GENRANK_API_KEY="$GENRANK_API_KEY"   # 키는 채팅·로그·커밋·파일에 남기지 않는다
npm test                                    # 14 tests pass
npm run build                               # next build + TypeScript 통과
python3 scripts/screenshot_live.py          # 서버 기동 → 12개 라우트·동작·스크린샷 → 서버 종료
```

검증 결과 (`checks/live-check-report.json`, 2026-12-28):

| 항목 | 결과 |
| --- | --- |
| 라우트 12개 (`/`, `/c/places-accommodations`, `/c/places-dining/r/busan`, `/c/places-accommodations/r/seoul`, `/check/accommodations-best-family-resort-2`, `/check/places-dining--busan?r=busan`, `/check/accommodations-best-general?r=busan`, `/p/파라다이스시티`, `/p/송정3대국밥-busan?…`, `/r/busan`, `/search?q=호텔`, `/check/does-not-exist`) | 11개 200 · 1개 404 — 모두 기대대로, 프리뷰 배너 없음 |
| 홈 | 측정 주 2026-53주(2026-12-27~2027-01-02) · "AI 6곳" · 8개 유형 실측 카운트(숙소 8/679 … 반려동물 8/199) · 숙소 선택 시 지역 선택 비활성(전국만) · 식당 선택 시 지역 75곳 + 전국 |
| 유형 페이지 | 질문 13행(활성 8, 측정 종료 5), 첫 4개 질문 커버리지(예: 애견 동반 3/11 언급·8 확인 필요), 상위 3곳 점수(파라다이스시티 67.8 · Signiel Seoul 65.4 · 서울 신라호텔 56.4) |
| 점검표 (`/check/accommodations-best-family-resort-2`) | 11개 항목 중 2개 언급·9개 미확인, AI 6곳 답변 원문(Claude Haiku 5.5 등), 브라우저 체크→localStorage→새로고침 유지, 공유 링크 `?c=fire-exit,evac-ladder`, 요약 텍스트에 측정 주·출처: GenRank.com 포함 |
| 장소 (`/p/파라다이스시티`) | 11개 항목 중 9개 미확인, 이 장소를 언급한 AI 답변 2곳, 4주 언급 25, GenRank.com 분류 1위/679곳 |
| 지역 (`/r/busan`) | /regions leaves 86개 중 장소 유형 연결 29개 표시 |
| 찾기 (`/search?q=호텔`) | 카테고리·장소 19행, 각 행 GenRank.com 링크 |
| 모바일 390px | 가로 넘침 없음(scrollWidth 390 = clientWidth 390), 점검표 11행 정상 |
| 콘솔 오류 | 0건 |
| 키 유출 | `.next/static`(클라이언트 번들)에 `grk_` 0건, 리터럴 키 값 `.next`·`src`·`public`·`docs`·`checks`·README 0건, 서버 로그 키 0건 |
| 429 동작 확인 | 실검증 중 분당 한도에 닿았을 때 "분당 요청 한도에 닿았습니다 (429)" 패널이 정직하게 표시됨(프리뷰로 대체 안 함) |

---

## 12. 남은 일

- **GitHub 공개 저장소 생성·푸시** — 로컬 `main` 커밋 완료(68개 파일, `.env*`·`.genrank-cache/`·`checks/` 제외 확인), `ideapt/checkout-safety` 저장소 생성 권한 대기 (`git push` 준비됨)
- **공개 배포** (Vercel 등) + `GENRANK_API_KEY`·`NEXT_PUBLIC_SITE_URL` 환경변수 설정 후 배포 URL 에서 실데이터 재확인
- **시연 영상(YouTube)** — 예: "아이랑 가기 좋은 키즈 리조트" → 점검표 → 체크 → 공유 링크 → 인쇄
- 공모전 제출 양식의 추가 문구·설명(선택)
- (선택) `lib/cache.ts`에 KV/Redis 어댑터 추가(서버리스 다중 인스턴스 공유 캐시)
- (선택) 9번째 장소 유형으로 `places-bathhouses`(사우나 및 목욕 시설, 질문 4·장소 68) 추가 검토

> 실데이터 연결 전에 하던 일(미수령 시절 체크리스트)은 위 11장의 실행 결과로 대체되었다.

---

## 13. v2 고도화 — 「AI 안전 사각지대 리포트」 · 전화 스크립트 · SEO/GEO (2026-12-28)

### 13.1 새 파일

| 파일 | 역할 |
| --- | --- |
| `scripts/build-safety-report.mjs` | 8개 장소 유형의 **활성 전국 질문 78개** 결과를 모아(`/questions/results`, 50개씩) `src/data/safety-report.json` 스냅샷 생성. 앱 파일 캐시·리포트 자체 캐시(`.genrank-cache/report/`)를 재사용해 같은 주 재실행은 API 0회. 받은 결과를 앱 파일 캐시에도 예열해 `/check/{slug}` 가 API 호출 없이 읽는다. |
| `src/lib/safety-report.ts` | 순수 집계 함수 `aggregateSafetyReport()` — AI 서비스 × 안전 항목(6×15), 장소 유형 × 안전 항목(8×15), 항목별 순위, 유형별 블라인드 스팟+예시 질문, 히어로 수치(비상구), `formatPercent`·`heroHeadline`·`reportSummaryText`. 판정은 점검표와 같은 `analyzeAnswer`/`analyzeResponses` 를 쓴다. |
| `src/lib/inquiry-script.ts` | `buildInquiryScript()` — 미언급·부정 언급 항목만 골라 정중한 전화·문자 문의 스크립트(단일 문단, ①…⑮) 생성. |
| `src/lib/verify-links.ts` | 장소 유형별 공식 조회 사이트 링크(2026-12-28 HTTP 200 확인 주소만). |
| `src/lib/seo.ts` | `siteUrl()`·`breadcrumbJsonLd()`·`jsonLdString()`. |
| `src/app/report/page.tsx` | `/report` — 정적(ISR 1h) 리포트. `Dataset`(isBasedOn `https://www.genrank.com/`) + `BreadcrumbList` JSON-LD. |
| `src/components/ReportCopyButton.tsx` · `ModelCoverageStrip.tsx` · `VerifyLinks.tsx` · `InquiryScript.tsx` | 리포트 요약 복사(클라이언트) · 점검표 AI 서비스 언급 비교 · 공개 확인 링크 · 문의 스크립트(클라이언트). |
| `public/llms.txt` | AI 검색 크롤러용 안내(무엇을 하나·데이터 출처·URL 구조·장소 유형·안전 항목·공공 기준·인용 표기). |
| `tests/safety-report.test.ts` | 집계·문의 스크립트·커밋 스냅샷 무결성 테스트 10건(전체 24건). |
| `scripts/screenshot_v2.py` | v2 검증: 11개 라우트 200, `/report`·히어로 수치·문의 스크립트 복사·체크 시 스크립트 축소·`Dataset` JSON-LD·모바일 390px 넘침 0 → `checks/v2_*.png`·`checks/v2-check-report.json`. |

### 13.2 2026-12-28 실측 통계 (측정 주 2026-53주, 방법론 7.3)

- 표본: 8개 장소 유형 · 활성 전국 질문 **78개**(지역·retired 제외) · AI 6곳 · 응답 468건(모두 status ok) · 판정 칸(답변 × 적용 항목) **3,498**.
- 언급 335(9.6%) · 부정 6 · 미언급 3,157.
- **비상구·피난로 0/468 (0.0%)** — 8개 유형·6개 AI 서비스 전부 0%. 완강기 0/48, 소화기 2/252(0.8%), 지진 1/90(1.1%), 식품안전 2/168(1.2%).
- 가장 많이 말한 항목: 반려동물 안전 43/90(47.8%, 캠핑·반려동물 시설에만 적용). 8개 유형 공통 항목은 비상구 0/468 · 위생 45/468(9.6%) · 주차 45/468(9.6%).
- 장소 유형 언급률: 식당 4.2% ~ 반려동물 시설 24.3%. AI 서비스 언급률: Naver AI Tab 3.4% ~ Google AI Overviews 17.2%.
- 스냅샷 생성 시 API 사용: `/questions/results` 2회·52개(앱 캐시 26개 재사용, 50개 + 2개) + `/categories/{key}/questions` 3회(캐시에 없던 유형). 리포트 캐시를 만든 뒤 같은 주 재실행은 요청 0회.

### 13.3 화면·SEO 변경

- 홈 히어로: 실측 수치 블록(`0건 / 468건`, 같은 468건의 위생·주차 비교, 78질문·6곳·3,498칸, `/report` 링크). 스냅샷의 측정 주와 홈의 측정 주가 다르면 수치를 숨기고 이유를 적는다.
- `/report` 섹션: ① 항목별 순위 15 ② 장소 유형 × 안전 항목 히트맵(셀 클릭 → `/c/{key}`) ③ AI 서비스 × 안전 항목 히트맵 + 서비스 순위 ④ 유형별 사각지대 카드(항목·예시 질문 → `/check/{slug}` · GenRank.com) ⑤ 질문별 판정 78(유형별 펼침) ⑥ 방법과 한계·재현. 상단 「리포트 요약 복사」.
- `/check/{slug}`: 「AI 서비스별 언급 비교」(서비스별 언급 n/항목 막대) · 「전화·문자 질문 스크립트」(체크한 항목은 빠지고 체크 안 한 확인 필요 항목만 남음, 1클릭 복사) · 「공개 정보로 직접 확인하기」(유형별 공식 링크) · 요약 텍스트에 점검표 URL·출처 포함 · `BreadcrumbList` JSON-LD.
- `/c/{key}`, `/c/{key}/r/{region}`: `BreadcrumbList` JSON-LD.
- `sitemap.xml` 에 `/report` 추가, 헤더 내비 「리포트」, 푸터에 리포트·`/llms.txt` 링크.

### 13.4 v2 검증 결과 (`checks/v2-check-report.json`)

| 항목 | 결과 |
| --- | --- |
| 라우트 11개(`/`, `/report`, `/check/*` 5개, `/c/places-accommodations`, `/sitemap.xml`, `/llms.txt`, `/robots.txt`) | 모두 200 · `no_key_leak` 전부 true |
| `/report` | `Dataset`·`isBasedOn: https://www.genrank.com/` · `BreadcrumbList` · 항목 순위 15행 · 유형 히트맵 8행 120칸(0% 칸 23) · 서비스 히트맵 6행(0% 칸 29) · 사각지대 카드 8 · 질문 그룹 8 · 요약 복사에 출처·URL·히어로 문장 포함 |
| 점검표 | AI 서비스 6행 비교 · 문의 스크립트 9개 항목 → 첫 항목(비상구) 체크 시 8개로 축소 · 복사문 = 화면 문장 · 요약에 점검표 URL·출처 |
| 모바일 390px | 홈·리포트·점검표 모두 scrollWidth 390 = clientWidth 390 (넘침 0). 리포트 히트맵은 표 내부 가로 스크롤 |
| 콘솔 오류 | 0건 |
| 테스트·빌드 | `npm test` 24/24 통과 · `npm run build` TypeScript 오류 0 |

### 13.5 AI 도구 활용 범위와 직접 설계·검증한 내용

- **AI(코딩 어시스턴트)를 쓴 부분**: 보고서 스크립트·집계 함수·컴포넌트·CSS 의 초안 작성과 리팩터링, 테스트 초안, 문장 다듬기.
- **사람이 정하고 검증한 부분**: 문제 정의(예약 전 안전 빈칸)와 15개 안전 항목·키워드 사전, 공공 기준 매핑, 8개 장소 유형과 GenRank.com 카테고리 연결, 페이지별 판정 규칙(부정 언급 처리·오탐 가드), 모든 실측 수치의 원천(GenRank.com API v2 응답 원문), 외부 공식 링크의 HTTP 200 확인, 라우트·복사·저장·인쇄·모바일 동작의 브라우저 검증.
- **숫자는 재현 가능**: 모든 집계는 `scripts/build-safety-report.mjs` 와 커밋된 `src/data/safety-report.json` 에서 나오며, 스냅샷 무결성 테스트가 합계·분모를 검사한다. 판정이 키워드 기반이라는 한계와 실제 시설 안전을 보증하지 않는다는 점을 화면·README·llms.txt 에 함께 적는다.
