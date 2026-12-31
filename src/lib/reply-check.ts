/**
 * reply-check.ts — 업체에서 받은 답장을 물어본 질문과 하나씩 맞춰 보는 순수 함수.
 *
 * 안전한지 판정하지 않는다. 답장에 '있다'고 적혔는지, '없다'고 적혔는지, 답이 없는지만 가른다.
 * 근거가 된 문장을 늘 함께 돌려주어 사람이 다시 읽을 수 있게 한다. 브라우저 안에서만 돈다.
 */

export type ReplyAsk = { id: string; label: string; ask: string; /** '아니요'일 때 대신 할 일 */ tip?: string }
export type ReplyState = 'yes' | 'no' | 'partial' | 'unclear' | 'none'
export type ReplyFinding = ReplyAsk & {
  state: ReplyState
  /** 답장에서 근거로 읽은 부분 */
  quotes: string[]
  /** 여러 가지를 한 번에 물었을 때 아직 답이 없는 것 */
  missing: string[]
  /** 그중 일부만 '예'로 답했을 때, 다시 물을 것(답이 없거나 분명하지 않은 것) */
  again: string[]
}

type Part = { name: string; re: RegExp }

/** 질문마다 답장에서 찾을 말. 두 가지를 한 번에 물은 질문은 둘 다 답이 있어야 '있다'로 본다 */
const PARTS: Record<string, Part[]> = {
  'fire-exit': [{ name: '비상구', re: /비상구|비상\s?출구|비상\s?계단|피난|대피로|비상문/ }],
  'fire-equipment': [
    { name: '소화기', re: /소화기/ },
    { name: '화재경보기', re: /경보기|감지기|경보\s?장치/ },
  ],
  'evac-ladder': [{ name: '완강기', re: /완강기/ }],
  earthquake: [{ name: '지진 대피 장소', re: /지진|대피\s?장소|대피소/ }],
  hygiene: [{ name: '청소와 소독', re: /청소|소독|세탁/ }],
  'food-safety': [
    { name: '위생등급', re: /위생\s?등급|위생/ },
    { name: '원산지 표시', re: /원산지/ },
  ],
  allergy: [{ name: '알레르기 안내', re: /알레르기|알러지/ }],
  accessibility: [{ name: '계단 없는 길', re: /휠체어|유모차|계단|경사로|엘리베이터|승강기/ }],
  parking: [{ name: '주차', re: /주차/ }],
  cctv: [{ name: '밤에 연락되는 직원', re: /직원|관리자|관리인|상주|당직|연락|24\s?시간|사장/ }],
  aed: [{ name: 'AED나 구급함', re: /AED|심장\s?충격기|제세동기|구급함|구급상자|구급약/i }],
  'gas-electric': [{ name: '일산화탄소 경보기', re: /일산화탄소|CO\s?(경보|감지)/i }],
  water: [{ name: '안전요원', re: /안전\s?요원|구명조끼|라이프가드/ }],
  child: [{ name: '추락 방지 장치', re: /추락|안전바|방범창|난간|창문|잠금/ }],
  pet: [{ name: '반려동물 규정', re: /목줄|리드줄|접종|규정/ }],
  'camp-ext': [{ name: '소화기', re: /소화기/ }],
  'camp-alarm': [
    { name: '화재감지기', re: /화재\s?감지기|화재\s?경보기|연기\s?감지기|(?<!일산화탄소\s?|CO\s?|가스\s?)(?:감지기|경보기)/i },
    { name: '일산화탄소 경보기', re: /일산화탄소|CO\s?(경보|감지)/i },
  ],
  'camp-breaker': [{ name: '누전차단기', re: /누전|차단기/ }],
}

/** '막혀 있지 않습니다'처럼 부정형이지만 좋은 답 */
const GOOD_NOT = /(막혀\s?있지\s?않|막히지\s?않|막힘\s?없|문제\s?없|걱정\s?없|이상\s?없|계단\s?없이|계단이?\s?없)/
/** 있기는 하지만 쓸 수 없다는 답 */
const BLOCKED = /(막혀\s?있(?!지)|막혔|막아\s?(둬|놓|놨|뒀)|잠겨|잠가|고장)/
/** 하나뿐이라는 말은 '없다'가 아니다 */
const ONLY = /밖에\s?없/
const NO = /(없|안\s?됩|안\s?돼|안\s?되|안\s?합|안\s?해|불가|어렵|않|못\s?|아니요|아니오|아뇨|미설치)/
const VAGUE = /(확인해\s?(보|봐)|알아보|모르|글쎄|아마|것\s?같|예정|준비\s?중|문의해|추후)/
const YES = /(있|네$|네\s|넵|예$|예\s|됩니다|돼요|가능|비치|설치|구비|완비|갖추|갖춰|합니다|해요|드립니다|드려요|상주|표시|받았)/
const SHORT_YES = /^(네|넵|넹|예|예스|yes|ok|o|있|가능|그럼요|물론|당연|됩니다|다\s?있|모두\s?있)/i
const SHORT_NO = /^(아니|아뇨|아닙|no|x$|없|안\s?|불가)/i

type Verdict = 'yes' | 'no' | 'unclear'

function verdictOf(text: string): Verdict | null {
  if (VAGUE.test(text)) return 'unclear'
  if (BLOCKED.test(text)) return 'no'
  if (GOOD_NOT.test(text) || ONLY.test(text)) return 'yes'
  if (NO.test(text)) return 'no'
  if (YES.test(text)) return 'yes'
  return null
}

const CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮'

/** 답장 → [번호, 문장]. 번호가 없으면 null. 되물은 문장(물음표)은 답이 아니므로 뺀다 */
function chunks(reply: string): { no: number | null; text: string }[] {
  const text = reply
    .replace(/\r/g, '')
    .replace(/[①-⑮]/g, (c) => `\n${CIRCLED.indexOf(c) + 1}. `)
    // '1. 네 2. 아니요'처럼 한 줄에 이어 쓴 번호도 나눈다
    .replace(/(^|\s)(\d{1,2})\s?(?:[.)]|번)(?=\s|[가-힣])/g, '\n$2. ')
  const out: { no: number | null; text: string }[] = []
  for (const line of text.split('\n')) {
    const m = /^\s*(\d{1,2})\. ?(.*)$/.exec(line)
    const no = m ? Number(m[1]) : null
    for (const s of (m ? m[2] : line).split(/(?<=[.!?~])\s+/)) {
      const t = s.trim()
      if (t && !/\?\s*$/.test(t)) out.push({ no, text: t })
    }
  }
  return out
}

/** '소화기는 있는데 완강기는 없어요'를 두 조각으로 */
const clauses = (s: string) =>
  s.split(/[,;·]\s*|(?<=(?:있|없|하|되|됩니다|합니다|이|했|됐)(?:고|지만|는데|은데|으나|며|으며))\s*/).map((x) => x.trim()).filter(Boolean)

function findPart(part: Part, all: { no: number | null; text: string }[]): { verdict: Verdict; quote: string } | null {
  let vague: { verdict: Verdict; quote: string } | null = null
  for (const { text } of all) {
    const cs = clauses(text)
    for (let i = 0; i < cs.length; i++) {
      if (!part.re.test(cs[i])) continue
      // '소화기, 경보기 모두 있습니다'는 서술어가 뒤 조각에 있다
      let v: Verdict | null = null
      for (let j = i; j < cs.length && !v; j++) v = verdictOf(cs[j])
      // '비상구는 있는데 지금은 막혀 있어요'
      if (v === 'yes' && cs[i + 1] && BLOCKED.test(cs[i + 1])) v = 'no'
      if (v && v !== 'unclear') return { verdict: v, quote: text }
      vague ??= { verdict: 'unclear', quote: text }
    }
  }
  return vague
}

/** 답장을 질문 순서대로 맞춰 본다. 질문은 업체에 보낸 글의 번호 순서여야 한다 */
export function checkReply(reply: string, asks: ReplyAsk[]): ReplyFinding[] {
  const all = chunks(reply)
  return asks.map((a, idx) => {
    const parts = PARTS[a.id] ?? []
    const numbered = all.filter((c) => c.no === idx + 1)
    // 번호가 붙은 답이 있으면 그 답만 보고, 없으면 번호 없는 문장에서 찾는다
    const scope = numbered.length > 0 ? numbered : all.filter((c) => c.no === null)
    const found = parts.map((p) => ({ part: p, hit: findPart(p, scope) }))
    if (numbered.length > 0 && found.every((f) => !f.hit)) {
      // '1. 네'처럼 항목 이름 없이 답한 경우
      const t = numbered.map((c) => c.text).join(' ')
const v: Verdict = verdictOf(t) ?? (SHORT_NO.test(t) ? 'no' : SHORT_YES.test(t) ? 'yes' : 'unclear')
      return { ...a, state: v, quotes: [t], missing: [], again: [] }
    }
    const quotes = [...new Set(found.flatMap((f) => (f.hit ? [f.hit.quote] : [])))]
    const has = (v: Verdict) => found.some((f) => f.hit?.verdict === v)
    const missing = found.filter((f) => !f.hit).map((f) => f.part.name)
    const state: ReplyState =
      quotes.length === 0 ? 'none' : has('no') ? 'no' : has('unclear') ? 'unclear' : missing.length > 0 ? 'partial' : 'yes'
    const again = has('yes') ? found.filter((f) => !f.hit || f.hit.verdict === 'unclear').map((f) => f.part.name) : []
    return { ...a, state, quotes, missing: quotes.length > 0 ? missing : [], again }
  })
}

export const REPLY_LABEL: Record<ReplyState, string> = {
  yes: '예라고 답함',
  no: '아니요라고 답함',
  partial: '일부만 답함',
  unclear: '답이 분명하지 않음',
  none: '답이 없음',
}

/** 다시 물을 항목: 답이 없거나 분명하지 않거나 일부만 온 것 */
export function openAsks(findings: ReplyFinding[]): ReplyFinding[] {
  return findings.filter((f) => f.state === 'none' || f.state === 'unclear' || f.state === 'partial')
}

export function followUpMessage(findings: ReplyFinding[]): string {
  const open = openAsks(findings)
  if (open.length === 0) return ''
  const lines = open.map((f, i) => `${i + 1}. ${f.again.length > 0 ? `${f.again.join(', ')}도 있나요?` : f.ask}`)
  return `답변 감사합니다. ${open.length}가지만 한 번 더 확인 부탁드립니다.\n\n${lines.join('\n')}`
}
