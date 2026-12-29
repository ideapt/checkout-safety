import { ImageResponse } from 'next/og'
import reportJson from '@/data/safety-report.json'
import { weekLabel } from '@/lib/format'
import { loadOgFont } from '@/lib/og-font'
import { buildQuestionCard, cardTitle, parseChoice } from '@/lib/question-card'
import type { SafetyReportSnapshot } from '@/lib/safety-report'

/**
 * GET /api/card?t=stay,dining&w=kid — 가족 대화방에 올릴 1080×1350 질문 카드 PNG.
 * 주소에는 장소와 사람만 받는다. 문구와 수치는 서버가 스냅샷에서 다시 계산하므로 주소로 바꿀 수 없다.
 */

export const runtime = 'nodejs'

const snapshot = reportJson as unknown as SafetyReportSnapshot
const INK = '#1c1917'
const PAPER = '#faf4e8'
const ORANGE = '#c2410c'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const card = buildQuestionCard(snapshot, parseChoice(searchParams.get('t'), searchParams.get('w')))

  return new ImageResponse(
    (
      <div style={{ width: 1080, height: 1350, display: 'flex', padding: 48, background: '#ea580c', fontFamily: 'NotoKR', color: INK }}>
        <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', background: PAPER }}>
          <div style={{ display: 'flex', flexDirection: 'column', padding: '52px 56px 36px' }}>
            <div style={{ display: 'flex', fontSize: 30, color: ORANGE }}>예약 전 질문 카드</div>
            <div style={{ display: 'flex', marginTop: 12, fontSize: 66, lineHeight: 1.2, letterSpacing: '-0.04em' }}>{cardTitle(card)}</div>
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '0 56px' }}>
            {card.items.map((i) => (
              <div key={i.topicId} style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 36, borderTop: `3px solid ${INK}` }}>
                <div style={{ width: 220, display: 'flex', alignItems: 'baseline', color: ORANGE }}>
                  <div style={{ display: 'flex', fontSize: 104, letterSpacing: '-0.05em' }}>{String(i.mentioned)}</div>
                  <div style={{ display: 'flex', fontSize: 40 }}>{`/${i.answers}`}</div>
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', fontSize: 28, color: '#57514a' }}>{`${i.label} · ${i.reason}`}</div>
                  <div style={{ display: 'flex', marginTop: 6, fontSize: 42, lineHeight: 1.35, letterSpacing: '-0.03em', wordBreak: 'keep-all' }}>{i.ask}</div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', margin: '0 56px', padding: '30px 0 40px', borderTop: `4px dashed ${INK}`, fontSize: 27, lineHeight: 1.5, color: '#57514a' }}>
            <div style={{ display: 'flex' }}>숫자는 그 항목의 단어가 나온 AI 답변 수입니다</div>
            <div style={{ display: 'flex' }}>{`출처: GenRank.com · ${weekLabel(card.weekStart)} 측정 · 퇴실 전 체크`}</div>
          </div>
          <div style={{ position: 'absolute', left: -24, bottom: 128, width: 48, height: 48, borderRadius: 24, background: '#ea580c' }} />
          <div style={{ position: 'absolute', right: -24, bottom: 128, width: 48, height: 48, borderRadius: 24, background: '#ea580c' }} />
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
      fonts: [{ name: 'NotoKR', data: loadOgFont(), weight: 400, style: 'normal' }],
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' },
    },
  )
}
