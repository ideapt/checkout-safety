import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PLACE_TYPES } from '../src/lib/place-types.ts'
import { SAFETY_TOPICS } from '../src/lib/safety-gap.ts'
import {
  QUICK_COPY, decodeAnswers, encodeAnswers, quickItems, quickMessage, quickResult,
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
