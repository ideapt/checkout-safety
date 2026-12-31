'use client'

import { useEffect, useRef, useState } from 'react'
import { findTone, heardAlarm } from '@/lib/alarm-test'

const SECONDS = 20

type State =
  | { kind: 'ready' }
  | { kind: 'listening'; left: number }
  | { kind: 'heard'; hz: number }
  | { kind: 'silent' }
  | { kind: 'blocked' }

/**
 * 도착해서 쓰는 시험. 베개 자리에 휴대폰을 두고 감지기의 시험 버튼을 누르면, 그 자리까지 소리가 오는지 듣는다.
 * 녹음하거나 보내지 않고, 그 순간의 음 높이만 이 기기에서 읽는다.
 */
export function AlarmListen() {
  const [state, setState] = useState<State>({ kind: 'ready' })
  const stop = useRef<(() => void) | null>(null)
  useEffect(() => () => stop.current?.(), [])

  async function listen() {
    stop.current?.()
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      })
    } catch {
      setState({ kind: 'blocked' })
      return
    }
    const ctx = new AudioContext()
    await ctx.resume()
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 4096
    analyser.smoothingTimeConstant = 0
    ctx.createMediaStreamSource(stream).connect(analyser)
    const spectrum = new Float32Array(analyser.frequencyBinCount)
    const tones: number[] = []
    const began = Date.now()
    const id = setInterval(() => {
      analyser.getFloatFrequencyData(spectrum)
      const tone = findTone(spectrum, ctx.sampleRate)
      if (tone) tones.push(tone)
      const hz = heardAlarm(tones)
      const left = SECONDS - Math.floor((Date.now() - began) / 1000)
      if (hz) {
        stop.current?.()
        setState({ kind: 'heard', hz })
      } else if (left <= 0) {
        stop.current?.()
        setState({ kind: 'silent' })
      } else setState({ kind: 'listening', left })
    }, 100)
    stop.current = () => {
      clearInterval(id)
      stream.getTracks().forEach((t) => t.stop())
      void ctx.close()
      stop.current = null
    }
    setState({ kind: 'listening', left: SECONDS })
  }

  const listening = state.kind === 'listening'
  return (
    <div className="listen">
      <ol className="listen-steps">
        <li>직원에게 감지기를 시험해 봐도 되는지 먼저 물어보세요.</li>
        <li>아이가 잘 자리의 베개 위에 휴대폰을 두고 아래 버튼을 누르세요.</li>
        <li>천장 감지기의 시험 버튼을 길게 누르세요.</li>
      </ol>
      <button
        type="button"
        className="quick-btn quick-go"
        onClick={() => {
          if (listening) {
            stop.current?.()
            setState({ kind: 'ready' })
          } else void listen()
        }}
      >
        {listening ? '그만 듣기' : '베개 자리에서 듣기'}
      </button>
      <div className="listen-result" data-state={state.kind}>
        {listening ? <p aria-hidden="true">듣는 중 · {state.left}초</p> : null}
        <div role="status">
          {state.kind === 'heard' ? (
            <>
              <p className="listen-big">베개 자리에서 들립니다</p>
              <p>{state.hz.toLocaleString('ko-KR')}Hz의 높은 소리가 이어졌습니다. 다른 방에서도 문을 닫고 한 번 더 해 보세요.</p>
            </>
          ) : null}
          {state.kind === 'silent' ? (
            <>
              <p className="listen-big">{SECONDS}초 동안 잡힌 경보음이 없습니다</p>
              <p>귀로도 들리지 않았다면 직원에게 알리고 방을 바꾸거나 휴대용 경보기를 쓰세요. 말로 안내하는 감지기는 이 시험에 잡히지 않을 수 있습니다.</p>
            </>
          ) : null}
          {state.kind === 'blocked' ? (
            <p>마이크를 쓸 수 없습니다. 브라우저 설정에서 허용하거나, 베개에 누워 귀로 들어 보세요.</p>
          ) : null}
        </div>
      </div>
      <p className="card-hint">녹음하지 않고 소리의 높이만 이 휴대폰에서 읽습니다 · 불을 피우거나 연기를 내서 시험하지 마세요 · 소리가 잡혀도 감지기가 연기를 잘 찾는지는 알 수 없습니다.</p>
    </div>
  )
}
