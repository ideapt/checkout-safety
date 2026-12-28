import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PLACE_TYPES } from '../src/lib/place-types.ts'
import { SAFETY_TOPICS } from '../src/lib/safety-gap.ts'
import {
  QUICK_COPY, QUICK_TOP_COUNT, decodeAnswers, encodeAnswers, hasAnsweredBeyondTop, quickItems, quickMessage,
  quickResult, restItems, scopedItems, shortBasis, topItems,
} from '../src/lib/quick-check.ts'
import type { SafetyReportSnapshot } from '../src/lib/safety-report.ts'

const snapshot = JSON.parse(
  readFileSync(new URL('../src/data/safety-report.json', import.meta.url), 'utf8'),
) as SafetyReportSnapshot

test('모든 안전 항목에 이름·질문·대처법이 있다', () => {
  for (const t of SAFETY_TOPICS) {
    const copy = QUICK_COPY[t.id]
    assert.ok(copy, t.id)
    assert.ok(copy.every(Boolean), t.id)
    assert.match(copy[1], /\?$/)
  }
})

test('유형별 항목은 스냅샷 수치를 그대로 쓰고, AI가 적게 말한 순서다', () => {
  for (const p of PLACE_TYPES) {
    const items = quickItems(snapshot, p.id)
    const row = snapshot.byPlaceType.find((r) => r.id === p.id)!
    assert.deepEqual(items.map((i) => i.id).sort(), [...p.topicIds].sort())
    assert.equal(items.reduce((s, i) => s + i.mentioned, 0), row.mentioned)
    assert.equal(items.reduce((s, i) => s + i.answers, 0), row.assessed)
    const rates = items.map((i) => i.mentioned / i.answers)
    assert.deepEqual(rates, [...rates].sort((a, b) => a - b))
  }
  assert.deepEqual(quickItems(snapshot, 'nope'), [])
})

test('문의 글에는 비워 둔 항목만 들어간다', () => {
  const items = quickItems(snapshot, 'stay')
  const text = quickMessage(items, { 'fire-exit': 'y', aed: 'n' }, 'text')
  assert.equal(text.match(/^\d+\. /gm)?.length, items.length - 2)
  assert.ok(!text.includes(QUICK_COPY['fire-exit'][1]))
  const all = Object.fromEntries(items.map((i) => [i.id, 'y' as const]))
  assert.equal(quickMessage(items, all, 'call'), '')
})

test('공유 주소는 답을 되살리고, 모르는 값은 버린다', () => {
  const items = quickItems(snapshot, 'dining')
  const answers = { hygiene: 'y', allergy: 'n' } as const
  assert.deepEqual(decodeAnswers(items, encodeAnswers(items, answers)), answers)
  assert.deepEqual(decodeAnswers(items, 'evil.y,hygiene.x,__proto__.y,,'), {})
  assert.deepEqual(decodeAnswers(items, null), {})
})

test('결과 글은 아니요 항목에 대처법을 붙인다', () => {
  const items = quickItems(snapshot, 'cafe')
  const text = quickResult(items, { allergy: 'n' }, '카페', 'https://example.com/quick/cafe')
  assert.ok(text.includes(`→ ${QUICK_COPY.allergy[2]}`))
  assert.ok(text.includes('[아직 몰라요]'))
  assert.ok(!text.includes('[예]'))
})

test('v4: 처음에는 AI가 가장 적게 말한 상위 3개만 보여 준다', () => {
  for (const p of PLACE_TYPES) {
    const items = quickItems(snapshot, p.id)
    const top = topItems(items)
    assert.equal(top.length, Math.min(QUICK_TOP_COUNT, items.length))
    assert.deepEqual(top, items.slice(0, 3))
    assert.deepEqual(restItems(items), items.slice(3))
    assert.deepEqual(scopedItems(items, false), items.slice(0, 3))
    assert.deepEqual(scopedItems(items, true), items)
    if (items.length > 3) assert.ok(top[2].mentioned / top[2].answers <= restItems(items)[0].mentioned / restItems(items)[0].answers)
  }
})

test('v4: 접힌 나머지 항목에 답이 있으면 펼쳐야 한다', () => {
  const items = quickItems(snapshot, 'stay')
  assert.equal(hasAnsweredBeyondTop(items, {}), false)
  assert.equal(hasAnsweredBeyondTop(items, { [items[0].id]: 'y' }), false)
  assert.equal(hasAnsweredBeyondTop(items, { [items[3].id]: 'n' }), true)
  assert.equal(hasAnsweredBeyondTop(items.slice(0, 3), { [items[0].id]: 'y' }), false)
})

test('v4: 접힌 기본 화면의 문의 글은 상위 3개 중 비워 둔 항목만 담고 개수가 맞는다', () => {
  const items = quickItems(snapshot, 'stay')
  const visible = scopedItems(items, false)
  const answered = { [visible[0].id]: 'y' as const }
  const text = quickMessage(visible, answered, 'text')
  assert.equal(text.match(/^\d+\. /gm)?.length, visible.length - 1)
  assert.ok(!text.includes(visible[0].ask))
  assert.ok(!text.includes(items[4].ask))
  const expanded = quickMessage(scopedItems(items, true), answered, 'text')
  assert.equal(expanded.match(/^\d+\. /gm)?.length, items.length - 1)
  assert.ok(expanded.includes(items[4].ask))
})

test('v4: 모든 빠른 점검 항목에 짧은 공공 기준(근거)이 붙는다', () => {
  for (const p of PLACE_TYPES) {
    for (const item of quickItems(snapshot, p.id)) {
      assert.ok(item.basis, item.id)
      assert.ok(item.basis.title.length > 0, item.id)
      assert.ok(item.basis.authority.length > 0, item.id)
      assert.ok(item.basis.requirement.length > 0 && item.basis.requirement.length <= 120, item.id)
      assert.ok(item.basis.sourceName.length > 0, item.id)
      assert.match(item.basis.url, /^https?:\/\//, item.id)
    }
  }
})

test('v4: 기준 문장은 첫 문장만 쓰고 숫자 사이 마침표에서는 끊지 않는다', () => {
  assert.equal(shortBasis('(2026. 3. 1. 시행). 표 2.1.1의 기준이다. 다음 문장.'), '(2026. 3. 1. 시행).')
  assert.equal(shortBasis('짧은 기준.'), '짧은 기준.')
  assert.equal(shortBasis('가'.repeat(140)).length, 120)
  assert.ok(shortBasis('가'.repeat(140)).endsWith('…'))
})
