# 지난 판 기록

## v6 변경 요약

| 항목 | v6 반영 |
| --- | --- |
| **GenRank.com 연결 +4.2** — “홈·설명서 링크뿐, 자료별 원문 링크 없음” | `src/lib/genrank-links.ts` 매핑표 + 홈·`/quick/{type}`·`/check/{slug}`·`/c/{key}`·`/c/{key}/r/{region}`·`/p/{slug}`·`/r/{region}`·`/search`·`/report` 모든 카드·표에 원문 딥링크. 샘플 URL 5개는 브라우저로 실제 페이지 열림 확인(카테고리 `/ko-kr/c/places-accommodations`, 질문 `/ko-kr/q/accommodations-best-pet-friendly`, 장소 `/ko-kr/e/signiel-seoul` 등) |
| **사용자와 문제 +3.3** — “재방문 이유·알림 장치가 안 보임” | `.ics` 출발 전날 알림(`DepartureAlarm` + `lib/ics.ts`) · `localStorage` 최근 점검 이어 보기(`RecentCheckBar` + `lib/recent-check.ts`) · 주간 갱신 배지(`WeeklyBadge`) |
| **검색 노출 +2** — “페이지마다 메타 설정 코드가 없음” | 10개 라우트 전부 `generateMetadata`(고유 title·description·canonical·og:image) + `/api/og` 동적 1200×630 PNG(`lib/og.ts`, 한글 폰트 부분집합 내장) |
| **디자인과 만듦새 +3.3** · **독창성 +3.3** | 홈 첫 화면 실측 사각지대 미니 비교 바(비상구 0.0% · 위생 9.6% · 주차 9.6%) · `360 / 390 / 768 / 1440px` 반응형 기준점과 `safe-area` 여백을 CSS에 명시(`globals.css` v6 블록) · README 상단 4줄 요약 |

- 새 단위 테스트 `tests/v6.test.ts` 10건 추가 → `npm test` **44/44 통과**. `npm run build` 성공. `/api/og` 응답 200·1200×630 PNG.
- 로컬 검증: `python3 scripts/v6_verify.py` → `checks/v6-verify.json` (360/390/768/1440px 가로 넘침 0 · 라우트 10개 200 · og:image 10개 모두 다름 · `.ics` 다운로드·최근 점검 바 동작).
- v6 당시에는 v5의 단일 화면 구조(`어디 가세요?` + 4×2 카드, v7.4에서 교체, 햇빛 크림·웜 오렌지 무드, 마우스 오버/탭 법령 팝오버)는 그대로 유지했습니다.
