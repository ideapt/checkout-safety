/**
 * v7.3 — 윤문체·개조식 문구 다듬기 · 가로 탭(짧은 세로 스크롤) · README.
 * 문구가 옛 어색한 번역투로 돌아가지 않는지, 탭이 접근성 속성과
 * hidden 패널(DOM 보존)로 되어 있는지 검사한다.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

import { buildQuestionCard } from '../src/lib/question-card.ts'
import type { SafetyReportSnapshot } from '../src/lib/safety-report.ts'

const root = join(import.meta.dirname, '..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')
const snapshot = JSON.parse(read('src/data/safety-report.json')) as SafetyReportSnapshot

test('v7.3 문구: 어색한 번역투 종결을 윤문체·개조식으로 다듬었다', () => {
  const home = read('src/app/page.tsx')
  assert.ok(home.includes('숫자: AI 답변에서 한 번도 언급되지 않은 안전 항목 수'))
  assert.ok(!home.includes('숫자는 AI가 한 번도 말하지 않은 안전 항목 수입니다'))

  const recent = read('src/components/RecentCheckBar.tsx')
  assert.ok(recent.includes('이 브라우저에만 저장 · 언제든 이어서 점검'))
  assert.ok(!recent.includes('답하다 멈춰도 여기서 이어집니다'))

  const weekly = read('src/components/WeeklyBadge.tsx')
  assert.ok(weekly.includes('GenRank.com 매주 일요일 갱신 · 다음 주부터 전주 대비 변동 항목 표시'))
  assert.ok(weekly.includes('지난주 대비 변동:'))

  const ticket = read('src/components/QuestionTicket.tsx')
  assert.ok(ticket.includes('숫자: 굵게 적은 항목이 나온 AI 답변 수'))
  assert.ok(ticket.includes('질문 {card.questions}개 · AI 답변 {card.answers}건'))

  const quick = read('src/components/QuickCheck.tsx')
  assert.ok(quick.includes('모르는 항목은 비워 두고, 맨 아래 주황 버튼만 누르세요.'))

  const checklist = read('src/components/ChecklistPanel.tsx')
  assert.ok(checklist.includes('체크 상태는 이 브라우저에만 저장'))
  assert.ok(!checklist.includes('체크 상태는 이 브라우저에\n          저장됩니다'))

  const guide = read('src/app/guide/page.tsx')
  assert.ok(guide.includes("'갈 곳 누르기'"))
  assert.ok(guide.includes("'아는 것만 답하기'"))
  assert.ok(guide.includes("'맨 아래 주황 버튼 누르기'"))
})

test('v7.3 질문 카드: 뽑힌 이유가 개조식 한 줄로 바뀌었다', () => {
  const kid = buildQuestionCard(snapshot, { places: ['stay'], who: ['kid'] })
  assert.equal(kid.items[0].reason, '아이 동반 시 먼저 확인')
  assert.ok(kid.items.some((i) => i.reason === 'AI가 적게 말한 항목'))
  const parent = buildQuestionCard(snapshot, { places: ['stay'], who: ['parent'] })
  assert.equal(parent.items[0].reason, '부모님 동반 시 먼저 확인')
})

test('v7.3 가로 탭: 접근성 속성과 hidden 패널(DOM 보존) 구조다', () => {
  const tabs = read('src/components/Tabs.tsx')
  assert.match(tabs, /role="tablist"/)
  assert.match(tabs, /role="tab"/)
  assert.match(tabs, /role="tabpanel"/)
  assert.match(tabs, /aria-selected=\{selected\}/)
  assert.match(tabs, /aria-controls=\{`\$\{baseId\}-panel-\$\{t\.id\}`\}/)
  assert.match(tabs, /aria-label=\{t\.label\}/)
  assert.match(tabs, /hidden=\{active !== i\}/)
  for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) assert.ok(tabs.includes(key), key)

  const css = read('src/app/globals.css')
  assert.ok(css.includes('v7.3 — 가로 탭'))
  assert.match(css, /\.tabpanel\[hidden\]\s*\{\s*display:\s*none;/)
})

test('v7.3 홈 탭 3개 · 질문 카드 탭 3개: 모든 기존 블록이 패널 안에 남아 있다', () => {
  const home = read('src/app/page.tsx')
  for (const s of ["label: '안전 질문'", "label: 'AI 사각지대'", "label: '알림·기준'"]) assert.ok(home.includes(s), s)
  for (const c of ['<RecentCheckBar', '<HomeTicket', '<BlindSpotBar', '<WeeklyBadge', '<DepartureAlarm', '<GenrankRow', '<HomeSelector', 'id="make"', 'id="standards"']) {
    assert.ok(home.includes(c), c)
  }

  const card = read('src/app/card/page.tsx')
  for (const s of ["label: '질문 카드'", "label: '점검·공유'", "label: '알림·기준'"]) assert.ok(card.includes(s), s)
  for (const c of ['<QuestionTicket', '<CardActions', '<DepartureAlarm', '<WeeklyBadge', '<SourceLine', 'id="gap-title"']) {
    assert.ok(card.includes(c), c)
  }
  assert.ok(card.includes('<Tabs key={choiceQuery(choice)}'))
})

test('v7.3 README: 가로 탭 절과 v7.3 행, 현재 테스트 수가 맞다', () => {
  const readme = read('README.md')
  assert.ok(readme.includes('| **v7.3**'))
  assert.ok(readme.includes('가로 탭'))
  assert.ok(readme.includes('숫자: AI 답변에서 한 번도 언급되지 않은 안전 항목 수'))
  assert.ok(readme.includes('66/66'))
})
