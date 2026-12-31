/** 화재경보기처럼 짧고 높은 삐 소리. 파일을 내려받지 않고 브라우저가 그 자리에서 만든다. */
let ctx: AudioContext | null = null

/** 버튼을 누른 순간에 불러야 휴대폰 브라우저가 소리를 허락한다 */
export function unlockSound(): void {
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
  } catch {
    ctx = null
  }
}

export function beep(ms = 90, volume = 0.12): void {
  if (!ctx) return
  const t = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'square'
  osc.frequency.value = 3100
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(volume, t + 0.005)
  gain.gain.setValueAtTime(volume, t + ms / 1000 - 0.01)
  gain.gain.linearRampToValueAtTime(0, t + ms / 1000)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + ms / 1000)
}
