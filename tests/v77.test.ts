import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { alarmSites, alarmSummary, drawUnit, nationwideAlarm, nightHref, siteOf, unitRings } from '../src/lib/alarm-test.ts'
import { auditCamps, buildCampIndex, findCamps, type CampRegistry } from '../src/lib/camp-safety.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')
const index = buildCampIndex(JSON.parse(read('src/data/camp-registry.json')) as CampRegistry)
const sites = alarmSites(auditCamps(index, JSON.parse(read('src/data/camp-ranking-saved.json')).rankings).rows)

test('v7.7 하룻밤: 모든 동이 같은 확률로 뽑히고, 울리는 밤의 수가 경보 시험의 합계와 같다', () => {
  const sum = alarmSummary(sites)
  let rang = 0
  const seen = new Set<string>()
  for (let i = 0; i < sum.units; i++) {
    const { site, unit } = drawUnit(sites, (i + 0.5) / sum.units)
    assert.ok(unit >= 0 && unit < site.units)
    seen.add(`${site.href}#${unit}`)
    if (unitRings(site, unit)) rang++
  }
  assert.equal(seen.size, sum.units)
  assert.equal(rang, sum.rings)
})

test('v7.7 하룻밤: 보낸 주소를 열면 같은 캠핑장이 나온다', () => {
  for (const s of sites) {
    const url = new URL(nightHref(s), 'https://example.com')
    assert.equal(url.pathname, '/night')
    const found = findCamps(index, url.searchParams.get('camp')!, url.searchParams.get('at')!)
    assert.equal(found.length, 1, s.name)
    assert.equal(siteOf(found[0]).rings, s.rings)
  }
})

test('v7.7 하룻밤: 받는 사람의 화면과 공유 이미지는 결과를 미리 알려 주지 않는다', () => {
  const src = read('src/app/night/page.tsx')
  assert.doesNotMatch(src, /\.alarms|\.rings/)
  assert.match(src, /가상의 밤/)
})

test('v7.7 하룻밤: 가상의 밤이라고 밝히고, 소리를 끌 수 있고, 언제든 닫을 수 있다', () => {
  const src = read('src/components/NightStay.tsx')
  assert.match(src, /공공 등록정보로 꾸민 가상의 밤입니다/)
  assert.match(src, /showModal\(\)/)
  assert.match(src, /소리 \{quiet \? '켜기' : '끄기'\}/)
  assert.doesNotMatch(src, /안전합니다|위험합니다/)
})

test('v7.7 비교: README의 비율이 저장 자료에서 나온다', () => {
  const pct = (x: { rings: number; units: number }) => Math.round((x.rings / x.units) * 100)
  const readme = read('README.md')
  assert.ok(readme.includes(`AI가 추천한 13곳은 ${pct(alarmSummary(sites))}%, 전국은 ${pct(nationwideAlarm(index.camps))}%`))
})
