/**
 * build-camp-registry.mjs — 한국관광공사 「전국 야영장 등록 현황」 CSV → src/data/camp-registry.json
 *
 *   node scripts/build-camp-registry.mjs <내려받은.csv> <파일 기준일 YYYY-MM-DD>
 *
 * CSV: https://www.data.go.kr/data/15037499/fileData.do (이용허락범위 제한 없음, 반기 갱신, CP949)
 * 값은 고치지 않고 이 앱이 쓰는 열만 남긴다. 0 은 '없음'인지 '미기재'인지 원자료에서 구분되지 않는다.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [file, asOf] = process.argv.slice(2)
if (!file || !/^\d{4}-\d{2}-\d{2}$/.test(asOf ?? '')) {
  console.error('사용법: node scripts/build-camp-registry.mjs <csv> <YYYY-MM-DD>')
  process.exit(1)
}

function parseCsv(text) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = '' }
    else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows
}

const [head, ...body] = parseCsv(new TextDecoder('euc-kr').decode(readFileSync(file)))
const col = (name) => {
  const i = head.findIndex((h) => h.trim() === name)
  if (i < 0) throw new Error(`열이 없습니다: ${name}`)
  return i
}
const C = {
  name: col('야영장명'), sido: col('도'), sigungu: col('시군구'), addr: col('주소'),
  glamping: col('주요시설 글램핑'), caravan: col('주요시설 카라반'),
  ext: col('소화기 개수'), water: col('방화수 개수'), sand: col('방화사 개수'), alarm: col('화재감지기 개수'),
}
const int = (v) => {
  const n = Number(v)
  if (!Number.isInteger(n) || n < 0) throw new Error(`개수가 아닙니다: ${v}`)
  return n
}
const rows = body
  .filter((r) => r.length === head.length)
  .map((r) => [
    r[C.name].trim(), r[C.sido].trim(), r[C.sigungu].trim(),
    // 시·도와 시·군·구를 뺀 나머지 주소 (같은 이름을 가려낼 때 쓴다)
    r[C.addr].trim().replace(r[C.sido].trim(), '').replace(r[C.sigungu].trim(), '').trim(),
    int(r[C.glamping]) + int(r[C.caravan]), int(r[C.ext]), int(r[C.water]), int(r[C.sand]), int(r[C.alarm]),
  ])
if (rows.length !== body.filter((r) => r.length > 1).length) throw new Error('열 수가 다른 행이 있습니다')

const out = {
  source: '한국관광공사 전국 야영장 등록 현황',
  sourceUrl: 'https://www.data.go.kr/data/15037499/fileData.do',
  asOf,
  columns: ['name', 'sido', 'sigungu', 'addr', 'indoorUnits', 'extinguishers', 'water', 'sand', 'alarms'],
  rows,
}
writeFileSync(join(import.meta.dirname, '../src/data/camp-registry.json'), JSON.stringify(out).replaceAll('],[', '],\n['))
console.log(`${rows.length}곳 저장`)
