import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  auditCamps, buildCampIndex, campAsks, campMessage, campStatus, findCamps, matchCamp, registryBaseline, searchCamps, toCamp,
  type CampRegistry, type RegistryRow,
} from '../src/lib/camp-safety.ts'
import { checkReply, followUpMessage, type ReplyAsk } from '../src/lib/reply-check.ts'
import { QUICK_COPY } from '../src/lib/quick-check.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')
const registry = JSON.parse(read('src/data/camp-registry.json')) as CampRegistry
const saved = JSON.parse(read('src/data/camp-ranking-saved.json'))
const index = buildCampIndex(registry)

const row = (name: string, sigungu: string, n: number[] = [0, 0, 0, 0, 0]): RegistryRow =>
  [name, '경기도', sigungu, '', n[0], n[1], n[2], n[3], n[4]]

test('v7.5 등록정보: 행마다 값이 온전하고 출처와 기준일이 있다', () => {
  assert.ok(registry.rows.length > 4000)
  assert.match(registry.asOf, /^\d{4}-\d{2}-\d{2}$/)
  assert.match(registry.sourceUrl, /^https:\/\/www\.data\.go\.kr\//)
  for (const r of registry.rows) {
    assert.equal(r.length, registry.columns.length)
    assert.ok(r[0] && r[1] && r[2])
    for (const n of r.slice(4)) assert.ok(Number.isInteger(n) && (n as number) >= 0)
  }
})

test('v7.5 이름 맞추기: 하나로 정해질 때만 맞추고, 후보가 여럿이면 고르지 않는다', () => {
  const i = buildCampIndex({ rows: [
    row('솔숲 캠핑장', '포천시'), row('솔숲야영장', '가평군'), row('달빛글램핑', '양주시'),
    row('바람캠핑장', '연천군'), row('바람캠핑장', '이천시'), row('소막골야영장', '산청군'),
  ] })
  const name = (q: string) => { const m = matchCamp(i, q); return 'camp' in m ? `${m.camp.name}/${m.camp.sigungu}` : m.kind }
  assert.equal(name('솔숲캠핑장'), '솔숲 캠핑장/포천시')
  assert.equal(name('가평 솔숲 캠핑장'), '솔숲야영장/가평군')
  assert.equal(name('바람캠핑장'), 'many')
  assert.equal(name('이천 바람캠핑장'), '바람캠핑장/이천시')
  assert.equal(name('지리산 소막골 야영장'), '소막골야영장/산청군')
  assert.equal(name('포천 달빛글램핑'), 'none')
  assert.equal(name('없는 곳'), 'none')
})

test('v7.5 집계: 같은 곳을 두 번 세지 않고, README와 화면의 숫자가 저장 자료에서 나온다', () => {
  const a = auditCamps(index, saved.rankings)
  assert.equal(a.ranked, 50)
  assert.equal(a.blank + a.noAlarm + a.listed, a.matched)
  assert.equal(new Set(a.rows.flatMap((r) => ('camp' in r.match ? [r.match.camp] : []))).size, a.matched)
  assert.ok(a.noExtinguisher >= a.blank && a.indoorNoAlarm <= a.indoor)
  const base = registryBaseline(index)
  const readme = read('README.md')
  assert.ok(readme.includes(`이름이 맞은 ${a.matched}곳 중 ${a.noExtinguisher}곳`))
  assert.ok(readme.includes(`글램핑·카라반이 있는 ${a.indoor}곳 중 ${a.indoorNoAlarm}곳`))
  assert.ok(readme.includes(`${base.total.toLocaleString('ko-KR')}곳 중 ${base.noExtinguisher.toLocaleString('ko-KR')}곳`))
  assert.doesNotMatch(read('src/app/camp/page.tsx'), new RegExp(`${a.matched}곳|${a.noExtinguisher}곳|4,?672`))
})

test('v7.5 물어볼 말: 등록된 개수와 잠자리에 따라 질문이 달라진다', () => {
  const zero = toCamp(row('가', '포천시', [3, 0, 0, 0, 0]))
  const tent = toCamp(row('나', '포천시', [0, 12, 0, 0, 0]))
  assert.equal(campStatus(zero), 'blank')
  assert.match(campMessage(zero), /소화기 개수가 0으로 나옵니다/)
  assert.match(campMessage(tent), /소화기 12개로 나옵니다/)
  assert.deepEqual(campAsks(tent).map((x) => x.id), ['camp-ext', 'camp-breaker', 'cctv'])
  assert.deepEqual(campAsks(zero).map((x) => x.id), ['camp-ext', 'camp-alarm', 'cctv'])
})

test('v7.5 찾기: 두 글자부터 찾고, 같은 이름은 모두 돌려준다', () => {
  assert.equal(searchCamps(index, '자').total, 0)
  assert.equal(searchCamps(index, '자라섬').camps[0].sigungu, '가평군')
  assert.ok(findCamps(index, '노을캠핑장').length > 1)
  assert.equal(findCamps(index, '노을캠핑장', '강화군').length, 1)
})

const ASKS: ReplyAsk[] = ['child', 'fire-exit', 'fire-equipment'].map((id) => ({ id, label: QUICK_COPY[id][0], ask: QUICK_COPY[id][1] }))
const states = (t: string, asks = ASKS) => checkReply(t, asks).map((f) => f.state).join(' ')

test('v7.5 답장 확인: 번호 답, 부정, 일부만 온 답, 모호한 답을 나눈다', () => {
  assert.equal(states('1. 네 2. 네 3. 아니요'), 'yes yes no')
  assert.equal(states('① 없습니다\n② 넵\n③ 확인 후 연락드릴게요'), 'no yes unclear')
  assert.equal(states('1. 네 없습니다'), 'no none none')
  assert.equal(states('소화기는 있는데 경보기는 없어요'), 'none none no')
  assert.equal(states('소화기, 화재경보기 모두 있습니다.'), 'none none yes')
  assert.equal(states('3번 소화기만 있어요'), 'none none partial')
  assert.equal(states('비상구는 막혀 있지 않습니다'), 'none yes none')
  assert.equal(states('비상구는 있는데 지금은 막혀 있어요'), 'none no none')
  assert.equal(states('비상구 앞을 짐으로 막아 놨어요'), 'none no none')
})

test('v7.5 답장 확인: 항목을 밝히지 않은 답과 되물은 말은 답으로 세지 않는다', () => {
  assert.equal(states('네 고객님, 다 있습니다'), 'none none none')
  assert.equal(states('비상구가 있냐고요?'), 'none none none')
  assert.equal(states('체크인 3시, 요금 120,000원입니다'), 'none none none')
  assert.equal(states(''), 'none none none')
  const camp = campAsks(toCamp(row('가', '포천시', [3, 5, 0, 0, 0])))
  assert.equal(states('소화기 있고 화재감지기도 있습니다. 관리자가 상주합니다', camp), 'yes partial yes')
  assert.equal(states('일산화탄소 경보기 있어요', camp), 'none partial none')
  const follow = followUpMessage(checkReply('1. 네 2. 화재감지기는 있는데 일산화탄소 경보기는 확인해 보겠습니다 3. 네', camp))
  assert.match(follow, /1\. 일산화탄소 경보기도 있나요\?/)
  assert.doesNotMatch(follow, /화재감지기/)
})

test('v7.5 답장 확인: 안전하다고 판정하지 않고, 글을 밖으로 보내지 않는다', () => {
  const src = read('src/lib/reply-check.ts') + read('src/components/ReplyCheck.tsx')
  assert.doesNotMatch(src, /fetch\(|sendBeacon|localStorage|안전합니다/)
  assert.match(src, /안전하다는 판정이 아닙니다/)
  // 질문 카드에 나올 수 있는 모든 항목을 답장에서 찾을 수 있다
  for (const id of Object.keys(QUICK_COPY)) assert.match(src, new RegExp(`\\n  '?${id}'?: \\[`), id)
})
