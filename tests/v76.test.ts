import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { alarmSites, alarmState, alarmSummary, findTone, heardAlarm, nationwideAlarm } from '../src/lib/alarm-test.ts'
import { auditCamps, buildCampIndex, type CampRegistry } from '../src/lib/camp-safety.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')
const registry = JSON.parse(read('src/data/camp-registry.json')) as CampRegistry
const saved = JSON.parse(read('src/data/camp-ranking-saved.json'))
const index = buildCampIndex(registry)
const sites = alarmSites(auditCamps(index, saved.rankings).rows)

test('v7.6 경보 시험: 울린 동은 등록된 감지기와 동수를 넘지 않고, 같은 곳은 한 번만 나온다', () => {
  assert.ok(sites.length > 0)
  assert.equal(new Set(sites.map((s) => s.href)).size, sites.length)
  for (const s of sites) {
    assert.ok(s.units > 0)
    assert.equal(s.rings, Math.min(s.units, s.alarms))
  }
  const sum = alarmSummary(sites)
  assert.equal(sum.all + sum.some + sum.silent, sum.sites)
  assert.equal(alarmState({ units: 9, rings: 1 }), 'some')
  assert.equal(alarmState({ units: 9, rings: 9 }), 'all')
  assert.equal(alarmState({ units: 9, rings: 0 }), 'silent')
})

test('v7.6 경보 시험: README의 숫자가 저장 자료와 같고, 화면 코드에는 숫자를 적지 않는다', () => {
  const s = alarmSummary(sites)
  const all = nationwideAlarm(index.camps)
  const n = (x: number) => x.toLocaleString('ko-KR')
  const readme = read('README.md')
  assert.ok(readme.includes(`글램핑·카라반 ${s.units}동 중 ${s.rings}동`))
  assert.ok(readme.includes(`동마다 울린 곳은 ${s.sites}곳 중 ${s.all}곳`))
  assert.ok(readme.includes(`${n(all.sites)}곳 중 ${n(all.all)}곳`))
  for (const f of ['src/app/alarm/page.tsx', 'src/components/AlarmTest.tsx', 'src/app/page.tsx']) {
    assert.doesNotMatch(read(f), new RegExp(`${s.units}동|${s.rings}동|\\b${s.sites}곳`), f)
  }
})

/** 48kHz, 2048칸. 바닥 -90dB에 원하는 높이만 올린 소리 */
function spectrum(peaks: Array<[hz: number, db: number]>, floor = -90) {
  const out = new Float32Array(2048).fill(floor)
  for (const [hz, db] of peaks) out[Math.round(hz / (24000 / 2048))] = db
  return out
}

test('v7.6 경보음 듣기: 또렷한 높은 음만 잡고, 말소리·낮은 소리·작은 소리는 거른다', () => {
  assert.ok(Math.abs(findTone(spectrum([[3100, -40]]), 48000)! - 3100) < 15)
  assert.equal(findTone(spectrum([[440, -20]]), 48000), null)
  assert.equal(findTone(spectrum([[3100, -80]]), 48000), null)
  assert.equal(findTone(spectrum([]), 48000), null)
  // 낮은 음과 함께 나는 말소리·음악
  assert.equal(findTone(spectrum([[3100, -40], [600, -30]]), 48000), null)
  // 범위 전체가 시끄러우면(샤워, 바람) 한 음으로 보지 않는다
  assert.equal(findTone(spectrum([[3100, -40]], -50), 48000), null)
})

test('v7.6 경보음 듣기: 같은 높이가 이어질 때만 경보로 본다', () => {
  assert.equal(heardAlarm(Array(7).fill(3100)), null)
  assert.equal(heardAlarm(Array(8).fill(3100)), 3100)
  // 새소리처럼 높이가 계속 바뀌는 소리
  assert.equal(heardAlarm([2100, 2400, 2700, 3000, 3300, 3600, 3900, 4200, 4400]), null)
})

test('v7.6 경보음 듣기: 보안 머리글이 이 사이트의 마이크만 허용한다', () => {
  assert.match(read('next.config.ts'), /microphone=\(self\)/)
})

test('v7.6 경보 시험: 소리를 끌 수 있고, 움직임 줄이기를 따르며, 녹음하거나 보내지 않는다', () => {
  const test = read('src/components/AlarmTest.tsx')
  assert.match(test, /prefers-reduced-motion/)
  assert.match(test, /aria-pressed/)
  const listen = read('src/components/AlarmListen.tsx')
  assert.doesNotMatch(listen, /fetch\(|MediaRecorder|sendBeacon|localStorage/)
  assert.match(listen, /불을 피우거나 연기를 내서 시험하지 마세요/)
})
