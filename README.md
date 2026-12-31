# 퇴실 전 체크

> **AI가 추천한 글램핑장에서 새벽 2시를 보내 봅니다. 화재감지기가 등록된 곳이면 휴대폰이 울리고, 아니면 끝까지 조용합니다.**
> 아이·부모님과 떠나는 가족이 결제하기 직전에 쓰는 안전 확인 도구입니다. 조용한 밤은 업체에 물어볼 말로 바뀌고, 도착하면 휴대폰으로 진짜 경보음을 듣습니다. 숙소, 식당 등 8가지 장소에는 AI 추천에 빠진 안전 질문 3개를 뽑아 줍니다.

| 첫 화면 | 울리는 밤 | 끝까지 조용한 밤 |
| --- | --- | --- |
| ![휴대폰 첫 화면. 어두운 상자 안에 점 258개가 있고, 점 하나가 한 동이라고 적혀 있다. 아래에 하룻밤 자 보기 버튼과 장소 이름, 숙소 질문이 이어진다](docs/screens/home-390.png) | ![붉은 화면에 2:14와 자라섬 캠핑장 이름, 삐·삐·삐 글자와 일어났어요 버튼이 있는 화면](docs/screens/night-ring-390.png) | ![검은 화면에 끝까지 울리지 않았습니다라고 적히고, 업체에 물어볼 말 받기와 가족에게 이 밤 보내기 버튼이 있는 화면](docs/screens/night-silent-390.png) |

**하룻밤 자 보기** (`/`, `/alarm`, `/camp`, `/night`)

1. 버튼을 누르면 AI 추천 순위에 오른 글램핑장의 한 동이 뽑힙니다. 점을 눌러 직접 고를 수도 있습니다.
2. 화면 전체가 밤이 됩니다. 등록된 감지기가 돌아가는 동이면 3초 뒤 경보가 울리고, 일어나기까지 걸린 시간을 잽니다. 아니면 10초 동안 아무 일도 없습니다.
3. 조용한 밤은 `업체에 물어볼 말 받기`로, 울린 밤은 `도착해서 진짜 소리 듣는 법`으로 이어집니다.
4. `가족에게 이 밤 보내기`를 누르면 같은 밤이 링크로 갑니다. 받는 사람도 눌러 봐야 결과를 압니다.

**두 자료를 겹쳐야 보이는 것** (순위 2026-53주, 등록정보 2026-09-23 기준)

- 등록된 감지기로 울리는 글램핑·카라반 비율: AI가 추천한 13곳은 41%, 전국은 53%. AI가 추천했다고 더 잘 갖춘 것으로 등록돼 있지는 않았습니다. 13곳뿐이라 모든 추천이 그렇다는 뜻은 아닙니다.
- AI가 추천한 글램핑장의 글램핑·카라반 258동 중 105동에서만 울렸습니다. 동마다 울린 곳은 13곳 중 4곳입니다.
- 7곳은 등록된 화재감지기가 0개라 조용했습니다. 0은 적지 않았다는 뜻일 수도 있어, 업체에 보낼 질문으로 바꿉니다.
- 전국으로 넓히면 글램핑·카라반이 있는 등록 야영장 1,406곳 중 674곳만 동마다 울립니다.

| 첫 화면에서 `모두 울리기`를 누른 뒤 | 경보 시험 `/alarm` |
| --- | --- |
| ![휴대폰 첫 화면. 어두운 상자 안의 점 258개 중 일부만 켜지고 258동 중 105동에서만 울렸다고 적혀 있다](docs/screens/home-alarm-390.png) | ![글램핑장마다 한 줄씩 점이 켜지거나 비어 있고, 동마다 울린 곳은 13곳 중 4곳이라고 적힌 화면](docs/screens/alarm-390.png) |

**무엇을 엮었나**

| 자료·기능 | 하는 일 | 코드 |
| --- | --- | --- |
| GenRank.com API v2 `/categories/places-campsites/rankings` | AI가 추천하는 캠핑장 50곳과 순서 | `src/lib/camp-data.ts` |
| 한국관광공사 전국 야영장 등록 현황 4,672곳 | 글램핑·카라반 동수, 화재감지기·소화기 개수 | `src/data/camp-registry.json` |
| 휴대폰 화면·스피커·진동 | 전체 화면의 밤. 등록된 감지기가 돌아가는 동에서만 삐 소리 | `NightStay.tsx`, `AlarmTest.tsx`, `beep.ts` |
| 휴대폰 마이크 | 도착해서 진짜 경보음이 베개 자리까지 오는지 확인. 녹음하지 않음 | `AlarmListen.tsx`, `alarm-test.ts` |
| 업체 답장 | 붙여넣으면 빠진 답을 찾고, 감지기가 있다는 답이면 경보가 울림 | `ReplyCheck.tsx`, `reply-check.ts` |

- **셈법**: 한 동에 감지기를 하나씩 단다고 치고, 동수와 등록 개수 가운데 작은 쪽을 울린 동으로 셉니다. 어느 동에 달렸는지는 자료에 없습니다.
- **마이크 판정**: 2,000~4,500Hz에서 한 음만 또렷하게 0.8초 넘게 이어질 때 경보음으로 봅니다. 낮은 음이 섞인 말소리나 음악은 거릅니다. 안내 방송형 감지기는 잡지 못할 수 있습니다.
- **소리 없이도**: 결과는 글과 빛으로도 나오고, 소리를 끌 수 있으며, 움직임 줄이기 설정을 따릅니다.

## 빠른 실행 방법 (Quick Start)

```bash
git clone https://github.com/ideapt/checkout-safety.git
cd checkout-safety
npm ci                          # Node.js 20.9+ (npm test 는 22.6+)
cp .env.example .env.local      # GENRANK_API_KEY=grk_… 자리에 본인 키 입력 (값은 커밋·문서에 적지 않는다)
npm run dev                     # 개발 서버 http://localhost:3000
npm test                        # 단위 테스트 92/92 통과
npm run build                   # 프로덕션 빌드 (npm run start → http://localhost:3100)
```

- `GENRANK_API_KEY`: GenRank.com API v2 서버 전용 키. `.env.local` 또는 배포 환경변수에만 넣고 저장소·문서에는 값을 적지 않는다. 키가 없으면 예시 구조 프리뷰로 동작한다.
- `.env.example` 환경변수: `GENRANK_API_KEY`, `NEXT_PUBLIC_SITE_URL`, `GENRANK_LANGUAGE`(기본 `ko`) — 자세한 표는 아래 「환경변수」.

## 사용한 GenRank.com API 경로

- **Base URL**: `https://www.genrank.com/api/v2` (`src/lib/genrank.ts`의 `GENRANK_BASE`)
- **인증**: `Authorization: Bearer $GENRANK_API_KEY` — 서버 전용 환경변수만 사용(`import 'server-only'`), 요청은 모두 `GET`, 쿼리에 `language=ko`
- **호출하는 엔드포인트 12개**:

| 메서드 · 경로 | 용도 |
| --- | --- |
| `GET /categories` | 카테고리 목록·검색 (`q`, `limit`) |
| `GET /categories/{key}` | 카테고리 상세·측정 주 |
| `GET /categories/{key}/questions` | 카테고리 질문 목록 (`region_id`, `limit`) |
| `GET /categories/{key}/rankings` | 에디션 순위 (`limit`, `week`) |
| `GET /questions/{slug}/results` | 질문 하나의 AI별 답변 원문 (`region_id`, `week`) |
| `GET /questions/results` | 여러 질문 결과 일괄 (`slugs`, `region_id`) — 리포트 스냅샷 50개씩 |
| `GET /regions` | 지역 목록 |
| `GET /entities/{id}/overview` | 장소 개요 (`region_id`) |
| `GET /entities/search` | 장소 검색 (`q`, `limit`) |
| `GET /runs` | 주별 실행 상태 (`weeks`, `scope`) |
| `GET /models` | AI 패널·가중치 (`scope`) |
| `GET /methodology` | 방법론 버전 |

- **캐시·재요청**: 응답의 `ETag`를 저장해 다음 요청에 `If-None-Match`로 보내고 `304`면 저장본을 재사용한다. TTL은 다음 주 경계(일요일 00:05 KST)까지 최대 6시간, `/runs`만 60초. 메모리+파일 캐시(`.genrank-cache/`, `src/lib/cache.ts`). 429(한도 초과)·503이면 오류 패널 또는 저장된 스냅샷으로 동작한다.
- 엔드포인트별 사용 화면은 아래 「사용한 GenRank.com API v2 경로」 표에 있다.

---

| 1. 갈 곳을 고른다 | 2. 질문 카드가 나온다 | 3. 받은 답을 적는다 |
| --- | --- | --- |
| ![휴대폰 첫 화면. 경보 시험 상자와 밑줄 친 장소 이름 8개 아래 가로 탭이 있고, 첫 탭에 아이와 숙소에 갈 때 물어볼 질문 3개와 GenRank.com 원문 링크, 복사 버튼이 보인다](docs/screens/home-390.png) | ![아이와 숙소 가기 전 물어볼 질문 3개 티켓과 질문 카드·점검·공유·알림·기준 탭](docs/screens/card-390.png) | ![숙소 안전 점검표에서 예와 아니요로 답하는 화면](docs/screens/quick-390.png) |

| 가족 대화방에 보내는 이미지 (`/api/card`) | 데스크톱 첫 화면 (1440px) |
| --- | --- |
| ![아이·부모님과 숙소·식당에 갈 때의 질문 카드 이미지](docs/screens/share-card.png) | ![데스크톱 첫 화면](docs/screens/home-1440.png) |

- 공개 주소: https://checkout-safety.vercel.app · 시연 영상: https://youtu.be/REz70tj8Vtc
- GenRank.com 개발·영상 공모전 2027 **개발 트랙** 출품작 (참가번호 0904)
- 데이터 출처: **GenRank.com** (API v2, 한국어 지수, 주간 측정. 측정 주는 일요일 00:00 KST 시작)
- GenRank.com은 이 서비스의 운영사가 아니며, 이 서비스를 보증하지 않습니다.

---

## AI 추천 캠핑장 × 공공 등록정보 (`/camp`, v7.5)

GenRank.com 캠핑장 순위는 AI가 어디를 추천하는지 알려 주지만, 그곳에 소화기가 몇 개 등록돼 있는지는 알려 주지 않습니다. 공공데이터에는 개수가 있지만 AI가 추천하는 곳인지는 나오지 않습니다. `/camp`는 두 자료를 캠핑장 이름으로 맞춥니다.

| 추천 캠핑장의 등록 개수 | 업체 답장 확인 |
| --- | --- |
| ![AI가 추천한 캠핑장 순위 옆에 등록된 소화기와 화재감지기 개수가 보이는 화면](docs/screens/camp-390.png) | ![붙여넣은 답장을 질문마다 예, 아니요, 분명하지 않음으로 나눈 화면](docs/screens/reply-390.png) |

- **결과** (순위 2026-53주, 등록정보 2026-09-23 기준): 순위 50곳 가운데 이름이 맞은 31곳 중 13곳은 등록된 소화기 개수가 0입니다. 글램핑·카라반이 있는 13곳 중 7곳은 화재감지기 개수가 0입니다. 전국 등록 야영장은 4,672곳 중 2,171곳이 소화기 개수 0입니다.
- **0의 뜻**: 원자료는 ‘없음’과 ‘적지 않음’을 나누지 않습니다. 그래서 위험하다고 쓰지 않고, 등록된 숫자에 맞춰 달라지는 질문 3개로 바꿉니다.
- **순위**: `GET /categories/places-campsites/rankings?limit=50`을 서버에서 읽습니다. 키가 없거나 요청이 실패하면 공개 순위 페이지에서 옮긴 [`camp-ranking-saved.json`](src/data/camp-ranking-saved.json)을 측정 주와 함께 보여 줍니다.
- **등록정보**: [한국관광공사 전국 야영장 등록 현황](https://www.data.go.kr/data/15037499/fileData.do)(공공데이터포털, 이용허락범위 제한 없음, 반기 갱신). `node scripts/build-camp-registry.mjs <csv> <기준일>`이 쓰는 열만 남겨 [`camp-registry.json`](src/data/camp-registry.json)을 만듭니다.
- **이름 맞추기** ([`camp-safety.ts`](src/lib/camp-safety.ts)): 띄어쓰기, 앞에 붙은 시·군·구나 국립공원 이름, ‘캠핑장’ 같은 말만 다를 때 같은 곳으로 봅니다. 후보가 둘 이상이면 고르지 않습니다. 화면에는 맞춘 등록 이름을 늘 함께 적고, 맞추지 못한 곳도 따로 보여 줍니다.
- **조건**: 지역, 글램핑·카라반 여부로 좁히거나 전국 등록 야영장에서 이름으로 찾습니다.

**업체 답장 확인** ([`reply-check.ts`](src/lib/reply-check.ts)): `/camp`의 캠핑장 화면과 `/card`의 `점검·공유` 탭에 답장을 붙여넣으면 질문마다 `예라고 답함`, `아니요라고 답함`, `일부만 답함`, `답이 분명하지 않음`, `답이 없음`으로 나눕니다. 근거가 된 문장을 따옴표로 보여 주고, 빠진 것만 다시 물을 글로 만듭니다. “네, 다 있습니다”처럼 무엇이 있는지 적지 않은 답은 답으로 세지 않습니다. 글은 브라우저 밖으로 나가지 않으며, 안전하다고 판정하지 않습니다.

---

## 경로별 메타데이터

화면 라우트 14개가 각자 `generateMetadata`에서 `title`, `description`, `alternates.canonical`, `openGraph.images`, `twitter`를 만듭니다. 제목 뒤에는 `· 퇴실 전 체크`가 붙고, 공유 이미지는 `/api/og`가 그 화면의 제목과 수치로 1200×630 PNG를 그립니다([`src/lib/og.ts`](src/lib/og.ts)).

| 경로 | 코드 | `title` 예시 | `description`에 들어가는 것 | `openGraph.images` |
| --- | --- | --- | --- | --- |
| `/` | [`page.tsx`](src/app/page.tsx) | 퇴실 전 체크 — AI 추천에 빠진 안전·위생·대피를 예약 전에 확인 | 대상, 대조 기준, 답변 수와 언급 수 | `k=home`, 비상구 언급률 |
| `/card` | [`card/page.tsx`](src/app/card/page.tsx) | 아이와 숙소 가기 전 물어볼 질문 3개 | 고른 질문의 항목 이름과 답변 수 | `k=card`, 언급이 가장 적은 항목 |
| `/quick/[type]` | [`quick/[type]/page.tsx`](src/app/quick/%5Btype%5D/page.tsx) | 숙소 안전 점검표 | 그 유형에서 확인할 항목 수와 쓰는 법 | `k=quick`, 그 유형의 수치 |
| `/check/[slug]` | [`check/[slug]/page.tsx`](src/app/check/%5Bslug%5D/page.tsx) | 애견 동반 숙소 추천해 줘 — 퇴실 전 점검표 | 빠진 항목 수와 측정 주 | `k=check`, 빠진 항목 수 |
| `/c/[key]` | [`c/[key]/page.tsx`](src/app/c/%5Bkey%5D/page.tsx) | 식당 AI 추천에 빠진 안전·위생 항목 | 유형 이름과 측정 주 | `k=category`, 질문별 확인 필요 수 |
| `/c/[key]/r/[region]` | [`c/[key]/r/[region]/page.tsx`](src/app/c/%5Bkey%5D/r/%5Bregion%5D/page.tsx) | 부산광역시 식당 AI 추천에 빠진 안전 항목 | 지역, 유형, 측정 주. 지역 질문이 0건이면 전국 질문이라고 밝힘 | `k=category`, 지역 이름 |
| `/p/[slug]` | [`p/[slug]/page.tsx`](src/app/p/%5Bslug%5D/page.tsx) | {장소 이름} — AI 추천 답변에서 빠진 안전 항목 | 그 장소가 나온 답변에서 빠진 항목 수 | `k=place`, 장소 이름 |
| `/r/[region]` | [`r/[region]/page.tsx`](src/app/r/%5Bregion%5D/page.tsx) | 서울특별시 지역 AI 추천 안전 점검 | 지역 이름 | `k=region`, 연결된 유형 수 |
| `/search` | [`search/page.tsx`](src/app/search/page.tsx) | “호텔” 검색 | 찾을 수 있는 것 | `k=search`, 검색어 |
| `/report` | [`report/page.tsx`](src/app/report/page.tsx) | AI 안전 사각지대 리포트 — AI 답변 468건 중 ‘비상구’를 언급한 답변 0건 | 측정 주, 질문·답변 수, 언급률 | `k=report`, 언급률 |
| `/alarm` | [`alarm/page.tsx`](src/app/alarm/page.tsx) | AI 추천 글램핑장 13곳, 등록된 감지기로 경보를 울려 보니 | 동수와 울린 동수, 조용했던 곳의 수 | `k=alarm`, 울린 동 / 전체 동 |
| `/night` | [`night/page.tsx`](src/app/night/page.tsx) | 자라섬 캠핑장에서 새벽 2시, 경보가 울릴까요? | 하룻밤 자 보기 설명. 결과는 미리 적지 않음 | `k=night`, 2:14(밤 색 카드) |
| `/camp` | [`camp/page.tsx`](src/app/camp/page.tsx) | AI가 추천한 캠핑장, 등록된 소화기는 몇 개? | 이름이 맞은 곳과 소화기 개수가 0인 곳의 수. 한 곳을 고르면 그 캠핑장의 등록 개수 | `k=camp`, 소화기 개수가 0인 곳 / 맞은 곳 |
| `/guide` | [`guide/page.tsx`](src/app/guide/page.tsx) | 사용 설명서 | 사용 순서 세 단계 | `k=guide` |

- `next.config.ts`의 `htmlLimitedBots: /.*/`로 메타데이터를 항상 첫 HTML의 `<head>`에 넣습니다. API 응답이 늦어도 `<body>` 뒤로 밀리지 않습니다.
- `sitemap.xml`은 [`src/app/sitemap.ts`](src/app/sitemap.ts), `robots.txt`는 [`src/app/robots.ts`](src/app/robots.ts)에 있습니다.

---

## 디자인 시스템 · 화면 구성 및 반응형 검증

`src/app/globals.css`의 최종 값과 프로덕션 빌드에서 측정한 결과입니다.

### 1) 화면 5장 — 실제로 그려지는 것

| 그림 (`docs/screens/`) | 화면 | 렌더 결과 한 줄 설명 |
| --- | --- | --- |
| `home-390.png` | 홈 390px (v7.6) | 크림 바탕 위 큰 제목 “어디 가세요?”, 먹색 상자 안의 점과 `경보 울려 보기` 버튼, 밑줄 친 장소 이름 8개(네 개씩 두 줄), 가로 탭 3개. 열려 있는 첫 탭의 티켓에 “아이와 숙소 가기 전, 물어볼 3가지”와 질문 문장 3개가 보이고, 질문마다 `어린이 안전 언급 16/48건`과 `GenRank.com 원문 ↗`이 한 줄에 붙는다. 그 아래 주황 `이 질문 3개 복사` 버튼 |
| `card-390.png` | 질문 카드 390px (v7.4) | 동행(`아이`·`부모님`) 버튼과 밑줄 친 장소 이름(고른 곳만 먹색 라벨), 가로 탭 3개. 첫 탭에 “아이와 숙소 가기 전” 티켓. 질문마다 왼쪽 주황 숫자 `16/48`·`0/48`, 오른쪽 항목과 이유, 질문 문장, `GenRank.com 원문 ↗`. 맨 아래 점선 절취선 |
| `quick-390.png` | 빠른 점검표 390px (v7.4) | “숙소 안전 점검” 제목 아래 가로 스크롤 장소 칩, 항목마다 주황 24px 아이콘과 굵은 질문, `‘비상구’ 언급 AI 0/48` 배지와 `GenRank.com 원문 ↗`, `예`·`아니요` 버튼. ‘아니요’를 누르면 얇은 1px 테두리 상자에 `대신 할 일` 라벨 뱃지와 대처법이 나온다. 화면 아래 고정된 62px 주황 버튼 |
| `share-card.png` | 가족 대화방 공유 이미지 (`/api/card`, 1080×1350) | 주황 `#C2410C` 바탕 위 크림 티켓 한 장 — “아이·부모님과 숙소·식당 가기 전” 제목, 질문 3줄(숫자 `16/48`·`35/168`·`0/168` 주황 + 질문 문장, 이유는 `아이 동반 시 먼저 확인`·`언급이 적은 항목`), 아래 점선 절취선과 `숫자: 굵게 적은 항목이 나온 AI 답변 수`·“출처: GenRank.com · 2026-53주 측정 · 퇴실 전 체크” |
| `home-1440.png` | 홈 1440px (v7.6) | 콘텐츠 860px 고정 가운데 정렬. 경보 시험 상자와 버튼이 위에 놓이고, 장소 이름 8개가 한 줄, 첫 탭의 티켓은 절취선이 세로로 선다(왼쪽 질문 3개와 복사 버튼, 오른쪽 `아이`/`부모님`/`둘 다`) |

### 2) 색 팔레트 — `src/app/globals.css` 최종값

`:root`의 v5 토큰을 파일 끝의 v7 블록이 덮어쓴 **최종 렌더 값**입니다. 대비는 WCAG 2.1 상대휘도 공식으로 계산했습니다.

| 토큰 | HEX | 쓰는 곳 | 명도 대비 |
| --- | --- | --- | --- |
| `--paper` | `#FAF4E8` | 캔버스(종이) 바탕 · 절취선 반원 홈 | 기준 바탕 |
| 티켓 표면 | `#FFFDF7` | 티켓·카드·입력칸 표면 | 그 위 잉크 `#1C1917` 17.19:1 |
| `--paper-sunken` | `#EFE5D2` | 막대 트랙·접힌 영역 | 그 위 잉크 14.00:1 |
| `--ink` | `#1C1917` | 제목·본문·1.5px 먹선 | 바탕 대비 15.96:1 |
| `--ink-2` | `#57514A` | 보조 설명 | 바탕 대비 7.15:1 |
| `--ink-3` | `#6B655D` | 캡션·메타·측정 주 | 바탕 대비 5.26:1 (티켓 표면 5.66:1) |
| `--accent` = `--accent-lo` | `#C2410C` | 버튼·수치·원문 링크·강조 글자 | 바탕 대비 4.73:1 (티켓 표면 5.09:1) |
| `--accent-soft` | `#FFEDD8` | 언급 배지·강조 바탕 | 그 위 `#C2410C` 글자 4.53:1 |
| `--forest` | `#047857` | ‘예’ 체크·‘언급됨’·30%↑ 막대 | 바탕 대비 5.01:1 (흰 글자 5.48:1) |
| `--forest-soft` | `#ECFDF5` | ‘예’ 선택 바탕·30% 미만 칸 | 그 위 `#047857` 글자 5.21:1 |
| `--rule` / `--rule-strong` | `#EFE9E1` / `#E3DCD1` | 줄·칸 구분선(비텍스트) | — |
| `--accent-hi` | `#F97316` | 막대 채움(비텍스트)에만 | — |

- 글자에 쓰는 모든 색 쌍이 WCAG AA(4.5:1) 이상입니다. v7.1에서 주황 글자를 `#EA580C` → `#C2410C`로 낮춰 바탕 대비 4.5:1을 넘겼고(주석 `globals.css` v7 `:root`), 리포트 히트맵의 흰 글자 칸도 `#C2410C` 바탕(5.18:1)으로 고쳤습니다.
- 그림자 카드·둥근 큰 모서리는 v7에서 걷어냈습니다(`--shadow-card: none`, 티켓·버튼 라운드 3px). 칸은 1.5px 먹선(`--line: 1.5px solid var(--ink)`)으로만 나눕니다.

### 3) 글꼴·타이포그래피·간격

- **글꼴**: `Pretendard Variable` 한 벌을 셀프 호스팅합니다(`/fonts/PretendardVariable.woff2`, 가변 굵기 45–920, `font-display: swap`). `--sans`·`--serif` 두 토큰 모두 같은 `Pretendard Variable → system-ui → Apple SD Gothic Neo → Malgun Gothic` 스택으로 렌더됩니다. `Noto Serif KR`(400/600/700) 파일도 저장소에 있으나 v5 이후 화면 토큰에서 쓰지 않습니다(외부 폰트 요청 0회).
- **본문**: 16px / 줄 높이 1.65 / 자간 -0.006em / `word-break: keep-all`(한글 단어 중간 줄바꿈 방지) / `-webkit-font-smoothing: antialiased`.
- **위계(v7 값)**: 홈 제목 `clamp(40px, 12vw, 52px)`(390px) → `64px`(1440px), 굵기 900, 줄 높이 1.06, 자간 -0.04em · 티켓 제목 24px/900(홈 티켓 20px) · 티켓 숫자 42px/800(모바일 35px, `tabular-nums`) · 질문 문장 18px/700(모바일 17px) · 점검표 질문 `1.28em`/800 · 본문 14–16px · 출처·캡션 11.5–13px.
- **터치 목표**: 홈 티켓 선택 버튼 48px, 장소 선택 46–48px, 점검표 주황 버튼 62px, 알림 입력 44px 높이 이상. 키보드 `:focus-visible`는 2px `#C2410C` 테두리(offset 2px)입니다.
- **안전 여백**: v6 `@supports (padding: max(0px))`로 좌우 `env(safe-area-inset-left/right)`를 `max()` 패딩에 합칩니다.

### 4) 먹선 표 · 절취선 티켓 레이아웃 규칙

- **하룻밤 자 보기(v7.7)**: 전체 화면이 `#110F0E`로 어두워지고, 울리면 `#7A2A0A`로 바뀝니다. 시계 84px/200(높이 700px 이하는 60px), 울리는 글자 46px/800, 결과 문장 30px/800, 버튼 56px. 색이 바뀔 때 글과 소리, 진동이 함께 바뀌며 깜빡이지 않습니다. `<dialog>`라 Esc로 닫히고 초점이 안에 머뭅니다(`.night-*`).
- **경보 시험(v7.6)**: 크림색 화면에서 이 상자만 먹색 `#1C1917`입니다. 모두 잠든 밤에 경보가 울리는지를 묻는 자리이기 때문입니다. 점 하나가 글램핑·카라반 한 동이고, 켜진 점은 `#FFB45C`, 조용한 점은 테두리만 남습니다. 색을 구별하지 못해도 채움과 빈 원으로 나뉩니다. 첫 화면은 점 6px로 모든 캠핑장을 이어 붙이고, `/alarm`은 점 9px(768px부터 11px)로 캠핑장마다 줄을 나눕니다(`.alarm-*`).
- **장소 고르기(홈·설명서)**: 상자 없이 18px 굵은 이름에 2px 주황 밑줄. 누르는 높이 44px. 휴대폰은 네 개씩 두 줄, 넓은 화면은 한 줄(`.place-picker-links`).
- **장소마다 빠진 항목(홈 `AI 사각지대` 탭)**: 빠진 비율이 높은 장소부터 적는 목록. 첫 줄만 24px로 크게 쓰고, 줄마다 빠진 항목의 이름과 `11개 중 6개`, 원문 링크를 붙인다(`.place-gaps`).
- **강조**: 두꺼운 색 띠 대신 얇은 1px 전체 테두리와 라벨 뱃지(`.label-badge`).
- **티켓**: 표면 `#FFFDF7` · 테두리 1.5px `#1C1917` · 라운드 3px. 절취선은 ‘업체에 떼어 보내는 질문 카드’에만 씁니다: `border-top: 2px dashed #1C1917` + 양끝에 `::before/::after` 11×20px 반원 홈(테두리는 먹선, 안쪽은 `#FAF4E8`로 파냄). 768px 이상에서 홈 티켓은 `grid-template-columns: minmax(0,1fr) 210px`로 바뀌어 같은 절취선이 왼쪽 테두리의 세로 점선이 됩니다.
- **질문 카드 행(`/card`)**: `82px + 1fr`(모바일) / `92px + 1fr`(데스크톱) 그리드. 왼쪽 `16/48` 숫자(42px/800 주황), 오른쪽 13px 항목·이유 → 18px/700 질문 → 12px `GenRank.com 원문 ↗`.
- **빠른 점검표(`/quick/{type}`)**: 언급이 가장 적은 상위 3개를 먼저 열고 나머지는 버튼으로 펼침. 항목마다 질문 1.28em → 언급 배지와 원문 링크 → `예`/`아니요` 버튼 → ‘아니요’일 때 1px 테두리 상자와 `대신 할 일` 뱃지.
- **리포트(`/report`) 히트맵**: 8×15·6×15 표. 0% `#C2410C`(흰 글자) · 5% 미만 `#FFEDD8` · 15% 미만 `#EFE5D2` · 30% 미만 `#ECFDF5` · 30% 이상 `#047857`. 좁은 화면에서는 표 내부만 가로 스크롤되고 문서는 넘치지 않습니다.
- **아이콘**: 외부 아이콘 폰트 없이 직접 그린 24px 선 SVG 16종(`src/components/Icons.tsx`).

### 5) 반응형 기준점과 검증 결과: 360 / 390 / 768 / 1440px (v7.7 · 프로덕션 빌드 · 2027-01-01)

`npm run build && npm run start` 로 띄운 서버를 Chromium(360×800 · 390×844 · 768×1024 · 1440×900)으로 열어 8개 화면 `/` · `/card` · `/quick/stay` · `/report` · `/guide` · `/check/{slug}` · `/search` · `/c/{key}` 을 측정했습니다. 기준점은 `globals.css` 끝의 v7.4 블록에 `@media (max-width: 360px)`, `(max-width: 390px)`, `(min-width: 768px)`, `(min-width: 1440px)`로 적혀 있습니다.

| 폭 | `.wrap` 좌우 여백 | 그 폭의 레이아웃 | 가로 넘침 (`scrollWidth − clientWidth`) |
| --- | --- | --- | --- |
| **360px** | 14px + safe-area | 질문 글자 17→16px, 티켓 안쪽 여백 13px. 경보 시험, 장소 이름, 탭, 질문 두 개가 800px 첫 화면에 들어옴 | 8개 화면 모두 **0px** |
| **390px** | 18px + safe-area | 장소 이름 두 줄, 탭, 경보 시험, 질문 3개(843px에서 끝)가 844px 첫 화면에 들어옴 | 8개 화면 모두 **0px** |
| **768px** | 28px + safe-area | 홈 티켓 절취선 세로, 장소별 목록이 이름·빠진 항목·숫자 한 줄, 알림 폼 한 줄 | 8개 화면 모두 **0px** |
| **1440px** | 28px · 콘텐츠 1120px(홈 860px 고정) | 홈 제목 64px, 질문 글자 19px, 티켓 가로 배치 | 8개 화면 모두 **0px** |

- `/alarm`, `/night`와 `/camp`의 순위, 한 곳, 이름 찾기 화면도 네 폭에서 가로 넘침 0px입니다.
- 측정 중 콘솔 오류 0건.
- 접근성: 같은 8개 화면을 axe(WCAG 2 A·AA, 2.2 AA) 자동 검사로 확인해 위반 0건. 수치에는 항목 이름, 링크에는 “GenRank.com … 원문 보기” 이름을 붙이고 `:focus-visible`은 2px 주황 테두리입니다.
- 실제 휴대폰 기기에서의 현장 확인은 하지 않았습니다.

### 6) 가로 탭 — 모바일 세로 스크롤 줄이기 (v7.3)

홈과 질문 카드는 자주 보는 것을 첫 탭에 열어 두고, 나머지를 가로 탭으로 나눴습니다. v7.2에서 390px 기준 1,964px이던 홈의 세로 길이가 경보 시험을 넣고도 1,539px입니다. 장소 이름(홈)과 동행·장소 선택(/card)은 탭 위에 둡니다.

| 화면 | 탭 (기본 탭 굵게) | 안에 들어간 것 |
| --- | --- | --- |
| 홈 `/` | **안전 질문** · AI 사각지대 · 알림·기준 | **안전 질문**: 아이와 숙소에 갈 때 물어볼 질문 3개, 수치, 원문 링크, 복사 버튼, 최근 점검 이어 보기 · AI 사각지대: 실측 막대 3줄, 장소마다 빠진 항목 목록, 주간 배지, `/report` 링크 · 알림·기준: 출발 전날 알림(.ics), 원문 링크 줄, 질문·지역별 찾기, 공공 기준, `/guide` 링크 |
| 질문 카드 `/card` | **질문 카드** · 점검·공유 · 알림·기준 | **질문 카드**: 질문 3줄 티켓 + `업체에 보낼 글 복사` + `가족에게 이미지로 보내기` · 점검·공유: 동행/장소 별 점검표 링크 + `장소마다 AI가 빠뜨리는 것이 다릅니다` 빈칸 비교 + `/report` 링크 · 알림·기준: 출발 전날 알림(.ics) + 주간 배지 + 측정 주·출처 + 판별 한계 |

| 세로 길이 (CSS px, v7.7) | 360px | 390px | 768px | 1440px |
| --- | --- | --- | --- | --- |
| 홈 `/` | 1,528 | 1,539 | 1,240 | 1,196 |
| `/alarm` | 3,442 | 3,392 | 2,978 | 2,918 |
| `/night?camp=…` | 1,370 | 1,372 | 1,141 | 1,081 |
| `/camp` | 2,579 | 2,435 | 1,953 | 1,893 |
| `/card?t=stay&w=kid` | 1,655 | 1,657 | 1,447 | 1,387 |
| `/quick/stay` | 3,057 | 2,969 | 2,574 | 2,502 |

- **접근성**(`src/components/Tabs.tsx`): `role="tablist"` / `role="tab"` / `role="tabpanel"`, `aria-selected`, `aria-controls`·`aria-labelledby`, 활성 탭만 `tabIndex=0`, ← → Home End 키로 탭 이동과 포커스, `:focus-visible` 2px 주황 테두리, 탭 버튼 높이 56–58px. `checks/v73_tabs_a11y.json`에서 홈 ArrowRight→‘AI 사각지대’, End→‘알림·기준’, Home→‘안전 질문’과 `/card`에서 선택을 바꿔도 첫 탭으로 돌아오는 것을 확인했습니다.
- **첫 HTML**: 모든 탭의 내용이 서버가 보낸 HTML에 들어 있고, 비활성 패널만 `hidden`입니다. 첫 탭은 열린 상태로 오며 질문 문장, 수치, 원문 링크가 자바스크립트 없이 보입니다.

### 수치 옆 GenRank.com 원문 링크 (v7.2)

모든 수치·항목 줄 바로 옆에 그 수치를 만든 GenRank.com 페이지 링크가 붙습니다.

| 화면 | 수치·항목 줄 | 링크 글자 | 링크가 가는 곳 |
| --- | --- | --- | --- |
| 홈 `AI 사각지대` 탭의 장소별 목록 | `숙소 11개 중 6개` | `원문 ↗` | 그 장소 유형 카테고리 `https://www.genrank.com/ko-kr/c/{categoryKey}` (예: `/c/places-accommodations`) |
| 홈 사각지대 막대 3줄 | 비상구 0.0% · 위생 9.6% · 주차 9.6% | `GenRank 원문 ↗` | 그 항목을 가장 많이 빠뜨린 질문 `/ko-kr/q/{slug}` |
| 홈 첫 탭의 질문 3개 · `/card` 질문 3개 | `어린이 안전 언급 16/48건`, `16/48` | `GenRank.com 원문 ↗` | 고른 장소 중 그 항목을 가장 많이 빠뜨린 실제 질문 `/ko-kr/q/{slug}` (없으면 그 장소 유형 카테고리) |
| `/quick/{type}` 항목 카드 61개 | `‘비상구’ 언급 AI 0/48` 배지 옆 | `GenRank.com 원문 ↗` | 그 장소 유형·항목의 대표 질문 `/ko-kr/q/{slug}` |
| `/check/{slug}` 항목 행 | 상태 배지(`미언급` 등) 옆 | `GenRank.com 원문 ↗` | 그 질문 원문 `/ko-kr/q/{slug}` (펼침 안에 질문·카테고리 원문 추가) |
| `/report` 01 항목 순위 15줄 | 비율(`0.0%`–`47.8%`) 아래 | `GenRank 원문 ↗` | 그 항목의 대표 질문 `/ko-kr/q/{slug}` |
| `/report` 02·04·05 | 유형 행·사각지대 카드·질문별 표 | `원문 ↗` · `GenRank.com ↗` | 유형 카테고리 `/c/{key}` · 질문 `/q/{slug}` (v6부터) |

- 링크 주소의 원천: `src/data/safety-report.json`의 `byPlaceType[].topicExamples`(장소 유형 8 × 안전 항목 61쌍 전부). 각 값은 **그 항목을 말하지 않은 답변이 가장 많은 질문**(동률이면 먼저 만난 질문)을 빌드 스크립트가 캐시 원문에서 계산한 것이며, `tests/v72.test.ts`가 61쌍 모두 그 유형의 실제 질문 슬러그인지 검사합니다.
- 주소 규칙은 [`src/lib/genrank-links.ts`](src/lib/genrank-links.ts)에 모았고, 링크는 모두 새 탭(`target="_blank" rel="noopener noreferrer"`)으로 열립니다.

---

## 실제 결과 예시: 아이와 숙소에 갈 때

`/card?t=stay&w=kid` 화면이 내놓는 결과입니다. GenRank.com 측정 주 2026-12-27(2026-53주), 숙소 질문 8개에 대한 AI 답변 48건에서 셌습니다.

| 답변에서 센 항목 | 단어가 나온 답변 | 업체에 보낼 질문 | 뽑힌 이유 |
| --- | --- | --- | --- |
| 어린이 안전 | 16/48 | 창문과 난간에 아이가 떨어지지 않게 막는 장치가 있나요? | 아이 동반 시 먼저 확인 |
| 비상구·피난로 | 0/48 | 비상구가 있고, 나가는 길이 막혀 있지 않나요? | 언급이 적은 항목 |
| 소화기·화재경보 | 0/48 | 가까운 곳에 소화기와 화재경보기가 있나요? | 언급이 적은 항목 |

숫자는 항목별 단어 목록([`src/lib/safety-gap.ts`](src/lib/safety-gap.ts))이 나온 답변 수입니다. 질문은 그 항목에서 꼭 확인할 것을 하나 고른 것입니다. 예를 들어 어린이 안전 16건에는 "키즈", "어린이", "난간" 같은 단어가 나온 답변이 모두 들어가며, 추락 방지를 말한 답변이 16건이라는 뜻은 아닙니다.

숫자는 화면이 열릴 때 [`src/data/safety-report.json`](src/data/safety-report.json)에서 계산합니다. 이 표가 스냅샷과 달라지면 [`tests/v7.test.ts`](tests/v7.test.ts)의 "README 결과 예시" 테스트가 실패합니다. 원문은 [GenRank.com 숙소 카테고리](https://www.genrank.com/ko-kr/c/places-accommodations)에서 볼 수 있습니다.

질문을 고르는 규칙은 [`src/lib/question-card.ts`](src/lib/question-card.ts)에 있습니다.

1. 함께 가는 사람에게 필요한 항목을 하나씩 넣습니다. 아이는 어린이 안전·물놀이·알레르기, 부모님은 접근성·응급 장비 순서입니다. 헬스·병원·반려동물 시설처럼 아이 전용 항목이 없는 곳에서는 화면에 그렇게 알립니다.
2. 남은 자리는 고른 장소에서 AI 답변이 적게 말한 안전 항목 순서로 채웁니다. 편의에 가까운 주차와 반려동물 규정은 뺍니다.

## 5초 요약

1. **누가 언제 쓰나**: 아이나 부모님과 떠나는 가족이 결제 버튼을 누르기 직전에 씁니다. 로그인은 없습니다.
2. **무엇이 다른가**: AI가 추천한 글램핑장에 경보를 울려 봅니다. 순위를 다시 보여 주지 않고, AI 답변이 **말하지 않은** 안전 항목을 찾아 업체에 보낼 질문으로 바꿉니다. AI 답변 468건 가운데 비상구를 말한 답변은 0건입니다. AI가 추천한 캠핑장은 한국관광공사 등록정보와 맞춰 소화기가 몇 개 등록됐는지 보여 줍니다(`/camp`).
3. **다음 행동**: 받은 답장을 붙여넣으면 빠진 답을 찾아 다시 물을 글을 만듭니다. 질문 카드를 글이나 이미지로 보내고, 답을 점검표에 적고, 출발 전날 저녁 8시 알림(`.ics`)을 받습니다. 하던 점검은 첫 화면에서 이어집니다.
4. **다시 올 이유**: GenRank.com 측정은 매주 바뀝니다. 스냅샷을 새 주로 갱신하면 앞 주를 `safety-report.prev.json`으로 남기고, 달라진 항목을 화면에 적습니다. 지금은 첫 주라 비교할 앞 주가 없습니다.
5. **원문 확인**: 모든 수치·항목 줄 바로 옆에 그 수치를 만든 GenRank.com 질문(또는 장소 유형 카테고리)의 원문 링크가 붙습니다(v7.2 — 위 「수치 옆 GenRank.com 원문 링크」 표). 주소 규칙은 [`src/lib/genrank-links.ts`](src/lib/genrank-links.ts)에 모았습니다.
6. **검색 노출**: 화면 라우트 14개가 `generateMetadata`로 고유한 제목·설명·공유 이미지를 갖습니다. 위 「경로별 메타데이터」 표에 정리했습니다.

### v7에서 바뀐 것

| 항목 | 바뀐 것 | 코드 |
| --- | --- | --- |
| 예약 전 질문 카드 | 누구와, 어디(두 곳까지) 가는지 고르면 질문 3개. 조합은 108가지 | `src/app/card`, `src/lib/question-card.ts` |
| 이미지 공유 | 1080×1350 PNG. 주소에는 장소와 사람만 받고 수치는 서버가 다시 계산 | `src/app/api/card/route.tsx` |
| 장소별 빈칸 비교 | 장소마다 AI가 한 번도 말하지 않은 항목 수 (숙소 11개 중 6개, 식당 7개 중 2개) | `silentTopics()` |
| 디자인 | 그림자 카드 대신 먹선 표와 절취선 티켓. 360·390·768·1440px 기준과 이유를 주석에 적음 | `src/app/globals.css` v7 블록 |
| 지난주 비교 | 앞 주 집계가 있을 때만 달라진 항목을 표시 | `src/lib/week-change.ts` |
| API 한도 초과 | 첫 화면과 저장된 질문의 점검표가 오류 화면 대신 저장된 집계로 동작 | `src/app/page.tsx`, `src/components/SavedCheck.tsx` |

### v7.7에서 바뀐 것

| 항목 | 바뀐 것 | 코드 |
| --- | --- | --- |
| 하룻밤 자 보기 | 글램핑장 한 동에서 새벽 2시를 보내는 전체 화면. 울리면 일어난 시간을 재고, 조용하면 물어볼 말로 이어짐 | `NightStay.tsx`, `NightStart.tsx`, `alarm-test.ts`(`drawUnit`, `unitRings`) |
| 가족에게 보내기 | 같은 밤을 여는 주소와 밤 색 공유 이미지. 결과는 미리 알려 주지 않음 | `src/app/night`, `og.ts`, `api/og` |
| 추천과 전국 비교 | AI 추천 13곳과 전국 등록 야영장의 울리는 비율을 나란히 | `alarm/page.tsx`, `nationwideAlarm` |

### v7.6에서 바뀐 것

| 항목 | 바뀐 것 | 코드 |
| --- | --- | --- |
| 경보 시험 | 첫 화면과 `/alarm`에서 AI 추천 글램핑장에 경보를 울림. 등록된 감지기가 있는 동만 켜지고 소리가 남 | `AlarmTest.tsx`, `alarm-test.ts` |
| 진짜 경보음 듣기 | 베개 자리에 둔 휴대폰이 감지기 시험음을 듣고 들리는지 알려 줌 | `AlarmListen.tsx`, `next.config.ts`(마이크를 이 사이트에만 허용) |
| 답장과 연결 | 감지기가 있다는 답장을 붙여넣으면 경보가 울림 | `ReplyCheck.tsx` |

### v7.5에서 바뀐 것

| 항목 | 바뀐 것 | 코드 |
| --- | --- | --- |
| 공공데이터 결합 | AI 추천 캠핑장마다 등록된 소화기·화재감지기 개수와 물어볼 말 | `src/app/camp`, `camp-safety.ts`, `camp-data.ts` |
| 답장 확인 | 업체 답장을 질문마다 나누고, 빠진 것만 다시 물을 글로 | `ReplyCheck.tsx`, `reply-check.ts` |
| 연결 | 홈, `/quick/camping`, `/c/places-campsites`, `/p/[slug]`(캠핑장)에서 `/camp`로 | `CampRegistry.tsx` |

### v7.4에서 바뀐 것

| 항목 | 바뀐 것 | 코드 |
| --- | --- | --- |
| 첫 화면 | 고르기 전에 `아이 · 숙소` 질문 문장 3개와 수치, 원문 링크, 복사 버튼이 보임 | `HomeTicket.tsx`, `CopyAskButton.tsx` |
| 장소 고르기 | 숫자가 든 4×2 칸을 밑줄 친 이름으로 교체. 빠진 항목은 이름을 적은 목록으로 `AI 사각지대` 탭에 | `PlacePicker.tsx`(`PlaceGapList`) |
| 강조 | 왼쪽 주황 세로 띠를 없애고 1px 전체 테두리와 라벨 뱃지로 통일 | `globals.css` v7.4 블록, `QuickCheck.tsx` |
| 빈 결과 | `EmptyState` 화면과 조건별 문구. 순위 0건을 “불러오지 못했다”고 적던 것과 답변 0건을 “0개 미언급”으로 적던 것을 바로잡음 | `EmptyState.tsx`, `empty-state.ts` |
| 메타데이터 | 라우트 11개 모두 `generateMetadata`. API가 늦어도 첫 HTML의 `<head>`에 들어가도록 설정 | `src/app/**/page.tsx`, `next.config.ts` |

### v7.1 · v7.2 · v7.3에서 바뀐 것

| 항목 | 바뀐 것 | 코드 |
| --- | --- | --- |
| **v7.1** 숫자 표현 | “아이 추락 방지 48건 중 16건”→숫자 옆에 실제로 센 항목 이름(`어린이 안전 16/48`)을 적도록 고침. “가장 적게”는 주차 제외 때문에 틀릴 수 있어 “적게 말함”으로, 1월 3일 이후 틀리는 날짜 문구 삭제 | `question-card.ts`, `QuestionTicket`, `QuickCheck`, `api/card` |
| **v7.1** 접근성 | 주황 글자·리포트 표 명도 대비 상승, 키보드 이동, 작은 링크 크기, 카카오톡 안에서 이미지 저장이 막힐 때 길게 눌러 저장 안내 | `globals.css`, `CardActions.tsx` |
| **v7.2** 데이터 옆 원문 링크 | 홈 장소 8칸·사각지대 막대·질문 티켓·`/card` 질문·`/quick/{type}` 항목 61개·`/check` 항목 행·`/report` 항목 순위 15줄 바로 옆에 그 수치의 원문 링크. 스냅샷에 `topicExamples`(61쌍, 항목을 가장 많이 빠뜨린 실제 질문) 추가 | `safety-report.ts`, `question-card.ts`, `quick-check.ts`, `ui.tsx(RowSource)`, `PlacePicker`, `HomeTicket`, `QuestionTicket`, `QuickCheck`, `check/[slug]`, `report` |
| **v7.2** README | 맨 위에 「디자인 시스템 · 화면 구성 및 반응형 검증」 절(실제 HEX 팔레트·대비·폰트·레이아웃 규칙·360/390/768/1440 측정표·그림 5장 설명), 「AI 도구 활용 범위」 테스트 수 정정(61/61)과 v7.1·v7.2 행 추가 | `README.md`, `tests/v72.test.ts` |
| **v7.3** 윤문체·개조식 문구 | 어색한 번역투 종결을 윤문체와 개조식(`항목: 설명`, ` · ` 구분, 명사형 종결)으로 다듬음 — `숫자는 AI가 한 번도 말하지 않은 안전 항목 수입니다.`→`숫자: AI 답변에서 한 번도 언급되지 않은 안전 항목 수`, `답하다 멈춰도 여기서 이어집니다. 이 브라우저에만 저장됩니다.`→`이 브라우저에만 저장 · 언제든 이어서 점검`, `지난주와 달라진 항목:`→`지난주 대비 변동:`, 질문 이유 `아이에게 필요`→`아이 동반 시 먼저 확인`·`AI가 적게 말함`→`언급이 적은 항목`, 설명서 3단계를 명사형(`갈 곳 누르기`·`아는 것만 답하기`·`맨 아래 주황 버튼 누르기`)으로 | `page.tsx`, `HomeTicket`, `QuestionTicket`, `BlindSpotBar`, `RecentCheckBar`, `WeeklyBadge`, `DepartureAlarm`, `card/page.tsx`, `report/page.tsx`, `guide/page.tsx`, `question-card.ts`, `ui.tsx`, `QuickCheck`, `ChecklistPanel`, `CategoryView` |
| **v7.3** 가로 탭 | 홈을 `안전 질문`·`AI 사각지대`·`알림·기준`, `/card`를 `질문 카드`·`점검·공유`·`알림·기준` 탭으로 나눠 390px 세로 길이 1,964→1,286px·2,687→1,650px. 비활성 패널은 `hidden` 으로만 숨겨 모든 문구·GenRank.com 원문 링크를 DOM 에 보존 | `Tabs.tsx`, `page.tsx`, `card/page.tsx`, `globals.css`, `tests/v73.test.ts` |

---

## 빈 결과·오류 안내

API가 200으로 답했지만 **배열이 비었거나 0건**이면 `EmptyState`([`src/components/EmptyState.tsx`](src/components/EmptyState.tsx))를 그립니다. 라벨 뱃지, 상황 한 줄, 이유, 다음에 누를 곳을 늘 함께 보여 줍니다. 갈래와 문구는 순수 함수 [`src/lib/empty-state.ts`](src/lib/empty-state.ts)에 있습니다.

| 화면 | 빈 결과 조건 | 뱃지 | 다음에 누를 곳 |
| --- | --- | --- | --- |
| `/search` | 유형과 장소 모두 0건 | `결과 0건` | 다른 이름으로 찾기 · 첫 화면 |
| `/search` | 한쪽만 0건, 또는 검색어가 한 글자 | `유형 0건` · `장소 0건` · `검색어 확인` | 첫 화면 또는 다시 찾기 |
| `/c/[key]` | `questions: []` | `질문 0건` | 빠른 점검표 · 첫 화면 |
| `/c/[key]` | `rankings: []` | `순위 0건` | 다른 이름으로 찾기 |
| `/c/[key]/r/[region]` | 지역 질문 0건 | 안내 배너 | 전국 질문으로 바꿔 보여 줌 |
| `/r/[region]` | 측정 0건, 또는 다루는 유형 0건 | `질문 0건` · `연결 0건` | 첫 화면 · 질문 카드 |
| `/check/[slug]` | `responses: []` | `AI 답변 0건` | 빠른 점검표 · 첫 화면. 공공 기준 점검표는 그대로 |
| `/p/[slug]` | 그 장소가 나온 답변 0건 | `언급 0건` | 빠른 점검표 · 다른 이름으로 찾기 |

- 답변이 0건일 때 “0개 미언급”으로 읽히는 숫자는 화면, 제목, 설명 어디에도 쓰지 않습니다.
- **실패는 빈 결과로 보여 주지 않습니다.** 401·403·404·429·503과 시간 초과(기본 12초)는 `ErrorPanel`·`StatusNotice`(`src/components/ui.tsx`)가 원인과 할 일을 적고, 저장된 질문의 점검표는 저장된 집계로 이어집니다.
- 단위 테스트: [`tests/v74.test.ts`](tests/v74.test.ts)의 “빈 결과” 3건.

---

## 지금 상태 (2026-12-28 — 실데이터 연결 + 빠른 점검표·설명서 추가)

- **`GENRANK_API_KEY` 연결됨.** GenRank.com API v2 실데이터로 홈·유형·점검표·장소·지역·찾기·리포트 화면이 모두 동작합니다.
  - 실측 측정 주: **2026-12-27 (2026-53주, 2026-12-27 ~ 2027-01-02)** · 방법론 **7.3** (`/methodology` current)
  - 실측 AI 패널(한국어): **GPT-6 Luna · Naver AI Briefing · Claude Haiku 5.5 · Gemini 3.5 Flash-Lite · Google AI Overviews · Naver AI Tab 6곳** (`/models?language=ko&scope=national`)
  - 주의: `/methodology` changelog 에 따르면 **2027-01-10 방법론 8.0** 부터 한국어 패널에 Grok·Perplexity 가 더해져 8곳이 됩니다. 그래서 화면의 "AI n곳" 문구는 하드코딩 대신 `/models` 와 각 응답의 `models[]` 길이에서 가져옵니다.
- 키가 **없을 때만** "예시 구조 프리뷰"(가상 이름 `예시 …`, 답변 `예시 답변(가상)`, 상단 배너)를 보여 줍니다. 키가 있는데 API가 실패하면(401·429·503 등) 프리뷰로 대체하지 않고 원인을 정직하게 표시합니다.
- 키는 서버 환경변수(또는 배포 플랫폼의 환경변수)로만 넣습니다. `.env*`·`.genrank-cache/` 는 `.gitignore` 제외, 키 값은 어떤 파일·로그·리포트에도 기록하지 않습니다.

### v6 변경 요약

| 항목 | v6 반영 |
| --- | --- |
| **GenRank.com 연결 +4.2** — “홈·설명서 링크뿐, 자료별 원문 링크 없음” | `src/lib/genrank-links.ts` 매핑표 + 홈·`/quick/{type}`·`/check/{slug}`·`/c/{key}`·`/c/{key}/r/{region}`·`/p/{slug}`·`/r/{region}`·`/search`·`/report` 모든 카드·표에 원문 딥링크. 샘플 URL 5개는 브라우저로 실제 페이지 열림 확인(카테고리 `/ko-kr/c/places-accommodations`, 질문 `/ko-kr/q/accommodations-best-pet-friendly`, 장소 `/ko-kr/e/signiel-seoul` 등) |
| **사용자와 문제 +3.3** — “재방문 이유·알림 장치가 안 보임” | `.ics` 출발 전날 알림(`DepartureAlarm` + `lib/ics.ts`) · `localStorage` 최근 점검 이어 보기(`RecentCheckBar` + `lib/recent-check.ts`) · 주간 갱신 배지(`WeeklyBadge`) |
| **검색 노출 +2** — “페이지마다 메타 설정 코드가 없음” | 10개 라우트 전부 `generateMetadata`(고유 title·description·canonical·og:image) + `/api/og` 동적 1200×630 PNG(`lib/og.ts`, 한글 폰트 부분집합 내장) |
| **디자인과 만듦새 +3.3** · **독창성 +3.3** | 홈 첫 화면 실측 사각지대 미니 비교 바(비상구 0.0% · 위생 9.6% · 주차 9.6%) · `360 / 390 / 768 / 1440px` 반응형 기준점과 `safe-area` 여백을 CSS에 명시(`globals.css` v6 블록) · README 상단 4줄 요약 |

- 새 단위 테스트 `tests/v6.test.ts` 10건 추가 → `npm test` **44/44 통과**. `npm run build` 성공. `/api/og` 응답 200·1200×630 PNG.
- 로컬 검증: `python3 scripts/v6_verify.py` → `checks/v6-verify.json` (360/390/768/1440px 가로 넘침 0 · 라우트 10개 200 · og:image 10개 모두 다름 · `.ics` 다운로드·최근 점검 바 동작).
- v6 당시에는 v5의 단일 화면 구조(`어디 가세요?` + 4×2 카드, v7.4에서 교체, 햇빛 크림·웜 오렌지 무드, 마우스 오버/탭 법령 팝오버)는 그대로 유지했습니다.

### 이번 주 실측 핵심 수치 (2026-53주, 2026-12-27)

| 항목 | 값 |
| --- | --- |
| 표본 | 8개 장소 유형 · **활성 전국 질문 78개**(지역·측정 종료 질문 제외) · AI **6곳** · 응답 **468건**(모두 `status: ok`) |
| 판정 칸(답변 × 적용 항목) | **3,498** · 언급 335(9.6%) · 부정 6 · 미언급 3,157 |
| **‘비상구·피난로’를 말한 답변** | **0 / 468 (0.0%)** — 8개 장소 유형 전부, AI 6곳 전부 0% |
| 다음으로 빈 항목 | 완강기 0/48(0.0%) · 소화기 2/252(0.8%) · 지진 1/90(1.1%) · 식품안전 2/168(1.2%) |
| 장소 유형 언급률 | 식당 4.2% ~ 반려동물 시설 24.3% (숙소 10.6% · 캠핑 19.1% · 카페 7.6% · 헬스 7.7% · 스파 6.6% · 병원 5.0%) |
| AI 서비스 언급률 | Naver AI Tab 3.4% ~ Google AI Overviews 17.2% (Gemini 11.7% · Claude 11.0% · Naver AI Briefing 8.9% · GPT-6 Luna 5.3%) |

> 위 수치는 `scripts/build-safety-report.mjs` 가 GenRank.com API v2 응답 원문(468건)을 점검표와 같은 판정 함수(`src/lib/safety-gap.ts`)로 다시 세어 만든 `src/data/safety-report.json` 스냅샷에서 나옵니다. 합계·분모는 `tests/safety-report.test.ts` 가 검사합니다. 판정은 키워드 기반이며 **AI 답변이 그 항목을 말했는지**만 뜻하고 실제 시설의 안전 상태를 뜻하지 않습니다.

> 아래에서 말하는 `checks/` 폴더(이전 검증 기록과 캡처)는 이 묶음에 들어 있지 않습니다.

---

## 무엇을 할 수 있나

| 화면 | URL | 하는 일 |
| --- | --- | --- |
| 홈 | `/` | 아이와 숙소에 갈 때 물어볼 질문 3개 · 장소 고르기 · 이어 보기 · 실측 막대 · 장소별 빠진 항목 · 전날 알림. 질문·지역별 찾기와 공공 기준은 접어 둠 |
| **예약 전 질문 카드** | `/card?t={장소}&w={사람}` | 장소 두 곳까지, 사람은 `kid`·`parent`. 질문 3개를 글이나 이미지로 보낸다 |
| **빠른 점검표** | `/quick/{유형}` | 유형 8종. AI가 적게 말한 항목부터 보여 준다. 예·아니요로 답하고, 비워 둔 항목만 문의 글(문자용·전화용)로 복사한다. ‘아니요’에는 대처법, 가족 공유 링크(`?a=`), 글자 크게. 항목과 순서는 리포트 스냅샷에서 나온다 (`src/lib/quick-check.ts`) |
| **하룻밤 자 보기** | `/night?camp={이름}&at={시군구}` | 그 글램핑장의 한 동에서 새벽 2시를 보내 봄. 가족에게 보내는 링크 |
| **경보 시험** | `/alarm` | AI 추천 글램핑장마다 등록된 화재감지기로 경보를 울려 보고, 도착해서 휴대폰으로 진짜 경보음을 확인 |
| **AI 추천 캠핑장 등록정보** | `/camp` · `/camp?camp={이름}&at={시군구}` · `/camp?q=` | GenRank.com 순위와 야영장 등록 현황을 맞춰 소화기·화재감지기 개수, 물어볼 질문 3개, 답장 확인 |
| 사용 설명서 | `/guide` | 3단계 화면 안내와 자주 묻는 질문 |
| **AI 안전 사각지대 리포트** | `/report` | **v2 신규.** 이번 주 78개 질문·AI 6곳 답변 468건을 **AI 서비스 × 안전 항목**, **장소 유형 × 안전 항목** 교차표(히트맵)로 집계. 유형별 사각지대와 예시 질문, 질문별 판정 78개, 방법과 한계. 「리포트 요약 복사」 |
| 장소 유형 | `/c/{key}` | 그 유형의 GenRank.com 질문별 “안전 항목 n개 중 몇 개 언급 / 몇 개 확인 필요”, GenRank 상위 장소, 대조 기준 |
| 지역 유형 | `/c/{key}/r/{region}` | 그 지역에 한정해 측정된 질문으로 같은 화면 (`/regions`의 leaf·region 쌍) |
| 점검표 | `/check/{slug}` | **핵심.** AI 답변 원문을 항목별로 `언급됨 / 부정 언급 / 미언급` 판정, 근거 문장·공공 기준·확인할 것 제시. **AI 서비스별 언급 비교**, **전화·문자 질문 스크립트**, **공개 정보로 직접 확인하기(공식 링크)**, 체크·저장·공유 링크·요약 복사·인쇄/PDF |
| 장소 점검 | `/p/{slug}` | 그 장소가 이름을 올린 답변만 골라 같은 항목 재분석 + 장소용 점검표 |
| 지역 | `/r/{region}` | 이 지역에서 측정된 장소 유형 목록 → 지역 유형 페이지로 연결 |
| 찾기 | `/search?q=` | GenRank.com 카테고리(질문 검색)와 장소(엔티티 검색) |
| AI 크롤러 안내 | `/llms.txt` | 무엇을 하는 도구인지, 데이터 출처·URL 구조·항목·공공 기준·인용 표기 (평문) |

### 점검표의 저장·공유·인쇄와 v2 추가 기능

- 체크 상태는 브라우저 `localStorage` (`precheck:v1:{slug}{:region}`) 에만 저장됩니다. 서버·계정 없음.
- **공유 링크**: `?c=fire-exit,evac-ladder` — 체크한 항목 id가 URL에 담겨 받은 사람이 같은 상태로 엽니다.
- **요약 복사**: 질문·측정 주·`출처: GenRank.com`·GenRank 링크·**점검표 페이지 URL**·AI가 말하지 않은 항목·완료/남은 항목을 텍스트로 복사.
- **인쇄 / PDF**: `@media print`에서 점검표 카드를 먼저, 1.5pt 테두리와 체크박스 그대로 출력.
- **AI 서비스별 언급 비교**(v2): 이 질문 하나에서 서비스마다 안전 항목 몇 개를 말했는지 막대(`n/항목`)로 비교하고 “가장 많이·가장 적게 말한 서비스”를 한 줄로 적습니다. 부정 언급은 언급으로 세지 않습니다.
- **전화·문자 질문 스크립트**(v2): 아직 체크하지 않은 ‘확인 필요’(미언급·부정 언급) 항목만 골라 `안녕하세요, 숙소 예약 전에 확인하고 싶은 게 있어서 문의드립니다. ① 비상구·피난로 — … 알려 주실 수 있을까요? …` 형태의 **한 문단 문의 스크립트**를 만들고 1클릭 복사합니다. 항목을 체크할수록 스크립트가 짧아집니다(모두 체크하면 “물어볼 질문이 없습니다”).
- **공개 정보로 직접 확인하기**(v2): 장소 유형별 공식 조회 사이트 링크 — 숙소·스파·헬스: 국민재난안전포털·안전신고(안전신문고) / 헬스: 응급의료포털 E-Gen(AED) / 식당·카페: 식품안전나라 식품안심업소(위생등급) 지정현황·업체 검색 / 캠핑: 고캠핑 등록 야영장 찾기 / 병원: 건강보험심사평가원 병원평가·응급의료포털 E-Gen / 반려동물: 동물보호관리시스템. 모든 URL 은 2026-12-28 공식 응답(HTTP 200)을 확인한 주소만 넣었습니다(`src/lib/verify-links.ts` 주석에 확인 내역).

### AI 안전 사각지대 리포트 (`/report`) — 어떻게 만들었나

- **원천**: GenRank.com API v2 한국어 지수, 측정 주 2026-53주. 이 도구의 8개 장소 유형(`/categories/{key}/questions`)의 **활성 전국 질문 78개 전부**를 `/questions/results`(50개씩)로 읽어 AI 6곳의 답변 468건을 받았습니다.
- **판정**: 점검표 페이지와 **같은 함수**(`src/lib/safety-gap.ts`의 `analyzeAnswer`·`analyzeResponses`)를 씁니다. 항목별 키워드를 답변 원문에서 찾고, ‘없다·불가·어렵다’ 같은 부정 표현과 함께만 나오면 `부정 언급`(언급으로 세지 않음), 없으면 `미언급`으로 봅니다.
- **분모(assessed)**: ‘답변 × 적용 항목’ 칸. 항목마다 적용되는 장소 유형이 다르므로(예: 완강기는 숙소만, 가스·전기·환기는 캠핑만) 항목별 분모를 함께 표시합니다. 8개 유형 전부에 적용되는 항목은 비상구·위생·주차 3개뿐이라, 히어로 수치는 8개 유형 모두에 적용되는 **비상구**를 골라 분모가 전체 유효 답변 수(468)와 같습니다.
- **집계**: `src/lib/safety-report.ts` `aggregateSafetyReport()` → `src/data/safety-report.json` 스냅샷(생성 2026-12-28, 방법론 7.3). 화면은 스냅샷만 읽습니다(빌드 후 API 호출 0회, `/report` 정적 생성).
- **섹션**: ① 항목별 순위 15 ② 장소 유형 × 안전 항목 히트맵(8×15, 셀 클릭 → `/c/{key}`, 0% = 소방 주황, 30%↑ = 딥 포레스트) ③ AI 서비스 × 안전 항목 히트맵(6×15) + 서비스 순위 + 최약·최강 항목 ④ 유형별 사각지대 카드(항목·예시 질문 → `/check/{slug}` 점검표 · GenRank.com 원문) ⑤ 질문별 판정 78개(유형별 펼침 → 점검표·GenRank.com) ⑥ 방법과 한계·재현 방법.
- **리포트 요약 복사**: 핵심 수치·유형별 언급률·서비스 순위·사각지대·`출처: GenRank.com`·이 페이지 URL 을 한 번에 복사(저널리스트·SNS 공유용).
- **재현**: `node scripts/build-safety-report.mjs` (아래 표 참고). 같은 주에는 `.genrank-cache/report/week-<주>.json` 캐시를 재사용해 API 0회로 같은 스냅샷을 다시 만듭니다.

### 장소 유형과 GenRank.com 카테고리

| 장소 유형 | GenRank.com 카테고리 (`/c/{key}`) | 실측 질문(활성/전체) | 실측 장소 | 지역 질문 있는 지역 | 대조 안전 항목 수 |
| --- | --- | --- | --- | --- | --- |
| 숙소 | `places-accommodations` (호텔 및 숙박) | 8 / 13 | 679 | 0곳 (전국만) | 11 |
| 캠핑·글램핑 | `places-campsites` (캠핑장 및 글램핑) | 7 / 7 | 499 | 46곳 | 10 |
| 식당 | `places-dining` (식당) | 20 / 26 | 1,191 | 75곳 | 7 |
| 카페·베이커리 | `places-cafes` (카페 및 베이커리) | 8 / 8 | 346 | 75곳 | 6 |
| 헬스·운동 시설 | `services-fitness-gyms` (헬스장) | 8 / 11 | 249 | 69곳 | 7 |
| 스파·마사지 | `services-beauty-spa` (스파 및 마사지) | 9 / 12 | 434 | 70곳 | 7 |
| 병원·클리닉 | `places-healthcare` (병원 및 클리닉) | 10 / 15 | 214 | 0곳 (하위 `services-health-*` 로는 74곳) | 7 |
| 반려동물 시설 | `services-pets-boarding` (반려동물 호텔 및 펫시팅) | 8 / 11 | 199 | 39곳 | 6 |

> 활성 전국 질문 합계 78개(8+7+20+8+8+9+10+8) = 리포트 표본. 2026-12-28 `GET /categories?language=ko&limit=1000` 과 각 카테고리의 `questions`·`rankings`·`/regions` 로 확인한 실측값입니다(활성 질문 수는 `/categories` 의 `questions`, 전체는 `/categories/{key}/questions` 의 `retired` 포함 개수). 이름·질문 수·장소 수는 화면 카드가 `/categories` 응답으로 덮어씁니다.
>
> 실측 지수에는 이 앱이 쓰지 않는 관련 카테고리도 있습니다: `places-bathhouses`(사우나 및 목욕 시설, 질문 4 · 장소 68 · 지역 0 · 2026-12-27 첫 측정 1주), `places-study-cafes`(스터디카페 및 독서실, 질문 5 · 장소 153 · 지역 61). `places-cafes` 는 "카페 및 베이커리"이고 별도의 키즈카페 카테고리는 없습니다(육아 시설은 `services-care-childcare` 어린이집 및 유치원).
>
> 스파 유형은 카드를 실제 카테고리 이름에 맞춰 **"스파·마사지"** 로 고쳤습니다(이전 라벨 "스파·사우나"는 `services-beauty-spa` 와 이름이 어긋났습니다).

### 실데이터에서 찾아 고친 것 (2026-12-28)

- `GET /categories/{key}` 의 최신 측정 주는 최상위 `latest_week` 가 아니라 **`rollup.latest_week`** 에 있습니다(실측으로 `2026-12-27` 확인).
- `GET /runs` 는 같은 주에 실행이 여러 개일 수 있습니다(2026-12-27: 수동 재실행 `failed` 3문항 + 정기 `completed` 500문항·2,939문항). 홈의 집계 상태가 `failed` 로 잘못 잡히지 않게, 주별로 `completed` 우선으로 판정하도록 고쳤습니다.
- `GET /categories/{key}/questions` 의 전국 질문 `gate` 는 **`null`**, `question.intent`·`topic` 도 `null` 일 수 있어 타입을 맞췄습니다.
- **지역 질문이 없는 유형**(숙소·병원)은 `region_id` 를 줘도 `total: 0` 입니다. 홈의 지역 선택지를 `/regions` 의 `leaves` 실측으로 유형별로 거르고("숙소는 전국 질문만 측정됩니다"), `/c/{key}/r/{region}` 로 직접 들어오면 빈 화면 대신 전국 질문 + 안내 배너를 보여 줍니다.
- **전국 질문 슬러그 + `region_id`** 는 404(`NOT_FOUND`)입니다(`/questions/{slug}/results`). 점검표·장소 페이지가 이 경우 지역 없이 다시 읽고 안내합니다.
- **지역 질문**은 별도 슬러그(`places-dining--busan`)로 오고 `region_id` 없이도 읽힙니다. `/questions/results` 일괄 읽기도 `region_id` 와 함께 정상 동작합니다.
- `/regions` 의 `leaves` 에는 부산 86개처럼 그 지역의 모든 업종이 들어 있습니다. `/r/{region}` 은 이 도구의 8개 장소 유형과 연결된 leaf 만 남겨(부산 29개) 보여 줍니다.
- 지수에 없는 슬러그는 404 페이지(`not-found.tsx`)로 처리합니다. 429·503 같은 연결 문제만 오류 패널로 안내합니다.
- 키워드 판별 오탐 가드(실측 답변에서 확인): 병원 문맥의 "소화기내과·소화기, 내분비…"를 소화기(消火器)로 세지 않음, 전화번호·가격의 119를 응급 언급으로 세지 않음, "영유아 동반"을 반려동물 동반으로 세지 않음, "대욕탕(사우나)"를 물놀이 안전으로 세지 않음.
- 모든 데이터 화면에 `출처: GenRank.com` 과 클릭 가능한 GenRank.com 링크를 표시합니다(홈·리포트·유형·점검표·장소·지역·찾기). 찾기 결과와 점검표 인용 출처도 실제 GenRank.com 페이지·원문 URL 로 링크됩니다.
- v2 집계에서 발견해 고친 것: 같은 카테고리의 지역 조회(0개) 캐시가 전국 질문 목록을 덮어쓰지 않게 질문이 많은 쪽을 남김, 8개 유형에 속하지 않는 질문(generic)은 표본 수에서 제외(합성 테스트로 확인).

---

## 사용한 GenRank.com API v2 경로 — 엔드포인트별 사용 화면

Base `https://www.genrank.com/api/v2` · 모든 요청에 `language=ko` · `Authorization: Bearer $GENRANK_API_KEY` (서버에서만). 요약(인증·캐시·엔드포인트 목록)은 맨 위 「사용한 GenRank.com API 경로」.

| 경로 | 사용처 |
| --- | --- |
| `GET /categories` (`q`, `limit`) | 홈 카테고리 이름·질문 수·장소 수, 검색 |
| `GET /categories/{key}` | 유형 페이지 이름·측정 주(`latest_week`) |
| `GET /categories/{key}/questions` (`region_id`, `limit`) | 유형별 질문 목록(지역 한정), 리포트의 질문 목록(활성 전국) |
| `GET /categories/{key}/rankings` (`limit`) | "GenRank.com 상위 장소", `/camp`의 추천 캠핑장 50곳 |
| `GET /questions/{slug}/results` (`region_id`) | **AI 답변 원문·모델·엔티티·인용** → 안전 빈칸 분석 |
| `GET /questions/results` (`slugs`, `region_id`) | 유형 페이지에서 질문 4개까지 한 번에 분석 · **리포트 스냅샷(50개씩)** |
| `GET /regions` | 지역 선택, `/r/{region}`, 지역 유형 페이지 |
| `GET /entities/{id}/overview` (`region_id`) | 장소 페이지 |
| `GET /entities/search` (`q`) | 검색 |
| `GET /runs` (`weeks=4`, `scope=national`) | 홈의 최신 측정 주·집행 상태, 리포트 스크립트의 측정 주 |
| `GET /models` (`scope=national`) | 홈의 "AI n곳" 문구, 리포트의 AI 패널(이름·가중치) |
| `GET /methodology` | (클라이언트에 구현, 화면 선택 사용) |

- 응답은 `ETag` + 주간 TTL 캐시(`src/lib/cache.ts`)를 거칩니다. 자세한 스펙·캐시·한도 계산은 [`docs/API_SPEC_AND_ARCHITECTURE.md`](docs/API_SPEC_AND_ARCHITECTURE.md), API 원문 사본은 [`docs/genrank-api-v2-docs.md`](docs/genrank-api-v2-docs.md).
- 화면의 모든 데이터 블록에 **측정 주**와 **`출처: GenRank.com`**, 해당 GenRank.com 페이지 딥링크가 붙습니다.

---

## 안전 빈칸 탐지 (요약)

`src/lib/safety-gap.ts` — 순수 함수, 서버 의존성 없음.

1. `responses[]` 중 `status==='ok'` 이고 본문이 있는 답변만 문장 단위로 나눕니다.
2. 장소 유형에 해당하는 **15개 안전 토픽**(비상구·피난로, 소화기·화재경보, 완강기·고층 대피, 지진·옥외대피소, 위생·청결·소독, 식품안전·원산지, 알레르기·식이, 장애인·유모차 접근성, 주차·진입로, CCTV·안전요원·비상연락, 응급·AED, 가스·전기·환기, 물놀이·수영장, 어린이 안전, 반려동물 안전)의 키워드를 찾습니다.
3. 키워드 주변에 `없다·불가·어렵다·미흡·폐쇄…` 같은 부정 표현이 있으면 **부정 언급**, 없으면 **언급됨**, 어디에도 없으면 **미언급**.
4. `미언급 + 부정 언급 = 확인 필요(gap)`. 항목별로 언급한 모델 수와 근거 문장(모델명 포함)을 남깁니다.
5. 장소 페이지에서는 그 장소가 `entities[]`에 있거나 원문에 이름이 정확히 나온 답변만 골라 같은 분석을 반복합니다.
6. 판별은 키워드 기반이며 **실제 시설의 안전 상태를 보증하지 않습니다.** 화면에 방법과 한계를 항상 함께 적습니다.

관련 순수 모듈(모두 단위 테스트로 검증):

- `src/lib/safety-report.ts` — 리포트 집계(`aggregateSafetyReport`), 히어로·요약 문구.
- `src/lib/inquiry-script.ts` — 전화·문자 문의 스크립트(`buildInquiryScript`).
- `src/lib/verify-links.ts` — 장소 유형별 공식 확인 링크.
- `src/lib/seo.ts` — `BreadcrumbList` JSON-LD·절대 주소.

단위 테스트(92건: 안전 빈칸 14 · 리포트 집계 10 · 빠른 점검표 10 · 알림·원문 링크·공유 이미지·이어 보기 10 · 질문 카드·문서 수치 12 · v7.2 데이터 옆 원문 링크·README 디자인 5 · v7.3 문구·가로 탭 5 · v7.4 빈 결과·첫 화면·디자인·메타데이터 7 · v7.5 캠핑장 등록정보·답장 확인 8 · v7.6 경보 시험 6 · v7.7 하룻밤 자 보기 5):

```bash
npm test
# node --experimental-strip-types --test tests/*.test.ts
```

---

## 리포트 스냅샷 재현 (`scripts/build-safety-report.mjs`)

```bash
# 같은 주에는 캐시(.genrank-cache/report/)를 재사용 → API 0회. 없는 질문만 /questions/results 에서 읽는다.
node scripts/build-safety-report.mjs            # = npm run report

# 이번 주 질문 78개 결과를 API에서 다시 받아 스냅샷을 새로 만든다
node scripts/build-safety-report.mjs --refresh

# 네트워크 없이 캐시만으로 재생성(캐시에 없는 질문이 있으면 실패)
node scripts/build-safety-report.mjs --offline
```

- 출력: `src/data/safety-report.json` (커밋 대상 — 집계 스냅샷만 담고 답변 원문·키는 담지 않음)
- 캐시: `.genrank-cache/report/week-<주>.json`(질문 결과), `.genrank-cache/report/category-questions.json`(카테고리 질문 목록), `--no-warm-cache` 로 앱 캐시 예열 생략 가능.
- 앱 캐시 예열: 새로 받은 질문 결과를 앱의 파일 캐시(`.genrank-cache/<sha1>.json`, 앱의 `getQuestionResults` 와 같은 키)에도 저장해 `/check/{slug}` 가 같은 주에 API 를 다시 부르지 않습니다.
- **API 한도(참가번호 0904: 30 req/min · 1,000 질문/일) 사용량**: 질문 결과 78개 중 앱 페이지가 미리 받아 둔 캐시 26개는 재사용하고, 나머지 52개를 `/questions/results` 2회(50개 + 2개)로 받았습니다. 카테고리 질문 목록은 캐시에 없던 3개 유형만 `/categories/{key}/questions` 3회로 받아 리포트 캐시에 남겼습니다. 같은 주 재실행은 요청 0회입니다. `/questions/results` 는 슬러그 1개당 일일 한도 1을 쓰므로 50개씩 보냅니다(2.2초 간격).
- 스냅샷 스키마(요약): `schemaVersion` · `weekStart` · `methodologyVersion` · `models[]` · `sample{questions, answersOk, responsesTotal, assessed, mentioned, negated, absent}` · `mentionRate` · `hero{answersTotal, answersMentioning, mentionRate, universalTopics[]}` · `byPlaceType[]{byTopic[], blindSpots[], questions[]}` · `byModel[]{byTopic[], byPlaceType[], blindSpot, strongest}` · `byTopic[]` · `source`.
- 테스트 `tests/safety-report.test.ts` 가 커밋된 스냅샷의 합계·분모·표본 수·히어로 분모(전체 유효 답변 수 = 468)를 검사합니다.

---

## 로컬 실행

요구: Node.js 20.9+ (앱 실행) / 22.6+ (`npm test` 의 TypeScript 실행, `build-safety-report.mjs` 는 Node 22.18+ 의 타입 스트리핑 사용). 개발·검증은 24.24.0 LTS. 설치·실행 명령은 맨 위 「빠른 실행 방법 (Quick Start)」에 있다.

| 스크립트 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` | 프로덕션 빌드(타입 검사 포함) |
| `npm run start` | 프로덕션 서버 (포트 3100) |
| `npm test` | `safety-gap`·주차 라벨·리포트 집계·문의 스크립트·스냅샷 무결성 유닛 테스트, 빠른 점검표, 질문 카드, README 수치 일치, v7.2 데이터 옆 원문 링크, v7.3 문구·가로 탭, v7.4 빈 결과·첫 화면·메타데이터, v7.5 캠핑장 등록정보·답장 확인, v7.6 경보 시험, v7.7 하룻밤 자 보기 테스트 (92건) |
| `npm run report` | `scripts/build-safety-report.mjs` — 리포트 스냅샷 생성/갱신 |
| `GENRANK_API_KEY=… python3 scripts/screenshot_v2.py` | **v2 검증**: 빌드된 서버를 띄워 11개 라우트 200·키 유출 0·`/report` 지표·복사·체크 동작·모바일 넘침 0 확인 → `checks/v2_*.png`·`checks/v2-check-report.json` 후 서버 종료 |
| `GENRANK_API_KEY=… python3 scripts/screenshot_live.py` | 1차 실데이터 검증: 12개 라우트 HTTP 상태·실데이터 표시 확인 → `checks/live_*.png`·`checks/live-check-report.json` |
| `python3 scripts/screenshot.py` | **키 없는 프리뷰 모드**에서 스크린샷·localStorage·공유 링크·인쇄 모드 검증 → `checks/` (키가 설정된 서버에서는 예시 슬러그가 404 이므로 쓰지 않음) |
| `python3 scripts/make_og_image.py` | `public/og-image.png` 재생성 (Pillow) |

### 환경변수 (`.env.example`)

| 이름 | 필수 | 설명 |
| --- | --- | --- |
| `GENRANK_API_KEY` | 실제 데이터 | `grk_…` 서버 전용. `NEXT_PUBLIC_` 접두사 금지 |
| `GENRANK_LANGUAGE` | 아니오 | `ko`(기본) · `en` · `ja` |
| `GENRANK_CACHE_DIR` | 아니오 | 파일 캐시 경로(기본 `./.genrank-cache`, git 제외) |
| `GENRANK_PREVIEW` | 아니오 | `1`(기본) 키 미설정 시 예시 구조 프리뷰 표시, `0`이면 연결 오류만 표시 |
| `NEXT_PUBLIC_SITE_URL` | 배포 시 | canonical·og:url·sitemap·JSON-LD 기준 주소 |
| `GENRANK_TIMEOUT_MS` | 아니오 | API 타임아웃(기본 12000) |

---

## 아키텍처

```
브라우저(서버 컴포넌트 HTML + ChecklistPanel / HomeSelector / InquiryScript / ReportCopyButton 클라이언트 컴포넌트)
   │  HTML·RSC
Next.js 16 App Router (Node)  ── ISR revalidate 1h (/, /report, /c/*, /check/*, /p/*, /r/*) ──┐
   │  lib/views.ts (loadHomeView / loadCategoryView / loadCheckView / loadPlaceView / loadRegionView / loadSearchView)
   │  lib/safety-report.ts ← src/data/safety-report.json (scripts/build-safety-report.mjs 가 생성)
   │  lib/genrank.ts  ← server-only, process.env.GENRANK_API_KEY
   │  lib/cache.ts    ← ETag · 주간 TTL(다음 일요일 00:05 KST) · 메모리/파일
   ▼
https://www.genrank.com/api/v2  (GET, Bearer, language=ko)
```

- **키 미설정** → `load*` 가 `lib/preview.ts` 의 가상 예시를 사용하고 그 예시가 보이는 자리에 프리뷰 배너를 붙임. 홈·`/quick`·`/card` 는 키와 상관없이 저장된 실측 집계로 그림. (`/report` 는 커밋된 실측 스냅샷을 그대로 보여 주고, 측정 주·출처를 명시)
- **키 설정** → 같은 `load*` 가 API 응답을 정규화. 실패 시 `errorCopy()` 로 원인·힌트 표시(프리뷰로 대체 안 함).
- **장소 유형 감지**: 질문 `categories[]` 또는 카테고리 key를 `place-types.ts` 정규식으로 매핑.
- **리포트**: `/report` 는 스냅샷 JSON 만 읽는 정적 페이지(ISR 1h). 홈의 수치도 같은 스냅샷을 읽습니다.
- **배포**: Vercel(환경변수만 설정) / Cloudflare(`@opennextjs/cloudflare`) / 자체 서버(`next start`). 배포별 캐시 특성은 설계서 §10.

### SEO · GEO (검색 노출 · GenRank.com 연결)

- `sitemap.xml` 에 `/report` 추가(priority 0.9), `robots.ts` 는 전면 허용 + sitemap.
- 헤더 내비게이션 「리포트」, 푸터 「AI 안전 사각지대 리포트」·「llms.txt」.
- 구조화 데이터(JSON-LD): 홈 `WebApplication` · `/report` `Dataset`(`isBasedOn: https://www.genrank.com/`, `temporalCoverage`, `variableMeasured` 15개) + `BreadcrumbList` · `/check/{slug}` `BreadcrumbList`(홈 → 유형 → 질문) · `/c/{key}`·`/c/{key}/r/{region}` `BreadcrumbList`.
- `public/llms.txt`: 무엇을 하는 도구인지, 데이터 출처 `GenRank.com`·측정 주·표본, URL 구조, 장소 유형↔카테고리 key, 15개 안전 항목, 공공 기준, 인용 표기.
- 모든 화면(홈·리포트·유형·점검표·장소·지역·찾기)에 `출처: GenRank.com` 과 클릭 가능한 GenRank.com 링크.
- **v6**: 라우트마다 `openGraph.images` 가 `/api/og?k=…&t=…` 로 페이지마다 다른 1200×630 공유 카드(제목·실측 수치·막대)를 가리킨다. `openGraph.images`·`twitter.images` 모두 `ogImageEntry()`(`src/lib/og.ts`)로 만든다. OG 카드 한글은 `assets/fonts/NotoSansKR-Regular.og.ttf`(Noto Sans KR 한글 음절 전체 부분집합, OFL)를 읽어 렌더한다 — 폰트 파일도 저장소에 포함(`next.config.ts` `outputFileTracingIncludes`).
- `/report` 의 사각지대 카드·질문 표는 실제 `/check/{slug}` 와 GenRank.com 질문 URL 로 이중 연결하고, v6에서 유형 히트맵 행·유형별 카드에도 카테고리 원문 링크를 더했으며, `/check/{slug}` 는 항목별 행(`ledger-more-body`)·서비스 비교·장소 칩·답변 원문에 GenRank.com 원문 링크를 붙인다.

### 보안·개인정보

- API 키는 서버 환경변수에서만 읽고, 키가 쓰이는 모듈은 `import 'server-only'` 로 클라이언트 번들에서 차단.
- `.gitignore` 가 `.env*`(`.env.example` 만 커밋), `.genrank-cache/`, `checks/`, `node_modules/`, `.next/` 를 제외한다. 검증용 스크린샷·로그·원문 증거(`checks/`)와 API 응답 원시 캐시(`.genrank-cache/`)는 공개 저장소를 깔끔하게 유지하고 API 키를 안전하게 지키기 위해 저장소에 담지 않는다. 리포트 스크립트도 키를 출력·파일 기록하지 않는다.
- 계정·쿠키·서버 저장 데이터 없음. 체크 상태는 브라우저 localStorage에만.
- 외부 요청은 `www.genrank.com/api/v2/*` 뿐(폰트·이미지 셀프호스팅). 점검표의 공식 확인 링크는 사용자가 누를 때만 새 탭으로 열립니다.

### 디자인

여행 티켓과 종이 점검표에서 가져왔습니다. 크림 바탕 `#FAF4E8`, 먹색 `#1C1917`, 주황 `#C2410C`를 쓰고 글꼴은 Pretendard입니다. 칸은 그림자 대신 먹선으로 나누고, 절취선은 업체에 보내는 카드에만 씁니다. 주황은 누를 것과 AI 답변을 센 숫자에 씁니다. 휴대폰 390×844 첫 화면에 장소 이름 8개와 질문 3개가 모두 들어오고, 768px부터 홈 티켓의 절취선이 세로로 섭니다. 아이콘은 직접 그린 24px SVG입니다. 최종 HEX·대비·타이포·기준점 측정값은 맨 위 「디자인 시스템 · 화면 구성 및 반응형 검증」 절에 있습니다.

---

## 공공 기준 (원문 확인)

- 소방청 — 다중이용업소의 안전관리에 관한 특별법, 소방시설 설치 및 관리에 관한 법률 시행령 별표 4
- 국립소방연구원 — 피난기구의 화재안전기술기준(NFTC 301) 2.1.2.2 (숙박시설 객실 완강기·간이완강기, 2026. 3. 1. 시행)
- 행정안전부 — 지진 국민행동요령, 캠핑·야영 안전수칙, 물놀이 안전수칙 (국민안전24)
- 식품의약품안전처 — 식중독 예방 수칙(손·보·구·가·세), 음식점 위생등급제(식품안심업소), 알레르기 유발물질 표시
- 농림축산식품부 — 농수산물의 원산지 표시에 관한 법률
- 보건복지부 — 장애인ㆍ노인ㆍ임산부 등의 편의증진 보장에 관한 법률, 응급의료에 관한 법률
- 개인정보보호위원회 — 개인정보 보호법(CCTV 안내판)
- 국토교통부 — 주차장법 · 한국소비자원 — 어린이 이용시설 안전

기준 요약은 참고용이며 대상 범위·시행일은 원문에서 확인해야 합니다. 법적 판단을 대신하지 않습니다.

---

## 검증된 실행 순서 (실데이터)

```bash
cd downloads/genrank-2027/checkout-safety
export GENRANK_API_KEY="$GENRANK_API_KEY"   # 또는 배포 플랫폼 환경변수. .env.local 에 적어도 git 제외
npm test                                     # 92/92 pass
node scripts/build-safety-report.mjs         # 스냅샷 재현(캐시 재사용 시 API 0회)
npm run build                                # next build + TypeScript
python3 scripts/v6_verify.py                 # 서버 기동 → 반응형·메타·OG·.ics·최근 점검→위 동작·스크린샷 확인
```

v2 검증 결과는 `checks/v2-check-report.json`, 1차 실검증 결과는 `checks/live-check-report.json` 에 있습니다.

| 검증 | 결과 (2026-12-28) |
| --- | --- |
| 라우트 11개 (`/`, `/report`, `/check/*` 5개, `/c/places-accommodations`, `/sitemap.xml`, `/llms.txt`, `/robots.txt`) | 모두 200, HTML 에 키 조각 없음 |
| `/report` | `Dataset`+`isBasedOn: https://www.genrank.com/` · `BreadcrumbList` · 항목 순위 15 · 유형 히트맵 8×15(0% 칸 23) · 서비스 히트맵 6×15(0% 칸 29) · 사각지대 카드 8 · 질문 그룹 8 · 요약 복사에 출처·URL·히어로 문장 포함 |
| 홈 히어로 | `0 건 / 468건` · “AI 답변 468건 중 ‘비상구·피난로’를 말한 답변 0.0%” · 같은 468건의 ‘위생’ 45건(9.6%)·‘주차’ 45건(9.6%) · 78질문·6곳·3,498칸 · `/report` 링크 |
| 점검표 | AI 서비스 6행 비교 · 문의 스크립트 9개 항목 → 첫 항목(비상구) 체크 시 8개로 축소 · 복사문 = 화면 문장 · 요약에 점검표 URL·출처 · 유형별 공식 확인 링크(숙소: 국민재난안전포털·안전신고) |
| 유형별 공개 확인 링크 | 식당·카페: 식품안전나라 / 캠핑: 고캠핑 / 병원: 심평원 병원평가·E-Gen / 반려동물: 동물보호관리시스템 (각 라우트 HTML 에서 확인) |
| 모바일 390px | 홈·리포트·점검표 모두 scrollWidth 390 = clientWidth 390 (가로 넘침 0). 리포트 히트맵은 표 내부만 가로 스크롤 |
| 콘솔 오류 | 0건 |
| 키 유출 | 리터럴 키 값: `.next`·`src`·`public`·`docs`·`scripts`·`tests`·README 0건, 서버 로그 0건. `grk_` 문자열은 접두사 확인 코드(`startsWith('grk_')`)·문서 예시(`grk_…`)뿐이며 6자 이상 이어지는 키 형태 0건 |

---

## AI 도구 활용 범위 (사람이 정한 것 · AI가 구현·검증한 것)

AI가 한 일과 사람이 정한 일을 나눠 적습니다.

| 구분 | 내용 |
| --- | --- |
| 양희동 님이 정한 것 | 문제 정의(“예약 버튼 누르기 전, AI가 말하지 않은 안전”), AI 추천과 안전 항목을 공공 기준과 대조하는 방향, GenRank.com 공모전 개발 트랙 출품 선택, 쉬운 점검표(`/quick`)·설명서(`/guide`) 통합, 공개 GitHub 저장소 푸시·배포 승인 |
| AI 도구가 구현·설계한 것 | Claude(코딩 AI)가 코드·CSS·테스트·문서의 초안 작성과 리팩터링, 한국어 문장 다듬기, `/quick`·`/guide`와 그 테스트 5건 작성·병합. Pickle(AI 어시스턴트)이 15개 안전 항목과 키워드 사전·오탐 가드, 공공 기준 매핑, 8개 장소 유형 ↔ GenRank.com 카테고리 연결, 판정 규칙(부정 언급은 언급으로 세지 않음·‘답변 × 적용 항목’을 분모로), 히어로 수치로 **8개 유형 공통 항목(비상구)** 을 고른 판단, 화면 설계(히트맵·사각지대 카드·문의 스크립트), v3 통합과 공공 기준 문구 보수 수정 |
| AI 도구가 검증한 것 | GenRank.com API v2 실응답(측정 주 2026-12-27)으로 **78개 질문 · 468건 답변 · 3,498개 판정 칸** 수집과 캐시 원문 교차 재집계(비상구 0/468, 완강기 0/48), 키워드 오탐 확인(소화기내과·119·영유아 동반·사우나), **NFTC 301(2026. 3. 1. 시행)·안전신문고 운영 기관(행정안전부)** 공식 원문 확인, 공식 확인 링크 HTTP 응답 확인, `npm test` 66/66 통과(v7.3 당시) · `npm run build` 성공, 로컬 프로덕션 서버에서 실데이터 라우트 200·프리뷰 배너 0·콘솔 오류 0, 복사·localStorage·공유 링크·되돌리기·글자 크게·인쇄, 데스크톱(1440px)과 모바일 에뮬레이션 390px·360px 가로 넘침 0, 키 유출 0 |
| 빠른 점검표·설명서 (`/quick`, `/guide`) | 페이지와 단위 테스트 5건은 Claude(AI)가 작성해 병합했고, Pickle(AI 어시스턴트)이 실데이터 연결 상태에서 위 수치로 교차 검증했다. **실제 휴대폰 기기(물리 스마트폰)에서의 현장 테스트는 아직 하지 않았으며, 배포 후 실제 기기에서 한 번 더 확인하는 것을 권장한다** |
| v7 (질문 카드·디자인) | Claude(AI)가 사용자의 요청(가족 대상, 티켓 디자인, 질문 카드, 실측 데이터만 사용)을 받아 설계·코드·테스트·문서를 작성했다. API 키가 없는 환경에서 저장된 스냅샷으로 확인했으며, 키를 연결한 화면과 실제 휴대폰은 확인하지 않았다 |
| v7.1 (숫자 정확성·접근성) | Claude(AI)가 v7의 틀린 숫자 표현을 “항목 이름 + 숫자”로 바로잡고(‘어린이 안전 16/48’), 날짜 문구·명도 대비·키보드 이동·작은 링크·카카오톡 이미지 저장 안내를 고쳤다. Pickle(AI 어시스턴트)이 ZIP을 저장소에 얹어 `npm test` 56/56 · `npx tsc --noEmit` 0오류 · `npm run build` 성공, 라이브 11개 경로 HTTP 200 · 키 유출 0을 확인하고 Vercel 프로덕션에 배포(커밋 `2dc7752b`, 배포 `dpl_2p6JwLgMa6zjyNWpmyyWF2iSpKB6`)한 뒤 GenRank #0904 재심사(60.5/80)를 올렸다. **실제 휴대폰 기기와 카카오톡 공유 미리보기는 확인하지 않았다** |
| v7.2 (데이터 옆 원문 링크·README) | Pickle(AI 어시스턴트)이 스냅샷에 항목별 대표 질문 `topicExamples` 61쌍을 캐시 원문에서 계산해 더하고 홈·`/card`·`/quick`·`/check`·`/report`의 수치 줄마다 `RowSource` 원문 링크를 붙였다. README에 디자인 시스템 절과 정정된 테스트 수를 썼다. **Pickle이 확인한 것**: `npm test` 61/61 · `npx tsc --noEmit` 0오류 · `npm run build` 성공 · 프로덕션 빌드에서 360/390/768/1440px 6개 화면 가로 넘침 0px · 콘솔 오류 0 · 라이브 11개 경로 HTTP 200 · 라이브 HTML/JS 키 유출 0. **확인하지 못한 것**: 실제 휴대폰 기기, 카카오톡에서 공유 링크·이미지 미리보기가 실제로 뜨는지, v7.1/v7.2 화면의 시연 영상(공개 영상 `O9qTabTmy1M`은 v6 화면 그대로) |
| v7.3 (윤문체·개조식 문구 · 가로 탭) | Pickle(AI 어시스턴트)이 사용자 피드백(“말투가 윤문체와 개조식이 아니어서 어색하다”, “스크롤이 너무 길면 안 된다”)에 따라 홈·질문 카드·점검표·리포트·설명서 문구를 윤문체와 개조식으로 다듬고, 홈과 `/card`를 가로 탭 3개(`Tabs.tsx`)로 나눴다. **Pickle이 확인한 것**: `npm test` 66/66 · `npx tsc --noEmit` 0오류 · `npm run build` 성공 · 로컬 프로덕션에서 360/390/768/1440px 가로 넘침 0px · 390px 세로 길이 홈 1,964→1,286px·`/card` 2,687→1,650px · 탭 키보드 이동(← → Home End)·선택 변경 시 첫 탭 복귀 · 숨긴 패널의 문구·원문 링크 DOM 보존 · 라이브 11개 경로 HTTP 200 · 라이브 HTML/JS 키 유출 0. **확인하지 못한 것**: 실제 휴대폰 기기, 카카오톡에서 공유 링크·이미지 미리보기, v7.3 화면의 시연 영상(공개 영상 `O9qTabTmy1M`은 v6 화면 그대로) |
| v7.4 (첫 화면 질문·빈 결과·메타데이터) | Claude(AI)가 사용자가 정한 다섯 가지 요청에 따라 코드·테스트·문서를 고쳤다. **Claude가 확인한 것**: `npm test` 73/73 · `npx tsc --noEmit` 0오류 · `npm run build` 성공 · 8개 화면 × 360/390/768/1440px 가로 넘침 0px · 콘솔 오류 0 · axe 위반 0 · API가 빈 배열을 돌려주는 모의 응답에서 7개 주소의 빈 결과 화면 표시. **확인하지 못한 것**: 실제 API 키를 넣은 화면, 실제 휴대폰, 카카오톡 공유 미리보기, v7.4 화면의 시연 영상 |
| v7.5 (캠핑장 등록정보·답장 확인) | 사용자가 1등을 목표로 새 기능을 요청했고, Claude(AI)가 공공데이터 선택, 이름 맞추기 규칙, 화면, 답장 확인 규칙, 테스트, 문서를 만들었다. **Claude가 확인한 것**: `npm test` 81/81 · `npx tsc --noEmit` 0오류 · `npm run build` 성공 · 순위 50곳의 이름 맞추기 결과를 한 줄씩 읽음 · 모의 API 응답(정상, 429)에서 `/camp` 동작 · 가로 넘침 0px · axe 위반 0. **확인하지 못한 것**: 실제 API 키를 넣은 화면, 실제 휴대폰, 실제 업체의 답장, 등록 개수가 현장과 같은지 |
| v7.6 (경보 시험) | 사용자가 점수를 최대로 올려 달라고 요청했고, Claude(AI)가 v7.4 공개 심사평(65.2점)을 읽고 경보 시험 형식, 셈법, 마이크 판정, 화면, 테스트를 만들었다. **Claude가 확인한 것**: `npm test` 87/87 · `npx tsc --noEmit` 0오류 · `npm run build` 성공 · 브라우저의 가짜 마이크에 3,200Hz 경보음을 넣으면 잡고, 낮은 음이 섞인 소리를 넣으면 잡지 않음 · 가로 넘침 0px · axe 위반 0. **확인하지 못한 것**: 실제 휴대폰과 실제 화재감지기, 실제 API 키를 넣은 화면 |
| v7.7 (하룻밤 자 보기) | 사용자가 창의성을 더 높여 달라고 요청했고, Claude(AI)가 새벽 2시 체험 형식, 뽑기와 울림 규칙, 화면, 공유 링크, 테스트, 문서를 만들었다. **Claude가 확인한 것**: `npm test` 92/92 · `npx tsc --noEmit` 0오류 · `npm run build` 성공 · 울리는 밤과 조용한 밤을 브라우저에서 끝까지 진행 · 가로 넘침 0px · axe 위반 0. **확인하지 못한 것**: 실제 휴대폰의 소리와 진동, 카카오톡 공유 미리보기, 실제 API 키를 넣은 화면 |
| 숫자의 출처 | 답변 언급 수치는 `scripts/build-safety-report.mjs` → `src/data/safety-report.json` 에서, 캠핑장 개수는 `camp-registry.json` 에서만 나오며, 스냅샷 무결성 테스트가 합계·분모를 검사합니다. 판정이 키워드 기반이라는 한계와 실제 시설 안전을 보증하지 않는다는 점을 화면·README·`/llms.txt` 에 함께 적습니다 |
| 저장소에서 제외한 것 | `checks/` 스크린샷·검증 로그·원문 증거, `.genrank-cache/` API 응답 원시 캐시, `.env*`(키)는 공개 저장소 정리와 API 키 안전을 위해 저장소에 담지 않는다(`.env.example` 만 포함) |

---

## 매주 갱신

캠핑장 순위는 API에서 바로 읽으므로 화면은 저절로 바뀝니다. README 맨 위의 경보 시험 결과는 저장한 순위(2026-53주) 기준입니다. 야영장 등록 현황은 공공데이터포털의 새 파일(반기)이 나오면 `scripts/build-camp-registry.mjs`로 다시 만들고, 위 `/camp` 결과 문장의 숫자를 고칩니다.

`node scripts/build-safety-report.mjs`를 새 측정 주(일요일)에 실행하고 `safety-report.json`과 `safety-report.prev.json`을 함께 커밋합니다. 이때 README의 결과 예시 표도 새 수치로 고쳐야 테스트가 통과합니다.
