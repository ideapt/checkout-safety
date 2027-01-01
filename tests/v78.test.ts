import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { alarmEmptyCopy, nightEmptyCopy } from '../src/lib/empty-state.ts'
import { buildTripIcs, daysLeft, dLabel, parseTrip, todayKst, TRIP_STEPS, tripNow, type Trip } from '../src/lib/trip.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')
const trip: Trip = { date: '2027-01-20', done: [] }
const at = (today: string, done: Trip['done'] = []) => {
  const n = tripNow({ ...trip, done }, today)
  return `${n.state}:${n.step?.id ?? ''}`
}

test('v7.8 여행: 날짜에 따라 오늘 할 일이 바뀌고, 끝낸 일은 다시 시키지 않는다', () => {
  assert.equal(at('2027-01-02'), 'do:before')
  assert.equal(at('2027-01-18'), 'do:before')
  assert.equal(at('2027-01-19'), 'do:eve')
  assert.equal(at('2027-01-20'), 'do:arrive')
  assert.equal(at('2027-01-21'), 'do:arrive')
  assert.equal(at('2027-01-22'), 'over:')
  assert.equal(at('2027-01-02', ['before']), 'wait:eve')
  assert.equal(at('2027-01-20', ['before', 'eve', 'arrive']), 'over:')
})

test('v7.8 여행: 저장 값이 깨졌으면 쓰지 않고, 날짜는 한국 시간으로 센다', () => {
  for (const bad of [null, '', '{', '{"date":"2027-02-30"}', '{"date":5}', 'null']) assert.equal(parseTrip(bad), null)
  assert.deepEqual(parseTrip('{"date":"2027-01-20","done":["eve","x"]}'), { date: '2027-01-20', done: ['eve'] })
  assert.equal(todayKst(new Date('2027-01-01T15:30:00Z')), '2027-01-02')
  assert.equal(daysLeft('2027-01-20', '2027-01-02'), 18)
  assert.deepEqual([dLabel(3), dLabel(0), dLabel(-1)], ['D-3', '오늘 출발', '다녀온 여행'])
})

test('v7.8 여행: 캘린더 파일에 출발 전날 20시와 도착한 날 19시 알림이 있다', () => {
  const ics = buildTripIcs('2027-01-20', 'https://example.com', new Date('2027-01-02T00:00:00Z'))
  assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, 2)
  assert.match(ics, /DTSTART:20270119T110000Z/)
  assert.match(ics, /DTSTART:20270120T100000Z/)
  assert.match(ics, /URL:https:\/\/example\.com\/alarm#listen/)
})

test('v7.8 첫 화면: 질문 티켓이 먼저 나오고, 세 단계는 저장하기 전에도 HTML에 있다', () => {
  const home = read('src/app/page.tsx')
  assert.ok(home.indexOf('<HomeTicket') < home.indexOf('<TripPlan show="plan"'))
  assert.match(home, /AI 추천 <strong>\{ringPct\([^\n]+\n\s*<RowSource/)
  assert.equal(TRIP_STEPS.length, 3)
  assert.match(read('src/components/TripPlan.tsx'), /TRIP_STEPS\.map/)
})

test('v7.8 빈 결과: 하룻밤과 경보 시험도 다음에 갈 곳을 알려 준다', () => {
  for (const c of [nightEmptyCopy('없는캠핑'), alarmEmptyCopy()]) assert.ok(c.title && c.body && c.actions.length > 0)
  assert.match(read('src/app/night/page.tsx'), /<EmptyState copy=\{nightEmptyCopy\(asked\)\}/)
  assert.match(read('src/app/alarm/page.tsx'), /<EmptyState copy=\{alarmEmptyCopy\(\)\}/)
})

test('v7.8 README: 메타데이터, 원문 링크, 빈 결과, 다시 열 이유, 375px 실측이 앞쪽에 있다', () => {
  const head = read('README.md').slice(0, 13_000)
  for (const k of ['generateMetadata', 'RowSource', 'EmptyState', 'TripPlan', '375px']) assert.ok(head.includes(k), k)
})
