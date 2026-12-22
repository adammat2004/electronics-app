import { useEffect, useState } from 'react'
import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import { Metrics, Pick, Slide } from '../components/LessonKit'
import Plot from '../components/Plot'
import { WIRE } from '../components/Symbols'
import { timer555, trace555 } from '../sim/timer555'

interface Settings { fixed: number; pot: number; turn: number; uF: number; diode: boolean }
const INITIAL: Settings = { fixed: 1, pot: 100, turn: 10, uF: 10, diode: false }
const RA = 4700
const LOWEST = 40, HIGHEST = 208

/** Clicks or a steady note, matching the simulated output. */
function useSound(on: boolean, hz: number, duty: number) {
  useEffect(() => {
    if (!on) return
    const ctx = new AudioContext()
    const gain = ctx.createGain()
    gain.gain.value = .08
    gain.connect(ctx.destination)
    if (hz > 20) {
      const osc = ctx.createOscillator()
      osc.type = 'square'
      osc.frequency.value = hz
      osc.connect(gain)
      osc.start()
    } else {
      // One cycle of the output, looped.
      const buffer = ctx.createBuffer(1, Math.max(1, Math.round(ctx.sampleRate / hz)), ctx.sampleRate)
      const data = buffer.getChannelData(0)
      const edge = Math.round(data.length * duty)
      for (let i = 0; i < data.length; i++) {
        const since = i < edge ? i : i - edge
        data[i] = (i < edge ? 1 : -1) * Math.exp(-since / (ctx.sampleRate * .004))
      }
      const src = ctx.createBufferSource()
      src.buffer = buffer
      src.loop = true
      src.connect(gain)
      src.start()
    }
    return () => { void ctx.close() }
  }, [on, hz, duty])
}

export default function Metronome() {
  const [s, change, reset] = useExperiment('metronome', INITIAL)
  const [listen, setListen] = useState(false)
  const rbOf = (turn: number) => (s.fixed + s.pot * turn / 100) * 1000
  const settings = { ra: RA, rb: rbOf(s.turn), c: s.uF * 1e-6, diode: s.diode }
  const m = timer555(settings)
  const fastest = timer555({ ...settings, rb: rbOf(0) }).bpm, slowest = timer555({ ...settings, rb: rbOf(100) }).bpm
  const covers = slowest <= LOWEST && fastest >= HIGHEST
  useSound(listen, m.hz, m.duty)
  const seconds = m.hz > 20 ? 4 / m.hz : 3
  const trace = trace555(settings, seconds)
  const ms = (v: number) => v < 1 ? `${(v * 1000).toFixed(v < .01 ? 1 : 0)} ms` : `${v.toFixed(2)} s`
  const hz = m.hz < 20 ? `${m.hz.toFixed(2)} Hz` : `${m.hz.toFixed(0)} Hz`

  const steps: Experiment[] = [
    {
      title: 'A clock without code',
      body: 'A 555 timer watches one capacitor. It lets it charge to two thirds of the supply, then drains it to one third, over and over. The output flips each time. Two resistors, RA and RB, set the speed.',
      task: 'Turn the knob until the light blinks about once a second (0.95 to 1.05 Hz).',
      hint: 'More resistance fills the capacitor more slowly. You need RB at about 68 kΩ.',
      error: s.uF !== 10 ? 'Keep the 10 µF capacitor.' : m.hz < .95 || m.hz > 1.05 ? `It’s running at ${hz}. Turn the knob ${m.hz > 1.05 ? 'up' : 'down'}.` : null,
      success: 'The capacitor swings between 3 V and 6 V on a 9 V supply. The supply voltage hardly affects the timing, because both limits move with it.',
    },
    {
      title: 'Keep time',
      body: 'Musicians count beats per minute. 120 BPM is a brisk march and works out at 2 blinks a second.',
      task: 'Set the metronome to 120 BPM, give or take 3.',
      hint: 'f = 1.44 ÷ ((RA + 2RB) × C). For 2 Hz with 10 µF, RB comes to about 34 kΩ.',
      error: s.uF !== 10 ? 'Keep the 10 µF capacitor.' : Math.abs(m.bpm - 120) > 3 ? `You’re at ${m.bpm.toFixed(0)} BPM.` : null,
      success: 'Twice the beat needs about half the resistance.',
    },
    {
      title: 'A short, sharp click',
      body: 'The output is HIGH for longer than it’s LOW, because the capacitor charges through both resistors but drains through only RB. A diode across RB lets the charging current skip it.',
      task: 'Fit the diode so that the output is HIGH for less than 10% of the time, still at 120 BPM.',
      hint: 'Tick Diode across RB. The beat speeds up a little, so set the knob again.',
      error: !s.diode ? 'Fit the diode across RB.' : m.duty >= .1 ? `The output is HIGH for ${(m.duty * 100).toFixed(0)}% of the time.` : Math.abs(m.bpm - 120) > 3 ? `Now you’re at ${m.bpm.toFixed(0)} BPM. Adjust the knob.` : null,
      success: 'The light now flashes for about 33 ms and the click is crisp. It also saves battery, because the LED is off most of the time.',
    },
    {
      title: 'Give the knob a useful range',
      body: 'A real metronome covers 40 to 208 BPM. The fixed resistor sets the fastest speed, when the knob is at zero. The knob’s size sets the slowest.',
      task: 'Choose the fixed resistor and the knob so that one full turn covers 40 to 208 BPM.',
      hint: 'At 208 BPM one beat lasts 288 ms, so RB is about 37 kΩ. At 40 BPM it lasts 1.5 s, so RB is about 212 kΩ.',
      error: !s.diode || s.uF !== 10 ? 'Keep the diode and the 10 µF capacitor.' : fastest < HIGHEST ? `The fastest setting is only ${fastest.toFixed(0)} BPM. Use a smaller fixed resistor.` : slowest > LOWEST ? `The slowest setting is ${slowest.toFixed(0)} BPM. Use a bigger knob.` : fastest > 400 ? 'That covers it, but most of the turn is wasted on speeds nobody plays. Use a bigger fixed resistor.' : slowest < 20 ? 'That covers it, but the useful range is squeezed into one end of the knob. Try a smaller one.' : null,
      success: 'The fixed resistor also protects the chip. It stops RB from ever reaching zero.',
    },
    {
      title: 'From click to note',
      body: 'Speed the same circuit up past about 20 Hz and separate clicks blur into a note. Orchestras tune to the A at 440 Hz.',
      task: 'Change the capacitor and turn the knob until you get 440 Hz, give or take 5.',
      hint: 'With the diode, one cycle is 0.693 × (RA + RB) × C. Use 22 nF and about 144 kΩ.',
      error: s.uF === 10 ? 'The big capacitor is too slow. Try a smaller one.' : Math.abs(m.hz - 440) > 5 ? `It’s playing ${hz}.` : null,
      success: 'Same chip, same knob, one new capacitor. Toy organs and early electronic music worked exactly like this.',
    },
  ]
  return <Lab id="metronome" steps={steps} reset={reset} hardware={<>
    <ol>
      <li>Parts: an NE555, a 9 V battery and clip, 4.7 kΩ, 33 kΩ and 470 Ω resistors, a 250 kΩ potentiometer, 10 µF, 100 µF and 10 nF capacitors, a 1N4148 diode, an LED and a passive buzzer.</li>
      <li>Put the 555 across the gap with its dot at the top left. That corner is pin 1. Count down the left side, then up the right.</li>
      <li>Pin 1 goes to ground. Pins 8 and 4 go to 9 V.</li>
      <li>4.7 kΩ (RA) from 9 V to pin 7. The 33 kΩ resistor and the potentiometer in a row (RB) from pin 7 to pin 6. Join pins 6 and 2.</li>
      <li>10 µF from pin 6 to ground, with its stripe to ground. 10 nF from pin 5 to ground.</li>
      <li>The diode goes from pin 7 to pin 6, with its stripe towards pin 6.</li>
      <li>LED and 470 Ω from pin 3 to ground. Add the buzzer from pin 3 to ground to hear the beat. Put the 100 µF capacitor across the battery.</li>
    </ol>
    <p>A real one won’t match the numbers exactly. Electrolytic capacitors can be 20% off, so set the final speed by ear against a phone app.</p>
    <p><a href="https://www.ti.com/lit/ds/symlink/ne555.pdf" target="_blank" rel="noreferrer">NE555 datasheet</a></p>
  </>}>
    <svg className="lab-diagram wide-text" viewBox="0 0 520 212" role="img" aria-label={`555 timer with RA 4.7 kilohms, RB ${(settings.rb / 1000).toFixed(0)} kilohms and a ${s.uF === .022 ? '22 nanofarad' : `${s.uF} microfarad`} capacitor. It runs at ${hz}.`}>
      <g fill="none" stroke={WIRE} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M30 20H290V40M120 20V30M120 74V84H230M120 84V94M120 138V150H230M120 150V160M112 160H128M112 168H128M120 168V194M30 194H470M290 170V194M350 104H400M470 104V130M470 174V194" />
        <rect x="113" y="30" width="14" height="44" fill="#fff" /><rect x="113" y="94" width="14" height="44" fill="#fff" />
        {s.diode && <><path d="M120 86H176V104M176 126V148H120" strokeWidth="2.5" /><path d="M165 104H187L176 124ZM165 126H187" fill={WIRE} /></>}
        <rect x="230" y="40" width="120" height="130" rx="8" fill="#23263d" stroke="#23263d" />
        <path d="M92 134L148 100M140 100H148V108" strokeWidth="2.5" />
      </g>
      <text x="290" y="112" textAnchor="middle" style={{ fill: 'white', fontSize: 22 }}>555</text>
      <text x="106" y="58" textAnchor="end">4.7 kΩ</text><text x="90" y="122" textAnchor="end">{(settings.rb / 1000).toFixed(0)} kΩ</text><text x="106" y="170" textAnchor="end">{s.uF === .022 ? '22 nF' : `${s.uF} µF`}</text>
      <text x="24" y="14" className="small">9 V</text>
      <rect x="400" y="96" width="34" height="16" rx="3" fill="#D9B98A" /><path d="M434 104H470" stroke={WIRE} strokeWidth="3" />
      <g className={m.hz > 12 ? undefined : 'beat'} style={{ animationDuration: `${m.period}s` }}>
        <circle cx="470" cy="152" r="34" fill="#ff6a5f" opacity=".3" className="halo" /><circle cx="470" cy="152" r="20" fill="#ff5548" stroke="#b32b22" strokeWidth="2.5" />
      </g>
    </svg>
    <Plot x={[0, seconds]} y={[0, 9]} xTicks={[[0, '0'], [seconds / 2, ms(seconds / 2)], [seconds, ms(seconds)]]} yTicks={[[0, '0 V'], [3, '3 V'], [6, '6 V'], [9, '9 V']]}
      label={`The capacitor swings between 3 and 6 volts. The output is high for ${ms(m.high)} and low for ${ms(m.low)}.`}
      lines={[{ label: 'Output', color: '#fbbe68', points: trace.map(p => [p.t, p.out]) }, { label: 'Capacitor', color: '#50efc7', points: trace.map(p => [p.t, p.cap]) }]} />
    <div className="lab-controls">
      <Slide label="Knob" value={s.turn} min={0} max={100} step={.5} unit="%" onChange={turn => change({ turn })} />
      <Pick label="Fixed resistor" value={s.fixed} options={[[1, '1 kΩ'], [33, '33 kΩ'], [100, '100 kΩ']] as const} onChange={fixed => change({ fixed })} />
      <Pick label="Knob size" value={s.pot} options={[[100, '100 kΩ'], [250, '250 kΩ'], [1000, '1 MΩ']] as const} onChange={pot => change({ pot })} />
      <Pick label="Capacitor" value={s.uF} options={[[10, '10 µF'], [1, '1 µF'], [.022, '22 nF']] as const} onChange={uF => change({ uF })} />
      <label className="inline"><input type="checkbox" checked={s.diode} onChange={e => change({ diode: e.target.checked })} />Diode across RB</label>
      <label className="inline"><input type="checkbox" checked={listen} onChange={e => setListen(e.target.checked)} />Sound on</label>
    </div>
    <Metrics items={[['Speed', m.hz < 20 ? `${m.bpm.toFixed(0)} BPM` : hz], ['HIGH / LOW', `${ms(m.high)} / ${ms(m.low)}`], ['Knob range', m.hz < 20 ? `${slowest.toFixed(0)} to ${fastest.toFixed(0)}` : 'Musical', covers ? 'good' : undefined]]} />
    <p className="lab-note">An ideal timer: a real diode and capacitor shift the timing by a few percent. RB is the fixed resistor plus the knob.</p>
  </Lab>
}
