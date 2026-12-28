import { ImageResponse } from 'next/og'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { OG_HEIGHT, OG_WIDTH, ogTitleFontSize, parseOgCard } from '@/lib/og'

/**
 * GET /api/og — 페이지마다 다른 1200×630 공유 카드 PNG.
 *
 * 파라미터(k·kk·t·s·sl·d·b)는 각 라우트의 generateMetadata 가 만든다(og.ts).
 * 한글 깨짐을 막기 위해 Noto Sans KR(한글 음절 전체 포함 부분집합, OFL)을
 * assets/fonts 에 넣고 여기서 직접 읽어 ImageResponse 에 넘긴다.
 */

export const runtime = 'nodejs'

const FONT_PATH = join(process.cwd(), 'assets', 'fonts', 'NotoSansKR-Regular.og.ttf')

let fontCache: ArrayBuffer | null = null
function loadFont(): ArrayBuffer {
  if (fontCache) return fontCache
  const buf = readFileSync(FONT_PATH)
  fontCache = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer
  return fontCache
}

function rateOf(stat: string): number | null {
  const m = /^(\d+(?:\.\d+)?)%$/.exec(stat.trim())
  if (!m) return null
  const n = Number(m[1])
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : null
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const card = parseOgCard(searchParams)
  const font = loadFont()
  const titleSize = ogTitleFontSize(card.title)
  const rate = rateOf(card.stat)

  const image = new ImageResponse(
    (
      <div
        style={{
          width: OG_WIDTH,
          height: OG_HEIGHT,
          display: 'flex',
          flexDirection: 'column',
          padding: '46px 64px 40px',
          background: 'linear-gradient(180deg, #FFF1E0 0%, #FAF8F4 44%, #FAF8F4 100%)',
          fontFamily: 'NotoKR',
          color: '#1c1917',
        }}
      >
        {/* 상단: 브랜드 + 주간 배지 */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 50,
                height: 50,
                borderRadius: 14,
                background: '#ea580c',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 26,
              }}
            >
              퇴
            </div>
            <div style={{ display: 'flex', fontSize: 30, letterSpacing: '-0.02em' }}>퇴실 전 체크</div>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '9px 18px',
              borderRadius: 999,
              border: '2px solid #f0c9a8',
              background: '#ffffff',
              color: '#c2410c',
              fontSize: 21,
            }}
          >
            {card.badge}
          </div>
        </div>

        {/* 본문: 왼쪽 제목 / 오른쪽 실측 숫자 */}
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'space-between', gap: 44 }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ width: 12, height: 12, borderRadius: 999, background: '#ea580c' }} />
              <div style={{ fontSize: 25, color: '#ea580c', letterSpacing: '0.04em' }}>{card.kicker}</div>
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: titleSize,
                lineHeight: 1.16,
                letterSpacing: '-0.03em',
                color: '#1c1917',
              }}
            >
              {card.title}
            </div>
            {card.sub ? (
              <div style={{ display: 'flex', marginTop: 18, fontSize: 26, lineHeight: 1.4, color: '#57514a' }}>
                {card.sub}
              </div>
            ) : null}
          </div>

          {card.stat ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                justifyContent: 'center',
                width: 340,
                flexShrink: 0,
                padding: '28px 28px 26px',
                borderRadius: 24,
                background: '#ffffff',
                border: '2px solid #efe9e1',
                boxShadow: '0 10px 30px rgba(23,22,20,0.06)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  fontSize: 104,
                  lineHeight: 1,
                  color: rate !== null && rate < 30 ? '#ea580c' : '#047857',
                  letterSpacing: '-0.04em',
                }}
              >
                {card.stat}
              </div>
              {rate !== null ? (
                <div
                  style={{
                    display: 'flex',
                    width: 280,
                    height: 10,
                    marginTop: 16,
                    borderRadius: 999,
                    background: '#efe9e1',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      width: Math.max(6, Math.round((rate / 100) * 280)),
                      height: 10,
                      background: rate < 30 ? '#f97316' : '#047857',
                    }}
                  />
                </div>
              ) : null}
              {card.statLabel ? (
                <div
                  style={{
                    display: 'flex',
                    marginTop: 16,
                    fontSize: 23,
                    lineHeight: 1.35,
                    color: '#1c1917',
                    textAlign: 'right',
                    justifyContent: 'flex-end',
                  }}
                >
                  {card.statLabel}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* 하단: 출처 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '2px solid #1c1917',
            paddingTop: 18,
            fontSize: 22,
            color: '#57514a',
          }}
        >
          <div style={{ display: 'flex' }}>출처: GenRank.com · API v2 한국어 지수 · 주간 측정</div>
          <div style={{ display: 'flex', color: '#ea580c' }}>checkout-safety.vercel.app</div>
        </div>
      </div>
    ),
    {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      fonts: [{ name: 'NotoKR', data: font, weight: 400, style: 'normal' }],
      headers: {
        'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
      },
    },
  )
  return image
}
