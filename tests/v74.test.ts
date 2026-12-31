/**
 * v7.4 — 빈 결과 화면 · 첫 화면 질문 미리 보기 · 장소 목록 · 경로별 메타데이터.
 * README 의 테스트 수와 메타데이터 표가 코드와 맞는지도 함께 검사한다.
 */
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

import {
  answersEmptyCopy, categoryQuestionsEmptyCopy, placeEmptyCopy, rankingsEmptyCopy, regionEmptyCopy,
  searchEmpty, searchEmptyCopy, subjectParticle, type EmptyCopy,
} from '../src/lib/empty-state.ts'
import { analyzeResponses, topicsByIds } from '../src/lib/safety-gap.ts'
import { buildQuestionCard, cardItemSource, cardMessage, silentTopics } from '../src/lib/question-card.ts'
import type { SafetyReportSnapshot } from '../src/lib/safety-report.ts'

const root = join(import.meta.dirname, '..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')
const snapshot = JSON.parse(read('src/data/safety-report.json')) as SafetyReportSnapshot

/** 메타데이터를 가진 화면 라우트 13개: [주소, 파일] */
const ROUTES: Array<[string, string]> = [
  ['/', 'src/app/page.tsx'],
  ['/card', 'src/app/card/page.tsx'],
  ['/quick/[type]', 'src/app/quick/[type]/page.tsx'],
  ['/check/[slug]', 'src/app/check/[slug]/page.tsx'],
  ['/c/[key]', 'src/app/c/[key]/page.tsx'],
  ['/c/[key]/r/[region]', 'src/app/c/[key]/r/[region]/page.tsx'],
  ['/p/[slug]', 'src/app/p/[slug]/page.tsx'],
  ['/r/[region]', 'src/app/r/[region]/page.tsx'],
  ['/search', 'src/app/search/page.tsx'],
  ['/report', 'src/app/report/page.tsx'],
  ['/guide', 'src/app/guide/page.tsx'],
  ['/camp', 'src/app/camp/page.tsx'],
  ['/alarm', 'src/app/alarm/page.tsx'],
  ['/night', 'src/app/night/page.tsx'],
]

test('v7.4 빈 결과: 검색 0건은 네 갈래로 나누고, 불러오기 실패는 0건으로 보지 않는다', () => {
  const v = (query: string, categories: number, entities: number, failed = false) => searchEmpty({ query, categories, entities, failed })
  assert.equal(v('', 0, 0), null)
  assert.equal(v(' 숙 ', 0, 0), 'too-short')
  assert.equal(v('없는곳', 0, 0), 'all')
  assert.equal(v('호텔', 0, 3), 'categories')
  assert.equal(v('호텔', 2, 0), 'entities')
  assert.equal(v('호텔', 2, 3), null)
  assert.equal(v('없는곳', 0, 0, true), null)
  assert.ok(searchEmptyCopy('all', '없는곳').title.includes('없는곳'))
})

test('v7.4 빈 결과: 모든 안내에 뱃지·이유·다음에 누를 곳이 있고, 안전하다고 읽힐 말이 없다', () => {
  const all: EmptyCopy[] = [
    ...(['too-short', 'all', 'categories', 'entities'] as const).map((k) => searchEmptyCopy(k, '호텔')),
    categoryQuestionsEmptyCopy('식당', 'dining'), categoryQuestionsEmptyCopy('기타', 'generic'), rankingsEmptyCopy('식당'),
    regionEmptyCopy('서울특별시', 0), regionEmptyCopy('부산광역시', 12),
    answersEmptyCopy('stay'), answersEmptyCopy(null), placeEmptyCopy('바다호텔', 'stay'), placeEmptyCopy('A', null),
  ]
  for (const c of all) {
    assert.ok(c.badge && c.title && c.body.length > 10, c.title)
    assert.ok(c.actions.length > 0, c.title)
    for (const a of c.actions) assert.match(a.href, /^\/(?!\/)/)
    assert.doesNotMatch(c.title + c.body, /안전합니다|문제없|이상 없/)
  }
  // 지역: 측정이 아예 없을 때와, 다루는 유형이 아닐 때의 이유가 다르다
  assert.notEqual(regionEmptyCopy('부산', 0).title, regionEmptyCopy('부산', 12).title)
  assert.ok(regionEmptyCopy('부산', 12).body.includes('12개'))
  assert.equal(answersEmptyCopy('stay').actions[0].href, '/quick/stay')
  assert.equal(subjectParticle('호텔'), '이')
  assert.equal(subjectParticle('펜션 바다'), '가')
  assert.equal(subjectParticle('HOTEL'), '이(가)')
})

test('v7.4 빈 결과: AI 답변이 빈 배열이면 미언급 0건이 아니라 판정 없음으로 남는다', () => {
  const topics = topicsByIds(['fire-exit', 'child'])
  const empty = analyzeResponses([], topics)
  assert.equal(empty.answersOk, 0)
  assert.equal(empty.absentCount, 0)
  assert.equal(empty.coverage, null)
  assert.ok(empty.findings.every((f) => f.state === 'no_data'))
  // 화면은 answersOk 0 을 숫자 문장 대신 빈 결과 안내로 바꾼다
  assert.match(read('src/app/check/[slug]/page.tsx'), /report\.answersOk === 0 \? <EmptyState copy=\{answersEmptyCopy/)
  assert.match(read('src/app/p/[slug]/page.tsx'), /<EmptyState copy=\{placeEmptyCopy/)
  assert.match(read('src/app/r/[region]/page.tsx'), /view\.leaves\.length === 0 \? \(\s*<EmptyState copy=\{regionEmptyCopy/)
  assert.match(read('src/app/search/page.tsx'), /<EmptyState copy=\{searchEmptyCopy\(empty, query\)\}/)
  const category = read('src/components/CategoryView.tsx')
  assert.match(category, /view\.questionsFailed \?/)
  assert.match(category, /<EmptyState copy=\{categoryQuestionsEmptyCopy/)
  assert.match(category, /<EmptyState compact copy=\{rankingsEmptyCopy/)
})

test('v7.4 첫 화면: 고르기 전에 아이·숙소 질문 문장 3개와 수치, 원문 링크가 기본 탭에 있다', () => {
  const card = buildQuestionCard(snapshot, { places: ['stay'], who: ['kid'] })
  assert.equal(card.items.length, 3)
  for (const i of card.items) {
    assert.match(i.ask, /\?$/)
    assert.match(cardItemSource(i).href, /^https:\/\/www\.genrank\.com\/ko-kr\/(q|c)\//)
    assert.ok(cardMessage(card).includes(i.ask))
  }
  const ticket = read('src/components/HomeTicket.tsx')
  assert.match(ticket, /HOME_EXAMPLE: CardChoice = \{ places: \['stay'\], who: \['kid'\] \}/)
  assert.ok(ticket.includes('{i.ask}'))
  assert.ok(ticket.indexOf('{i.mentioned}') < ticket.indexOf('<RowSource href={src.href}'))
  assert.ok(ticket.includes('<CopyAskButton'))
  // 질문 미리 보기는 첫 번째(기본으로 열리는) 탭에 있다
  const home = read('src/app/page.tsx')
  assert.ok(home.indexOf('<HomeTicket') < home.indexOf("label: 'AI 사각지대'"))
  assert.match(read('src/components/Tabs.tsx'), /defaultIndex = 0/)
})

test('v7.4 디자인: 장소는 숫자 타일 대신 이름 목록이고, 왼쪽 강조 띠가 없다', () => {
  const css = read('src/app/globals.css')
  assert.doesNotMatch(css, /\.place-(card|cell|gap|src)\b(?!s)/)
  assert.doesNotMatch(css, /border-left:\s*[2-9]px solid/)
  assert.match(css, /\.quick-tip \{[^}]*border: 1px solid var\(--ink\)/)
  for (const w of ['max-width: 390px', 'max-width: 360px', 'min-width: 768px', 'min-width: 1440px']) assert.ok(css.includes(w), w)
  assert.ok(read('src/components/QuickCheck.tsx').includes('className="label-badge"'))

  // 장소별 목록의 항목 이름은 스냅샷에서 센 수와 맞는다
  const rows = silentTopics(snapshot)
  assert.equal(rows.length, 8)
  for (const r of rows) assert.equal(r.names.length, r.silent, r.id)
})

test('v7.4 메타데이터: 화면 라우트 14개가 generateMetadata 로 제목·설명·공유 이미지를 만들고 README 표에 있다', () => {
  const readme = read('README.md')
  for (const [path, file] of ROUTES) {
    const src = read(file)
    assert.match(src, /export (async )?function generateMetadata/, file)
    assert.match(src, /description/, file)
    assert.match(src, /canonical/, file)
    assert.match(src, /openGraph:[\s\S]*?images: \[og\]/, file)
    assert.ok(readme.includes(`| \`${path}\` |`), `README 표에 ${path} 없음`)
  }
  // 새 화면을 만들고 표에 빠뜨리면 실패한다
  const pages = (readdirSync(join(root, 'src/app'), { recursive: true }) as string[]).filter((p) => p.endsWith('page.tsx'))
  assert.equal(pages.length, ROUTES.length)
  assert.match(read('next.config.ts'), /htmlLimitedBots: \/\.\*\//)
})

test('v7.4 README: 테스트 수가 실제와 같고, .env.example 이 있으며 실제 키 파일은 없다', () => {
  const count = readdirSync(join(root, 'tests'))
    .filter((f) => f.endsWith('.test.ts'))
    .reduce((n, f) => n + (read(`tests/${f}`).match(/^test\(/gm) ?? []).length, 0)
  const readme = read('README.md')
  assert.ok(readme.includes(`${count}/${count} 통과`), `README 에 ${count}/${count} 통과 없음`)
  assert.ok(existsSync(join(root, '.env.example')))
  assert.match(read('.env.example'), /^GENRANK_API_KEY=\s*$/m)
  assert.ok(readme.includes('EmptyState'))
})
