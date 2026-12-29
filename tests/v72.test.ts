/**
 * v7.2 — 데이터 행 옆 GenRank.com 원문 링크 · README 디자인 시스템 절.
 * 링크 주소가 실제 스냅샷의 질문(또는 그 장소 유형의 카테고리)과 맞는지,
 * 수치 줄마다 링크가 붙어 있는지, README 수치·팔레트가 CSS·실제 테스트 수와 맞는지 검사한다.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

import { PLACE_TYPES, placeTypeById, type PlaceTypeId } from '../src/lib/place-types.ts'
import { buildQuestionCard, cardItemSource, type CardChoice } from '../src/lib/question-card.ts'
import { quickItems } from '../src/lib/quick-check.ts'
import { genrankCategoryLink, genrankQuestionLink, representativeQuestionForTopic } from '../src/lib/genrank-links.ts'
import type { SafetyReportSnapshot } from '../src/lib/safety-report.ts'

const root = join(import.meta.dirname, '..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')
const snapshot = JSON.parse(read('src/data/safety-report.json')) as SafetyReportSnapshot

const WHOS = [['kid'], ['parent'], ['kid', 'parent']] as CardChoice['who'][]
const PAIRS: PlaceTypeId[][] = PLACE_TYPES.flatMap((a, i) => [[a.id], ...PLACE_TYPES.slice(i + 1).map((b) => [a.id, b.id])])

test('v7.2 스냅샷: 모든 장소 유형 × 안전 항목(61쌍)에 대표 질문이 있고, 그 유형의 실제 질문이다', () => {
  let count = 0
  for (const pt of snapshot.byPlaceType) {
    const slugs = new Set(pt.questions.map((q) => q.slug))
    for (const t of pt.byTopic) {
      const ex = pt.topicExamples?.[t.topicId]
      assert.ok(ex, `${pt.id}/${t.topicId} 대표 질문 없음`)
      assert.ok(slugs.has(ex.slug), `${pt.id}/${t.topicId} → ${ex.slug} 가 이 유형 질문이 아님`)
      assert.ok(ex.text.length > 0 && ex.missing > 0)
      assert.equal(genrankQuestionLink(ex.slug), `https://www.genrank.com/ko-kr/q/${ex.slug}`)
      count += 1
    }
  }
  assert.equal(count, 61)
  // 리포트 15개 항목 순위에도 대표 질문 링크가 있다
  for (const t of snapshot.byTopic) {
    const ex = representativeQuestionForTopic(snapshot, t.topicId)
    assert.ok(ex && ex.slug, t.topicId)
  }
})

test('v7.2 질문 카드: 모든 조합의 항목이 조건에 맞는 원문 링크(질문 또는 그 장소 유형 카테고리)를 가진다', () => {
  let questionLinks = 0
  let categoryLinks = 0
  for (const places of PAIRS) {
    for (const who of WHOS) {
      const card = buildQuestionCard(snapshot, { places, who })
      for (const item of card.items) {
        assert.ok(places.includes(item.sourcePlaceType), `${places.join('+')}/${item.topicId}`)
        const src = cardItemSource(item)
        if (item.exampleSlug) {
          questionLinks += 1
          assert.equal(src.isQuestion, true)
          assert.equal(src.href, `https://www.genrank.com/ko-kr/q/${item.exampleSlug}`)
          // 대표 질문은 고른 장소 중 하나의 질문이어야 한다
          assert.ok(places.some((id) => snapshot.byPlaceType.find((p) => p.id === id)!.questions.some((q) => q.slug === item.exampleSlug)))
        } else {
          categoryLinks += 1
          assert.equal(src.isQuestion, false)
          assert.equal(src.href, genrankCategoryLink(placeTypeById(item.sourcePlaceType)!.categoryKey))
        }
        assert.match(src.href, /^https:\/\/www\.genrank\.com\/ko-kr\/(q|c)\//)
      }
    }
  }
  // 대표 질문이 있으면 질문 원문으로, 없으면(예: 대표 질문이 없는 합성 데이터) 그 장소 유형 카테고리로 간다
  assert.equal(questionLinks, 324)
  assert.equal(categoryLinks, 0)
  const fallback = cardItemSource({ exampleSlug: null, exampleText: null, sourcePlaceType: 'stay' })
  assert.equal(fallback.isQuestion, false)
  assert.equal(fallback.href, genrankCategoryLink('places-accommodations'))
  assert.match(fallback.href, /^https:\/\/www\.genrank\.com\/ko-kr\/c\//)
})

test('v7.2 빠른 점검표: 유형 8곳의 모든 항목이 그 항목을 가장 많이 빠뜨린 질문 원문 링크를 가진다', () => {
  let count = 0
  for (const pt of PLACE_TYPES) {
    const row = snapshot.byPlaceType.find((r) => r.id === pt.id)!
    const items = quickItems(snapshot, pt.id)
    assert.equal(items.length, pt.topicIds.length)
    for (const item of items) {
      assert.ok(item.exampleSlug, `${pt.id}/${item.id}`)
      assert.equal(item.exampleSlug, row.topicExamples![item.id].slug)
      assert.equal(item.exampleText, row.topicExamples![item.id].text)
      count += 1
    }
  }
  assert.equal(count, 61)
})

test('v7.2 화면 코드: 홈·질문 카드·점검표·리포트·점검표 항목 줄마다 RowSource(원문 링크)가 붙어 있다', () => {
  const ui = read('src/components/ui.tsx')
  assert.match(ui, /export function RowSource/)
  assert.match(ui, /target="_blank"/)
  assert.match(ui, /rel="noopener noreferrer"/)
  assert.match(ui, /GenRank\.com \$\{what\} 원문 보기/)

  const wired: Array<[string, RegExp]> = [
    ['src/components/PlacePicker.tsx', /genrankCategoryLink\(p\.categoryKey\)/],
    ['src/components/BlindSpotBar.tsx', /genrankQuestionLink\(ex\.slug\)/],
    ['src/components/HomeTicket.tsx', /<RowSource href=\{src\.href\}/],
    ['src/components/QuestionTicket.tsx', /<RowSource href=\{src\.href\}/],
    ['src/components/QuickCheck.tsx', /<RowSource href=\{srcHref\}/],
    ['src/app/check/[slug]/page.tsx', /<RowSource href=\{genrankQuestionLink\(view\.slug\)\}/],
    ['src/app/report/page.tsx', /<RowSource[\s\S]*?className="topic-rank-src"/],
  ]
  for (const [file, pattern] of wired) assert.match(read(file), pattern, file)
  // 장소 카드 칸은 카드 링크와 원문 링크가 서로 중첩된 <a>가 아니어야 한다 (HTML 규칙)
  const picker = read('src/components/PlacePicker.tsx')
  assert.match(picker, /<div key=\{p\.id\} className=\{`place-cell/)
  assert.ok(!/<Link[^>]*>[\s\S]*?<RowSource[\s\S]*?<\/Link>/.test(picker))
})

test('v7.2 README: 디자인 시스템 절의 팔레트·기준점이 CSS와 같고, AI 도구 활용 범위의 옛 테스트 수(29/29)가 없다', () => {
  const readme = read('README.md')
  const css = read('src/app/globals.css')
  assert.ok(readme.includes('디자인 시스템 · 화면 구성 및 반응형 검증'))
  for (const hex of ['#FAF4E8', '#FFFDF7', '#EFE5D2', '#1C1917', '#57514A', '#6B655D', '#C2410C', '#FFEDD8', '#047857']) {
    assert.ok(readme.toUpperCase().includes(hex), `README 에 ${hex} 없음`)
    assert.ok(css.toLowerCase().includes(hex.toLowerCase()), `globals.css 에 ${hex} 없음`)
  }
  assert.ok(readme.includes('360 · 390 · 768 · 1440px') || readme.includes('360 / 390 / 768 / 1440'))
  assert.ok(readme.includes('가로 넘침 0'))
  for (const f of ['home-390.png', 'card-390.png', 'quick-390.png', 'share-card.png', 'home-1440.png']) {
    assert.ok(readme.includes(`docs/screens/${f}`), f)
  }
  assert.ok(!readme.includes('29/29'), '옛 테스트 수 29/29 가 남아 있다')
  assert.ok(readme.includes('61/61'), '현재 테스트 수 61/61 이 README 에 없다')
  // v7.1·v7.2 행이 AI 도구 활용 범위 표에 있다
  assert.ok(readme.includes('| v7.1 '))
  assert.ok(readme.includes('| v7.2 '))
  assert.ok(readme.includes('실제 휴대폰'))
  assert.ok(readme.includes('카카오톡'))
  assert.ok(readme.includes('v6 화면'))
})
