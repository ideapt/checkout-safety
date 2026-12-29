import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  addDaysYmd,
  alarmStartUtc,
  buildDepartureAlarmIcs,
  icsEscapeText,
  icsFileName,
  icsFoldLine,
  icsUtcStamp,
} from '../src/lib/ics.ts'
import {
  GENRANK_LINK_MAP,
  genrankCategoryLink,
  genrankCategoryRegionLink,
  genrankEntityLink,
  genrankHomeLink,
  genrankQuestionLink,
  representativeQuestionForTopic,
} from '../src/lib/genrank-links.ts'
import { OG_VERSION, ogImageEntry, ogImageUrl, parseOgCard } from '../src/lib/og.ts'
import {
  RECENT_KEY,
  parseRecent,
  recentProgressText,
  relativeTimeKo,
  serializeRecent,
} from '../src/lib/recent-check.ts'
import { PLACE_TYPES } from '../src/lib/place-types.ts'
import type { SafetyReportSnapshot } from '../src/lib/safety-report.ts'

const snapshot = JSON.parse(
  readFileSync(new URL('../src/data/safety-report.json', import.meta.url), 'utf8'),
) as SafetyReportSnapshot

/* ------------------------------------------------------------------ */
/* .ics 출발 전날 알림                                                  */
/* ------------------------------------------------------------------ */

test('ICS: 출발일 전날 20:00 KST(= 11:00 UTC)에 시작하는 30분 일정과 알람', () => {
  assert.equal(icsUtcStamp(alarmStartUtc('2027-01-20')), '20270119T110000Z')
  assert.equal(icsUtcStamp(alarmStartUtc('2027-01-01')), '20261231T110000Z') // 해 넘김
  assert.equal(addDaysYmd('2027-01-20', -1), '2027-01-19')
  assert.equal(addDaysYmd('2027-03-01', -1), '2027-02-28')

  const ics = buildDepartureAlarmIcs({
    departureDate: '2027-01-20',
    label: '숙소',
    pageUrl: 'https://checkout-safety.vercel.app/quick/stay',
    seed: 'quick-stay',
    now: new Date('2026-12-28T10:00:00Z'),
  })
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'))
  assert.ok(ics.endsWith('\r\n'))
  assert.ok(ics.includes('\r\nDTSTART:20270119T110000Z\r\n'))
  assert.ok(ics.includes('\r\nDTEND:20270119T113000Z\r\n'))
  assert.ok(ics.includes('\r\nDTSTAMP:20261228T100000Z\r\n'))
  assert.ok(ics.includes('\r\nUID:departure-check-quick-stay-2027-01-20@checkout-safety.vercel.app\r\n'))
  assert.ok(ics.includes('\r\nSUMMARY:출발 전날 안전 점검 — 숙소\r\n'))
  assert.ok(ics.includes('\r\nURL:https://checkout-safety.vercel.app/quick/stay\r\n'))
  assert.ok(ics.includes('BEGIN:VALARM\r\nACTION:DISPLAY\r\n'))
  assert.ok(ics.includes('TRIGGER:PT0M'))
  // CRLF 만 쓴다 (CRLF 아닌 LF 없음)
  assert.equal(ics.replace(/\r\n/g, '').includes('\n'), false)
})

test('ICS: TEXT 이스케이프와 75옥텟 줄 접기(RFC 5545)', () => {
  assert.equal(icsEscapeText('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne')
  const long = '점검표: ' + '가나다라마바사아자차카타파하'.repeat(8)
  const folded = icsFoldLine(`DESCRIPTION:${long}`)
  const lines = folded.split('\r\n')
  assert.ok(lines.length > 1)
  for (const line of lines) {
    assert.ok(Buffer.byteLength(line, 'utf8') <= 75, `${line} (${Buffer.byteLength(line, 'utf8')} bytes)`)
  }
  // 이어지는 줄은 공백으로 시작하고, 펼치면 원래 문자열과 같다
  assert.ok(lines.slice(1).every((l) => l.startsWith(' ')))
  assert.equal(lines.map((l, i) => (i === 0 ? l : l.slice(1))).join(''), `DESCRIPTION:${long}`)
  // 한글 중간이 깨지지 않는다 (치환 문자 없음)
  assert.equal(folded.includes('\uFFFD'), false)

  const ics = buildDepartureAlarmIcs({
    departureDate: '2027-01-20',
    label: '식당, 카페; "테스트"',
    pageUrl: 'https://checkout-safety.vercel.app/check?x=1&y=2',
    seed: 'check-dining-x',
    now: new Date('2026-12-28T10:00:00Z'),
  })
  for (const line of ics.split('\r\n')) {
    assert.ok(Buffer.byteLength(line, 'utf8') <= 75)
  }
  assert.ok(ics.includes('SUMMARY:출발 전날 안전 점검 — 식당\\, 카페\\; "테스트"'))
})

test('ICS: 잘못된 출발일은 거부하고, 파일 이름은 안전한 문자만 쓴다', () => {
  assert.throws(() =>
    buildDepartureAlarmIcs({ departureDate: '2027-02-30', label: '숙소', pageUrl: 'https://x/y', seed: 's' }),
  )
  assert.throws(() =>
    buildDepartureAlarmIcs({ departureDate: 'tomorrow', label: '숙소', pageUrl: 'https://x/y', seed: 's' }),
  )
  assert.equal(icsFileName('quick-stay', '2027-01-20'), 'checkout-safety-quick-stay-2027-01-20.ics')
  assert.match(icsFileName('check/../../etc', '2027-01-20'), /^checkout-safety-[a-z0-9-]+-2027-01-20\.ics$/)
})

/* ------------------------------------------------------------------ */
/* GenRank.com 원문 딥링크 매핑                                         */
/* ------------------------------------------------------------------ */

test('GenRank 원문 링크: 카테고리·지역·질문·장소 모두 공개 사이트 주소 규칙을 따른다', () => {
  assert.equal(genrankCategoryLink('places-accommodations'), 'https://www.genrank.com/ko-kr/c/places-accommodations')
  assert.equal(genrankCategoryRegionLink('places-dining', 'busan'), 'https://www.genrank.com/ko-kr/c/places-dining/r/busan')
  assert.equal(genrankQuestionLink('accommodations-best-pet-friendly'), 'https://www.genrank.com/ko-kr/q/accommodations-best-pet-friendly')
  assert.equal(genrankEntityLink('signiel-seoul'), 'https://www.genrank.com/ko-kr/e/signiel-seoul')
  assert.equal(genrankHomeLink(), 'https://www.genrank.com/ko-kr')
  assert.equal(genrankHomeLink('en'), 'https://www.genrank.com/en-us')
  // 슬러그는 URL 인코딩된다
  assert.equal(genrankEntityLink('송정3대국밥-busan'), 'https://www.genrank.com/ko-kr/e/%EC%86%A1%EC%A0%953%EB%8C%80%EA%B5%AD%EB%B0%A5-busan')
})

test('GenRank 원문 링크: 매핑표에 4종이 있고, 모든 장소 유형 카테고리 key 가 유효한 주소를 만든다', () => {
  assert.deepEqual(GENRANK_LINK_MAP.map((m) => m.kind).sort(), ['category', 'categoryRegion', 'entity', 'question'])
  for (const m of GENRANK_LINK_MAP) {
    assert.ok(m.example.startsWith('https://www.genrank.com/ko-kr/'), m.example)
    assert.ok(m.usedOn.length > 0)
  }
  for (const pt of PLACE_TYPES) {
    assert.equal(genrankCategoryLink(pt.categoryKey), `https://www.genrank.com/ko-kr/c/${pt.categoryKey}`)
  }
})

test('홈 핵심 통계(비상구·위생·주차)마다 실제 질문 원문 링크를 찾는다', () => {
  const topics = snapshot.hero.universalTopics
  assert.deepEqual(topics.map((t) => t.topicId), ['fire-exit', 'hygiene', 'parking'])
  for (const t of topics) {
    const ex = representativeQuestionForTopic(snapshot, t.topicId)
    assert.ok(ex, t.topicId)
    assert.ok(ex!.slug.length > 0)
    assert.ok(snapshot.byPlaceType.some((p) => p.questions.some((q) => q.slug === ex!.slug)))
    assert.match(genrankQuestionLink(ex!.slug), /^https:\/\/www\.genrank\.com\/ko-kr\/q\//)
  }
  assert.equal(representativeQuestionForTopic(snapshot, 'nope'), null)
})

/* ------------------------------------------------------------------ */
/* 동적 OG 이미지 파라미터                                              */
/* ------------------------------------------------------------------ */

test('OG: 페이지 카드 → /api/og 주소 → 같은 카드로 되읽힌다', () => {
  const url = ogImageUrl({
    kind: 'quick',
    kicker: '숙소 안전 점검표',
    title: 'AI가 가장 적게 말한 항목: 비상구·피난로',
    stat: '0.0%',
    statLabel: '‘비상구’ 언급률 · 0/468',
    sub: '안전 항목 11개 · 질문 8개',
    badge: '매주 갱신 · 2026-53주 실측',
  })
  assert.ok(url.startsWith('/api/og?'))
  const qs = new URLSearchParams(url.split('?')[1])
  assert.equal(qs.get('k'), 'quick')
  assert.equal(qs.get('v'), OG_VERSION)
  const back = parseOgCard(qs)
  assert.equal(back.kind, 'quick')
  assert.equal(back.kicker, '숙소 안전 점검표')
  assert.equal(back.title, 'AI가 가장 적게 말한 항목: 비상구·피난로')
  assert.equal(back.stat, '0.0%')
  assert.equal(back.badge, '매주 갱신 · 2026-53주 실측')

  const entry = ogImageEntry({ kind: 'home', title: '어디 가세요?' })
  assert.equal(entry.width, 1200)
  assert.equal(entry.height, 630)
  assert.equal(entry.url, ogImageUrl({ kind: 'home', title: '어디 가세요?' }))
})

test('OG: 알 수 없는 kind 는 home 으로, 제어문자·꺾쇠는 지우고 긴 문장은 줄인다', () => {
  const card = parseOgCard(new URLSearchParams('k=<script>&t=' + encodeURIComponent('<b>제목</b>\u0000' + '가'.repeat(200))))
  assert.equal(card.kind, 'home')
  assert.equal(card.title.includes('<'), false)
  assert.equal(card.title.includes('>'), false)
  assert.ok([...card.title].length <= 96)
  assert.ok(card.title.endsWith('…'))
  assert.equal(card.badge, '매주 측정 · GenRank.com')
  // 페이지마다 주소가 다르다 (kind·제목·수치)
  const a = ogImageUrl({ kind: 'quick', title: '숙소 안전 점검표' })
  const b = ogImageUrl({ kind: 'quick', title: '식당 안전 점검표' })
  assert.notEqual(a, b)
})

/* ------------------------------------------------------------------ */
/* 최근 점검 이어 보기(localStorage)                                    */
/* ------------------------------------------------------------------ */

test('최근 점검: 저장 → 읽기 왕복, 깨진 값·외부 주소는 거부', () => {
  assert.equal(RECENT_KEY, 'precheck:recent:v1')
  const record = {
    kind: 'quick' as const,
    href: '/quick/stay',
    label: '숙소 안전 점검',
    done: 3,
    total: 11,
    updatedAt: 1_800_000_000_000,
    weekStart: '2026-12-27',
  }
  assert.deepEqual(parseRecent(serializeRecent(record)), record)
  assert.equal(parseRecent(null), null)
  assert.equal(parseRecent('not json'), null)
  assert.equal(parseRecent('{"kind":"quick"}'), null)
  assert.equal(parseRecent(JSON.stringify({ ...record, href: 'https://evil.example/' })), null)
  assert.equal(parseRecent(JSON.stringify({ ...record, href: '//evil.example' })), null)
  assert.equal(parseRecent(JSON.stringify({ ...record, kind: 'other' })), null)
  // done 이 total 을 넘지 않는다
  assert.equal(parseRecent(JSON.stringify({ ...record, done: 99 }))?.done, 11)
})

test('최근 점검: 진행 문구와 상대 시각', () => {
  assert.equal(recentProgressText({ kind: 'quick', done: 3, total: 11 }), '3/11 답함')
  assert.equal(recentProgressText({ kind: 'check', done: 2, total: 9 }), '2/9 확인함')
  assert.equal(recentProgressText({ kind: 'quick', done: 0, total: 0 }), '진행 기록 없음')
  const now = 1_800_000_000_000
  assert.equal(relativeTimeKo(now - 30_000, now), '방금 전')
  assert.equal(relativeTimeKo(now - 5 * 60_000, now), '5분 전')
  assert.equal(relativeTimeKo(now - 3 * 3_600_000, now), '3시간 전')
  assert.equal(relativeTimeKo(now - 2 * 86_400_000, now), '2일 전')
  assert.equal(relativeTimeKo(now - 40 * 86_400_000, now), '오래 전')
})
