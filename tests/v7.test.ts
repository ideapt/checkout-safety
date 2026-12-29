/**
 * v7 — 예약 전 질문 카드 · 지난주 비교 · 공개 문서의 수치가 실측 스냅샷과 같은지.
 * 기대값은 손으로 적지 않고 src/data/safety-report.json 에서 다시 계산해 비교한다.
 */
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

import { PLACE_TYPES, type PlaceTypeId } from '../src/lib/place-types.ts'
import {
  buildQuestionCard, cardMessage, cardTitle, CARD_SIZE, choiceQuery, parseChoice, silentTopics, togglePlace,
  toggleWho, WHO, type WhoId,
} from '../src/lib/question-card.ts'
import { TOPIC_BY_ID } from '../src/lib/safety-gap.ts'
import type { SafetyReportSnapshot } from '../src/lib/safety-report.ts'
import { weekChange } from '../src/lib/week-change.ts'

const root = join(import.meta.dirname, '..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')
const snapshot = JSON.parse(read('src/data/safety-report.json')) as SafetyReportSnapshot

const WHOS: WhoId[][] = [['kid'], ['parent'], ['kid', 'parent']]
const PAIRS: PlaceTypeId[][] = PLACE_TYPES.flatMap((a, i) => [[a.id], ...PLACE_TYPES.slice(i + 1).map((b) => [a.id, b.id])])

test('질문 카드: 모든 조합(108가지)에서 질문 3개, 수치는 스냅샷의 합과 같다', () => {
  let checked = 0
  for (const places of PAIRS) {
    for (const who of WHOS) {
      const card = buildQuestionCard(snapshot, { places, who })
      assert.equal(card.items.length, CARD_SIZE)
      assert.equal(new Set(card.items.map((i) => i.topicId)).size, CARD_SIZE)
      for (const item of card.items) {
        const cells = places.flatMap(
          (id) => snapshot.byPlaceType.find((r) => r.id === id)!.byTopic.find((t) => t.topicId === item.topicId) ?? [],
        )
        assert.equal(item.places.length, cells.length)
        assert.equal(item.label, TOPIC_BY_ID[item.topicId].label)
        assert.equal(item.answers, cells.reduce((s, c) => s + c.assessed, 0))
        assert.equal(item.mentioned, cells.reduce((s, c) => s + c.mentioned, 0))
      }
      checked += 1
    }
  }
  assert.equal(checked, 108)
})

test('질문 카드: 누구와 가는지에 따라 질문이 달라진다', () => {
  const ids = (who: WhoId[]) => buildQuestionCard(snapshot, { places: ['stay'], who }).items.map((i) => i.topicId)
  assert.ok(ids(['kid']).includes(WHO.kid.topics[0]))
  assert.ok(ids(['parent']).includes(WHO.parent.topics[0]))
  assert.notDeepEqual(ids(['kid']), ids(['parent']))
})

test('질문 카드: 측정값이 바뀌면 고르는 항목과 숫자도 바뀐다', () => {
  const next = structuredClone(snapshot)
  const stay = next.byPlaceType.find((r) => r.id === 'stay')!
  const exit = stay.byTopic.find((t) => t.topicId === 'fire-exit')!
  exit.mentioned = exit.assessed
  const ids = (s: SafetyReportSnapshot) => buildQuestionCard(s, { places: ['stay'], who: ['kid'] }).items.map((i) => i.topicId)
  assert.ok(ids(snapshot).includes('fire-exit'))
  assert.ok(!ids(next).includes('fire-exit'))
})

test('질문 카드: 주소는 아는 값만 받고, 고르기는 최소 하나·장소는 두 곳까지', () => {
  assert.deepEqual(parseChoice('stay,<script>,dining,cafe', 'kid,x'), { places: ['stay', 'dining'], who: ['kid'] })
  assert.deepEqual(parseChoice(undefined, ''), { places: ['stay'], who: ['kid'] })
  const c = parseChoice('stay,dining', 'kid,parent')
  assert.deepEqual(parseChoice(...(Object.values(Object.fromEntries(new URLSearchParams(choiceQuery(c)))) as [string, string])), c)
  assert.deepEqual(togglePlace(c, 'cafe').places, ['dining', 'cafe'])
  assert.deepEqual(togglePlace({ ...c, places: ['stay'] }, 'stay').places, ['stay'])
  assert.deepEqual(toggleWho({ ...c, who: ['kid'] }, 'kid').who, ['kid'])
})

test('질문 카드: 업체에 보내는 글에 질문 3개가 모두 들어간다', () => {
  const card = buildQuestionCard(snapshot, { places: ['stay'], who: ['kid', 'parent'] })
  for (const i of card.items) assert.ok(cardMessage(card).includes(i.ask))
  assert.equal(cardTitle(card), '아이·부모님과 숙소 가기 전')
})

test('장소별 빈칸 수는 언급 0건인 항목 수와 같다', () => {
  for (const g of silentTopics(snapshot)) {
    const row = snapshot.byPlaceType.find((r) => r.id === g.id)!
    assert.equal(g.silent, row.byTopic.filter((t) => t.mentioned === 0 && t.negated === 0).length)
    assert.equal(g.total, row.topicsCount)
  }
})

test('지난주 비교: 앞 주가 없거나 측정 방법이 바뀌면 달라졌다고 쓰지 않는다', () => {
  assert.equal(weekChange(null, snapshot).kind, 'first')
  assert.equal(weekChange(snapshot, snapshot).kind, 'first')
  const next = structuredClone(snapshot)
  next.weekStart = '2027-01-03'
  next.byTopic[0].mentionRate = 0.5
  const change = weekChange(snapshot, next)
  assert.ok(change.kind === 'changed' && change.rows.length === 1 && change.rows[0].after === 0.5)
  next.methodologyVersion = 'x'
  assert.equal(weekChange(snapshot, next).kind, 'method')
})

test('README 결과 예시: 문장과 수치가 지금 스냅샷으로 만든 카드와 같다', () => {
  const card = buildQuestionCard(snapshot, { places: ['stay'], who: ['kid'] })
  const readme = read('README.md')
  assert.ok(readme.includes(`AI 답변 ${card.answers}건`))
  assert.ok(readme.includes(snapshot.weekStart))
  for (const i of card.items) assert.ok(readme.includes(`| ${i.label} | ${i.mentioned}/${i.answers} | ${i.ask} |`), i.ask)
})

test('질문 카드: 전용 항목이 없는 사람은 숨기지 않고 알린다', () => {
  assert.deepEqual(buildQuestionCard(snapshot, { places: ['clinic'], who: ['kid', 'parent'] }).whoWithoutItem, ['아이'])
  assert.deepEqual(buildQuestionCard(snapshot, { places: ['stay'], who: ['kid', 'parent'] }).whoWithoutItem, [])
})

test('README 화면: docs/screens 의 그림이 모두 있고 README 에 쓰인다', () => {
  const used = [...read('README.md').matchAll(/docs\/screens\/([\w-]+\.png)/g)].map((m) => m[1])
  assert.ok(used.length >= 4)
  for (const f of used) assert.ok(existsSync(join(root, 'docs/screens', f)), f)
  for (const f of readdirSync(join(root, 'docs/screens'))) assert.ok(used.includes(f), f)
})

test('화면 라우트마다 메타데이터와 동적 공유 이미지가 있다', () => {
  const pages = readdirSync(join(root, 'src/app'), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('page.tsx'))
  assert.equal(pages.length, 11)
  for (const p of pages) {
    const src = read(`src/app/${p}`)
    assert.match(src, /export (async function generateMetadata|const metadata)/, p)
    assert.match(src, /ogImageEntry\(/, p)
  }
})

test('질문 카드와 홈 코드에 실측 수치를 직접 적지 않는다', () => {
  const { answersTotal } = snapshot.hero
  for (const f of ['src/app/page.tsx', 'src/app/card/page.tsx', 'src/app/api/card/route.tsx', 'src/lib/question-card.ts',
    'src/components/HomeTicket.tsx', 'src/components/QuestionTicket.tsx']) {
    assert.doesNotMatch(read(f), new RegExp(`\\b${answersTotal}\\b|\\b\\d+/48\\b|\\d+\\.\\d%`), f)
  }
})
