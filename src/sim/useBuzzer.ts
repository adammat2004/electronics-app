import { useEffect, useRef, useState } from 'react'
import type { PinState } from './sketch'

const KEY = 'spark-lab-sound-v1'

/**
 * Plays a simulated buzzer through the speakers: tone() at its frequency, or
 * an active buzzer's fixed 2.3 kHz beep while its pin is HIGH. Kept quiet.
 */
export function useBuzzer(pin: number | undefined, pins: Record<number, PinState>, running: boolean) {
  const [on, setOn] = useState(() => {
    try { return localStorage.getItem(KEY) !== 'off' } catch { return true }
  })
  const audio = useRef<{ ctx: AudioContext; osc: OscillatorNode; gain: GainNode } | null>(null)
  const state = pin === undefined ? undefined : pins[pin]
  const hz = !running || !on || !state ? 0 : state.tone ?? (state.high && state.mode === 'OUTPUT' ? 2300 : 0)

  useEffect(() => {
    if (pin === undefined) return
    if (hz > 0 && !audio.current) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctx) return
      const ctx = new Ctx()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'square'
      gain.gain.value = 0
      osc.connect(gain).connect(ctx.destination)
      osc.start()
      audio.current = { ctx, osc, gain }
    }
    const a = audio.current
    if (!a) return
    const t = a.ctx.currentTime
    if (hz > 0) a.osc.frequency.setValueAtTime(Math.max(20, Math.min(20000, hz)), t)
    a.gain.gain.setTargetAtTime(hz > 0 ? 0.03 : 0, t, 0.005)
  }, [hz, pin])

  useEffect(() => () => { void audio.current?.ctx.close() }, [])

  const toggle = () => {
    setOn(!on)
    try { localStorage.setItem(KEY, on ? 'off' : 'on') } catch { /* Memory only. */ }
  }
  return { soundOn: on, toggleSound: toggle }
}
