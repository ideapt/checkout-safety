#!/usr/bin/env node
/**
 * scripts/build-safety-report.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * 「AI 안전 사각지대 리포트」 스냅샷 생성 스크립트 (GenRank.com API v2 실측).
 *
 *   node scripts/build-safety-report.mjs                # 캐시 재사용 → 없는 질문만 API로
 *   node scripts/build-safety-report.mjs --refresh      # 이번 주 결과를 API에서 다시 확인
 *   node scripts/build-safety-report.mjs --offline      # 네트워크 없이 캐시만으로 생성
 *   node scripts/build-safety-report.mjs --out x.json   # 출력 경로 지정(기본 src/data/safety-report.json)
 *
 * 무엇을 하나
 *   1. 이 도구의 8개 장소 유형(숙소·캠핑·식당·카페·헬스·스파·병원·반려동물)의
 *      GenRank.com 카테고리마다 활성 전국 질문 목록을 읽는다.
 *   2. 각 질문의 이번 주 결과(/questions/results, 최대 50개씩)에서 AI 서비스 6곳의
 *      실제 답변 원문을 읽는다.
 *   3. src/lib/safety-report.ts 의 aggregateSafetyReport() 로 AI 서비스 × 안전 항목,
 *      장소 유형 × 안전 항목, 블라인드 스팟, 히어로 수치를 집계해 JSON 스냅샷으로 남긴다.
 *
 * API 한도
 *   - /categories/{key}/questions: 카테고리당 1회(8회). 앱 캐시(.genrank-cache)에 있으면 0회.
 *   - /questions/results: 질문 1개 = 일일 한도 1. 78개 질문 전체를 읽으면 78.
 *   - 같은 주에는 .genrank-cache/report/week-<주>.json 캐시를 재사용하므로 재실행 0회.
 *   - 키(`GENRANK_API_KEY`)는 환경변수에서만 읽고, 어떤 파일·표준출력에도 적지 않는다.
 *   - 새로 받은 질문 결과는 앱의 파일 캐시(.genrank-cache/<sha1>.json)에도 남겨
 *     /check/{slug} 페이지가 같은 응답을 API 호출 없이 다시 쓴다.
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { aggregateSafetyReport } from '../src/lib/safety-report.ts'
import { PLACE_TYPES } from '../src/lib/place-types.ts'
import { weekLabel, weekRange } from '../src/lib/format.ts'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CACHE_DIR = process.env.GENRANK_CACHE_DIR || path.join(ROOT, '.genrank-cache')
const REPORT_CACHE_DIR = path.join(CACHE_DIR, 'report')
const DEFAULT_OUT = path.join(ROOT, 'src', 'data', 'safety-report.json')
const API_BASE = 'https://www.genrank.com/api/v2'
const LANGUAGE = (process.env.GENRANK_LANGUAGE || 'ko').toLowerCase()
const BULK_LIMIT = 50 // /questions/results slugs 최대 50개
const SPACING_MS = 2200 // 분당 요청 한도(30/분) 여유

const args = process.argv.slice(2)
const flag = (name) => args.includes(name)
const opt = (name, fallback = null) => {
  const i = args.indexOf(name)
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback
}
const REFRESH = flag('--refresh')
const OFFLINE = flag('--offline')
const NO_WARM_CACHE = flag('--no-warm-cache')
const OUT = path.resolve(ROOT, opt('--out', DEFAULT_OUT))

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const sha1 = (s) => createHash('sha1').update(s).digest('hex')

function hasKey() {
  return typeof process.env.GENRANK_API_KEY === 'string' && process.env.GENRANK_API_KEY.trim().startsWith('grk_')
}

async function readJsonIfExists(file) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'))
  } catch {
    return null
  }
}

async function listJsonFiles(dir) {
  try {
    return (await fs.readdir(dir)).filter((f) => f.endsWith('.json'))
  } catch {
    return []
  }
}

/* ------------------------------------------------------------------ */
/* API (읽기 전용 GET, 키는 헤더에만)                                    */
/* ------------------------------------------------------------------ */

let quotaNote = null

async function apiGet(pathname, params = {}) {
  if (!hasKey()) {
    throw new Error(`GENRANK_API_KEY 가 없어 API를 호출할 수 없습니다. (${pathname})`)
  }
  const query = new URLSearchParams()
  query.set('language', LANGUAGE)
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue
    query.set(k, String(v))
  }
  const url = `${API_BASE}${pathname}?${query.toString()}`
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${process.env.GENRANK_API_KEY.trim()}`,
      Accept: 'application/json',
      'User-Agent': 'checkout-safety-report-builder/1.0 (GenRank API v2 client)',
    },
    signal: AbortSignal.timeout(30_000),
  })
  const remaining = res.headers.get('x-quota-remaining')
  if (remaining !== null) quotaNote = `x-quota-remaining=${remaining}`
  const text = await res.text()
  let body = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = null
  }
  if (!res.ok) {
    const msg = body && typeof body === 'object' ? body.error || body.code || '' : ''
    throw new Error(`HTTP ${res.status} ${pathname} ${msg}`.trim())
  }
  return body
}

/* ------------------------------------------------------------------ */
/* 1) 캐시 스캔 (앱 파일 캐시 + 리포트 자체 캐시)                         */
/* ------------------------------------------------------------------ */

async function scanCache() {
  const state = {
    results: new Map(), // slug → result (가장 최근 week_start 우선)
    categoryQuestions: new Map(), // category key → questions[] (전국)
    models: null,
    runs: null,
    bulkMeta: null,
  }
  const putResult = (r) => {
    if (!r || !r.question || !r.question.slug || !Array.isArray(r.responses)) return
    const prev = state.results.get(r.question.slug)
    if (!prev || String(r.week_start) > String(prev.week_start)) state.results.set(r.question.slug, r)
  }

  // 앱 캐시: .genrank-cache/*.json  ({ etag, fetchedAt, expiresAt, week, data })
  for (const f of await listJsonFiles(CACHE_DIR)) {
    const entry = await readJsonIfExists(path.join(CACHE_DIR, f))
    const d = entry && entry.data
    if (!d || typeof d !== 'object') continue
    if (d.question && Array.isArray(d.responses)) putResult(d)
    if (Array.isArray(d.results)) {
      for (const r of d.results) putResult(r)
      if (d.meta) state.bulkMeta = d.meta
    }
    if (Array.isArray(d.questions) && d.category && d.category.key) {
      const isNational = !d.meta || !d.meta.region_id
      // 같은 카테고리에 지역 조회(0개) 캐시가 섞여 있으면 질문이 더 많은 쪽을 남긴다
      const prev = state.categoryQuestions.get(d.category.key)
      if (isNational && (!prev || d.questions.length > prev.length)) state.categoryQuestions.set(d.category.key, d.questions)
    }
    if (Array.isArray(d.models)) state.models = d.models
    if (Array.isArray(d.runs)) state.runs = d.runs
  }

  // 리포트 자체 캐시: .genrank-cache/report/week-*.json  ({ weekStart, results: [...] })
  for (const f of await listJsonFiles(REPORT_CACHE_DIR)) {
    if (!f.startsWith('week-')) continue
    const cached = await readJsonIfExists(path.join(REPORT_CACHE_DIR, f))
    for (const r of cached?.results ?? []) putResult(r)
  }
  // 리포트 자체 캐시: .genrank-cache/report/category-questions.json  ({ [categoryKey]: questions[] })
  const catCache = await readJsonIfExists(path.join(REPORT_CACHE_DIR, 'category-questions.json'))
  if (catCache && typeof catCache === 'object') {
    for (const [key, questions] of Object.entries(catCache)) {
      const prev = state.categoryQuestions.get(key)
      if (Array.isArray(questions) && (!prev || questions.length > prev.length)) state.categoryQuestions.set(key, questions)
    }
  }
  return state
}

/* ------------------------------------------------------------------ */
/* 2) 주(week) 결정                                                    */
/* ------------------------------------------------------------------ */

function pickWeek(runs, results) {
  if (Array.isArray(runs)) {
    const nat = runs.filter((r) => r.scope === 'national' && (r.language === LANGUAGE || r.language === null))
    const completed = nat.filter((r) => r.status === 'completed')
    const pool = completed.length > 0 ? completed : nat
    if (pool.length > 0) return pool.reduce((m, r) => (r.week_start > m ? r.week_start : m), pool[0].week_start)
  }
  let max = null
  for (const r of results.values()) if (!max || r.week_start > max) max = r.week_start
  return max
}

/* ------------------------------------------------------------------ */
/* 3) 앱 캐시에 개별 질문 결과를 남긴다 (앱 /check/{slug} 가 API 없이 읽도록) */
/* ------------------------------------------------------------------ */

function nextWeekBoundary(now = Date.now()) {
  const KST = 9 * 60 * 60 * 1000
  const kstNow = new Date(now + KST)
  const day = kstNow.getUTCDay()
  const daysToNextSunday = (7 - day) % 7 || 7
  return Date.UTC(kstNow.getUTCFullYear(), kstNow.getUTCMonth(), kstNow.getUTCDate() + daysToNextSunday, 0, 5, 0) - KST
}

async function warmAppCache(results, bulkMeta) {
  const now = Date.now()
  const expiresAt = nextWeekBoundary(now)
  let written = 0
  for (const r of results) {
    const slug = r.question.slug
    const pathname = `/questions/${encodeURIComponent(slug)}/results`
    const query = `language=${encodeURIComponent(LANGUAGE)}`
    const key = sha1(['v2', pathname, query].join('|'))
    const file = path.join(CACHE_DIR, `${key}.json`)
    const existing = await readJsonIfExists(file)
    if (existing && existing.data?.week_start === r.week_start && existing.expiresAt > now) continue
    const entry = {
      etag: null,
      fetchedAt: now,
      expiresAt,
      week: r.week_start,
      data: {
        meta: { ...(bulkMeta || {}), week_start: r.week_start },
        ...r,
      },
    }
    await fs.mkdir(CACHE_DIR, { recursive: true })
    await fs.writeFile(file, JSON.stringify(entry), 'utf8')
    written += 1
  }
  return written
}

/* ------------------------------------------------------------------ */
/* main                                                              */
/* ------------------------------------------------------------------ */

async function main() {
  const cache = await scanCache()

  /* --- 주 · 패널(AI 서비스) --- */
  let runs = cache.runs
  if (!runs && !OFFLINE) {
    try {
      const body = await apiGet('/runs', { weeks: 4, scope: 'national' })
      runs = body?.runs ?? null
      await sleep(SPACING_MS)
    } catch (e) {
      console.warn('[warn] /runs 실패:', e.message)
    }
  }
  const weekStart = pickWeek(runs, cache.results)
  if (!weekStart) throw new Error('측정 주를 알 수 없습니다. 네트워크 또는 캐시를 확인하세요.')
  console.log(`측정 주: ${weekStart} (${weekLabel(weekStart)} · ${weekRange(weekStart)})`)

  let models = cache.models
  if (!models && !OFFLINE) {
    const body = await apiGet('/models', { scope: 'national' })
    models = body?.models ?? []
    await sleep(SPACING_MS)
  }
  if (!Array.isArray(models) || models.length === 0) {
    // 캐시에 /models 가 없으면 질문 결과의 models[] 로 대신한다
    for (const r of cache.results.values()) {
      if (Array.isArray(r.models) && r.models.length > 0) {
        models = r.models
        break
      }
    }
  }
  if (!Array.isArray(models) || models.length === 0) throw new Error('AI 패널(/models) 정보를 찾지 못했습니다.')
  const panel = models.map((m) => ({
    modelId: m.model_id,
    name: m.name,
    provider: m.provider ?? '',
    weight: typeof m.weight === 'number' ? m.weight : null,
  }))

  /* --- 8개 장소 유형의 활성 전국 질문 목록 --- */
  const placeTypes = PLACE_TYPES.filter((pt) => pt.id !== 'generic')
  const activeByType = new Map() // typeId → question[]
  let catCalls = 0
  const catFetched = {}
  for (const pt of placeTypes) {
    let questions = cache.categoryQuestions.get(pt.categoryKey)
    if (!questions && !OFFLINE) {
      const body = await apiGet(`/categories/${encodeURIComponent(pt.categoryKey)}/questions`, { limit: 50 })
      questions = body?.questions ?? []
      catFetched[pt.categoryKey] = questions
      catCalls += 1
      await sleep(SPACING_MS)
    }
    if (!questions) {
      console.warn(`[warn] ${pt.categoryKey} 질문 목록이 캐시에 없습니다(오프라인). 건너뜁니다.`)
      continue
    }
    const nationalActive = questions.filter((q) => q.status === 'active' && !q.region_id)
    activeByType.set(pt.id, nationalActive)
  }

  if (Object.keys(catFetched).length > 0) {
    const prev = (await readJsonIfExists(path.join(REPORT_CACHE_DIR, 'category-questions.json'))) || {}
    await fs.mkdir(REPORT_CACHE_DIR, { recursive: true })
    await fs.writeFile(path.join(REPORT_CACHE_DIR, 'category-questions.json'), JSON.stringify({ ...prev, ...catFetched }), 'utf8')
  }

  /* --- 질문 결과 수집 --- */
  const wanted = []
  for (const pt of placeTypes) {
    for (const q of activeByType.get(pt.id) ?? []) wanted.push({ slug: q.slug, text: q.text, categories: q.categories ?? [pt.categoryKey] })
  }
  console.log(`대상 질문: ${wanted.length}개 (8개 장소 유형의 활성 전국 질문)`)

  const haveForWeek = (slug) => {
    const r = cache.results.get(slug)
    return r && r.week_start === weekStart ? r : null
  }
  let missing = wanted.filter((q) => !haveForWeek(q.slug))
  if (REFRESH) missing = wanted // --refresh: 이번 주 결과를 API에서 다시 받는다

  let apiCalls = 0
  let apiQuestions = 0
  const fetched = []
  let bulkMeta = cache.bulkMeta
  if (missing.length > 0) {
    console.log(`캐시에 없는 질문 ${missing.length}개를 API에서 읽습니다…`)
    if (OFFLINE) {
      throw new Error(`캐시에 없는 질문 ${missing.length}개가 있는데 --offline 입니다: ${missing.slice(0, 5).map((q) => q.slug).join(', ')}…`)
    }
    for (let i = 0; i < missing.length; i += BULK_LIMIT) {
      const chunk = missing.slice(i, i + BULK_LIMIT).map((q) => q.slug)
      const body = await apiGet('/questions/results', { slugs: chunk.join(',') })
      apiCalls += 1
      const results = body?.results ?? []
      apiQuestions += results.length
      if (body?.meta) bulkMeta = body.meta
      if (Array.isArray(body?.missing) && body.missing.length > 0) {
        console.warn(`[warn] API가 찾지 못한 슬러그 ${body.missing.length}개: ${body.missing.slice(0, 5).join(', ')}…`)
      }
      for (const r of results) {
        if (r.week_start !== weekStart) continue
        fetched.push(r)
        if (!cache.results.has(r.question.slug) || String(r.week_start) >= String(cache.results.get(r.question.slug).week_start)) {
          cache.results.set(r.question.slug, r)
        }
      }
      if (i + BULK_LIMIT < missing.length) await sleep(SPACING_MS)
    }
    // 리포트 자체 캐시에 이번 주 결과를 합쳐 둔다 (다음 실행은 API 0회)
    const weekFile = path.join(REPORT_CACHE_DIR, `week-${weekStart}.json`)
    const prev = (await readJsonIfExists(weekFile)) || { weekStart, results: [] }
    const bySlug = new Map((prev.results ?? []).map((r) => [r.question.slug, r]))
    for (const r of fetched) bySlug.set(r.question.slug, r)
    await fs.mkdir(REPORT_CACHE_DIR, { recursive: true })
    await fs.writeFile(
      weekFile,
      JSON.stringify({ weekStart, updatedAt: new Date().toISOString(), results: Array.from(bySlug.values()) }),
      'utf8',
    )
  } else {
    console.log('질문 결과: 캐시에 이번 주 결과가 모두 있어 API 호출 0회')
  }

  /* --- 집계 입력 --- */
  const used = []
  const absent = []
  for (const q of wanted) {
    const r = haveForWeek(q.slug)
    if (!r) {
      absent.push(q.slug)
      continue
    }
    const modelNames = Object.fromEntries((r.models ?? []).map((m) => [m.model_id, m.name]))
    used.push({
      slug: q.slug,
      text: r.question.text || q.text,
      weekStart: r.week_start,
      categories: r.question.categories ?? q.categories,
      responses: (r.responses ?? []).map((x) => ({ model_id: x.model_id, status: x.status, response_text: x.response_text })),
      modelNames,
    })
  }
  if (absent.length > 0) console.warn(`[warn] 결과를 얻지 못한 질문 ${absent.length}개: ${absent.slice(0, 5).join(', ')}…`)

  const methodologyVersion = used.map((u) => cache.results.get(u.slug)?.methodology_version).find(Boolean) ?? null

  const snapshot = aggregateSafetyReport({
    weekStart,
    generatedAt: new Date().toISOString(),
    language: LANGUAGE,
    methodologyVersion,
    models: panel,
    questions: used,
  })

  await fs.mkdir(path.dirname(OUT), { recursive: true })
  // 새 측정 주가 들어오면 앞 주를 남겨, 화면이 '지난주와 달라진 항목'을 계산할 수 있게 한다
  const previous = await readJsonIfExists(OUT)
  if (previous?.weekStart && previous.weekStart < snapshot.weekStart) {
    await fs.writeFile(OUT.replace(/\.json$/, '.prev.json'), JSON.stringify(previous, null, 2) + '\n', 'utf8')
  }
  await fs.writeFile(OUT, JSON.stringify(snapshot, null, 2) + '\n', 'utf8')

  /* --- 앱 캐시 예열 --- */
  let warmed = 0
  if (!NO_WARM_CACHE && !OFFLINE) {
    const forWeek = used.map((u) => cache.results.get(u.slug)).filter((r) => r && r.week_start === weekStart)
    warmed = await warmAppCache(forWeek, bulkMeta)
  }

  /* --- 요약 출력 --- */
  const h = snapshot.hero
  const pct = (r) => (r === null || r === undefined ? '—' : `${(r * 100).toFixed(1)}%`)
  console.log('')
  console.log(`저장: ${path.relative(ROOT, OUT)}`)
  console.log(`표본: 질문 ${snapshot.sample.questions} · 유효 답변 ${snapshot.sample.answersOk} · 응답 ${snapshot.sample.responsesTotal} · 판정 칸 ${snapshot.sample.assessed}`)
  console.log(`전체 언급률: ${pct(snapshot.mentionRate)} (언급 ${snapshot.sample.mentioned} · 부정 ${snapshot.sample.negated} · 미언급 ${snapshot.sample.absent})`)
  console.log(`히어로: AI 답변 ${h.answersTotal}건 중 ‘${h.labelShort}’를 말한 답변 ${h.answersMentioning}건 (${pct(h.mentionRate)}) · 부정 ${h.answersNegated} · 미언급 ${h.answersAbsent}`)
  console.log('')
  console.log('장소 유형별:')
  for (const pt of snapshot.byPlaceType) {
    const bs = pt.blindSpots.map((b) => `${b.labelShort} ${pct(b.mentionRate)}`).join(', ')
    console.log(`  ${pt.label.padEnd(10)} 질문 ${String(pt.questionCount).padStart(2)} · 답변 ${String(pt.answersOk).padStart(3)} · 언급률 ${pct(pt.mentionRate).padStart(6)} · 사각지대: ${bs}`)
  }
  console.log('')
  console.log('AI 서비스별:')
  for (const m of snapshot.byModel) {
    console.log(`  ${m.name.padEnd(20)} 답변 ${String(m.answersOk).padStart(3)} · 언급률 ${pct(m.mentionRate).padStart(6)} · 최약 ${m.blindSpot?.label ?? '—'} (${m.blindSpot ? pct(m.blindSpot.mentionRate) : '—'})`)
  }
  console.log('')
  console.log(`API 사용: 요청 ${apiCalls + catCalls}회 · 질문 결과 ${apiQuestions}개${quotaNote ? ` · ${quotaNote}` : ''} · 앱 캐시 예열 ${warmed}개`)
}

main().catch((err) => {
  console.error('[build-safety-report] 실패:', err.message)
  process.exit(1)
})
