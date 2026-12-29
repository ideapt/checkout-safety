import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** ImageResponse 에 넘길 한글 폰트. /api/og 와 /api/card 가 함께 쓴다. */
const FONT_PATH = join(process.cwd(), 'assets', 'fonts', 'NotoSansKR-Regular.og.ttf')

let fontCache: ArrayBuffer | null = null
export function loadOgFont(): ArrayBuffer {
  if (fontCache) return fontCache
  const buf = readFileSync(FONT_PATH)
  fontCache = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer
  return fontCache
}
