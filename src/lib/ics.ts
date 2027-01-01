/**
 * ics.ts — 「출발 전날 안전 점검 알림」 캘린더 파일(.ics) 생성기. 순수 함수만 둔다.
 *
 * - 서버·계정·로그인 없이 브라우저에서 바로 파일을 만들어 내려받는다.
 * - RFC 5545 규칙을 지킨다: CRLF 줄바꿈, TEXT 이스케이프(\\ \; \, \n),
 *   75옥텟 줄 접기(이어지는 줄은 공백 1칸으로 시작), UTC 시각(Z) 표기.
 * - 알림 시각: 출발일 전날 20:00 KST(= 11:00 UTC)에 시작하는 30분 일정.
 *   일정 시작 시각에 휴대폰 캘린더가 알려 주도록 VALARM(TRIGGER:PT0M)을 넣는다.
 *   시간대(VTIMEZONE) 없이 모든 휴대폰 캘린더가 같은 시각으로 읽도록 UTC 로 적는다.
 */

export type DepartureAlarmInput = {
  /** 출발일 (한국 날짜) 'YYYY-MM-DD' */
  departureDate: string
  /** 화면에 쓰는 이름 — 예: '숙소', '식당' 또는 질문 문장 */
  label: string
  /** 출발 전날 알림을 눌렀을 때 열 점검표 주소(절대 URL) */
  pageUrl: string
  /** UID 앞에 붙는 고유 조각 — 예: 'quick-stay', 'check-accommodations-best-pet-friendly' */
  seed: string
  /** 알림 시각(한국 시각, 0–23). 기본 20시 */
  hourKst?: number
  /** DTSTAMP 용 현재 시각(테스트에서 고정) */
  now?: Date
}

const KST_OFFSET_MS = 9 * 60 * 60 * 1000
const CRLF = '\r\n'

/** TEXT 값 이스케이프 — 역슬래시를 먼저, 그다음 세미콜론·쉼표·줄바꿈 순서 */
export function icsEscapeText(value: string): string {
  return value
    .replace(/\r\n|\r|\n/g, '\n')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n')
}

/** UTF-8 바이트 수 */
function utf8Bytes(ch: string): number {
  let n = 0
  for (const _ of ch) {
    const cp = ch.codePointAt(0) ?? 0
    n += cp <= 0x7f ? 1 : cp <= 0x7ff ? 2 : cp <= 0xffff ? 3 : 4
  }
  return n
}

/**
 * RFC 5545 §3.1 줄 접기: 한 줄이 75옥텟을 넘지 않게 CRLF + 공백으로 나눈다.
 * 멀티바이트 문자(한글) 중간은 자르지 않는다. 이어지는 줄은 공백 1옥텟을 포함해 75옥텟 이내.
 */
export function icsFoldLine(line: string): string {
  if (utf8Bytes(line) <= 75) return line
  const out: string[] = []
  let current = ''
  let currentBytes = 0
  let limit = 75
  for (const ch of line) {
    const b = utf8Bytes(ch)
    if (currentBytes + b > limit && current.length > 0) {
      out.push(current)
      current = ' ' + ch
      currentBytes = 1 + b
      limit = 75
    } else {
      current += ch
      currentBytes += b
    }
  }
  if (current.length > 0) out.push(current)
  return out.join(CRLF)
}

/** 'YYYY-MM-DD' → UTC 자정 Date. 형식이 틀리면 null */
export function parseYmdUtc(ymd: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd)
  if (!m) return null
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  const dt = new Date(Date.UTC(y, mo - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null
  return dt
}

/** 'YYYY-MM-DD' 에서 delta 일을 더한 'YYYY-MM-DD' */
export function addDaysYmd(ymd: string, delta: number): string {
  const d = parseYmdUtc(ymd)
  if (!d) throw new Error(`잘못된 날짜: ${ymd}`)
  d.setUTCDate(d.getUTCDate() + delta)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

/** Date → 'YYYYMMDDTHHMMSSZ' (UTC) */
export function icsUtcStamp(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return (
    `${date.getUTCFullYear()}${p(date.getUTCMonth() + 1)}${p(date.getUTCDate())}` +
    `T${p(date.getUTCHours())}${p(date.getUTCMinutes())}${p(date.getUTCSeconds())}Z`
  )
}

/** 한국 날짜와 시각 → UTC Date */
export function kstTime(ymd: string, hourKst: number): Date {
  const d = parseYmdUtc(ymd)
  if (!d) throw new Error(`잘못된 날짜: ${ymd}`)
  const hour = Math.min(23, Math.max(0, Math.trunc(hourKst)))
  // 그날 hourKst 시각 KST = UTC 로는 hourKst - 9 시. 음수면 전날로 넘어간다(UTC 연산으로 처리).
  return new Date(d.getTime() + hour * 60 * 60 * 1000 - KST_OFFSET_MS)
}

/** 출발일 전날 hourKst 시각의 UTC Date */
export function alarmStartUtc(departureDate: string, hourKst = 20): Date {
  return kstTime(addDaysYmd(departureDate, -1), hourKst)
}

/** 다운로드 파일 이름 — 예: checkout-safety-stay-2027-01-20.ics */
export function icsFileName(seed: string, departureDate: string): string {
  const safe = seed
    .toLowerCase()
    .replace(/[^a-z0-9가-힣-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48)
  return `checkout-safety-${safe || 'check'}-${departureDate}.ics`
}

/**
 * 「출발 전날 안전 점검 알림」 VCALENDAR 문자열.
 * 출발일이 올바른 'YYYY-MM-DD' 가 아니면 Error 를 던진다.
 */
export function buildDepartureAlarmIcs(input: DepartureAlarmInput): string {
  const { departureDate, label, pageUrl, seed } = input
  if (!parseYmdUtc(departureDate)) throw new Error(`출발일 형식이 올바르지 않습니다: ${departureDate}`)
  const start = alarmStartUtc(departureDate, input.hourKst ?? 20)
  const uidSlug = seed.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/-+/g, '-').slice(0, 64) || 'check'
  const uid = `departure-check-${uidSlug}-${departureDate}@checkout-safety.vercel.app`
  const summary = `출발 전날 안전 점검 — ${label}`
  const description = [
    `내일 출발합니다 · 떠나기 전에 ${label} 안전 점검표에서 확인할 항목을 챙겨 보세요.`,
    `점검표: ${pageUrl}`,
    '데이터 출처: GenRank.com',
  ].join('\n')

  return buildIcs([{ uid, start, summary, description, url: pageUrl }], input.now)
}

export type IcsEvent = { uid: string; start: Date; summary: string; description: string; url: string }

/** 30분짜리 일정들과, 시작 시각에 울리는 알림을 담은 VCALENDAR 문자열 */
export function buildIcs(events: IcsEvent[], now: Date = new Date()): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Checkout Safety//Departure Check Alarm//KO',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events.flatMap((e) => [
      'BEGIN:VEVENT',
      `UID:${e.uid}`,
      `DTSTAMP:${icsUtcStamp(now)}`,
      `DTSTART:${icsUtcStamp(e.start)}`,
      `DTEND:${icsUtcStamp(new Date(e.start.getTime() + 30 * 60 * 1000))}`,
      `SUMMARY:${icsEscapeText(e.summary)}`,
      `DESCRIPTION:${icsEscapeText(e.description)}`,
      `URL:${e.url.replace(/[\r\n]/g, '')}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${icsEscapeText(e.summary)}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ]

  return lines.map(icsFoldLine).join(CRLF) + CRLF
}
