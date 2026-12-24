import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import { Metrics, Pick, Slide } from '../components/LessonKit'
import Plot from '../components/Plot'
import { curve } from '../sim/curve'
import { Sym, WIRE } from '../components/Symbols'
import { detect, inductive, resonant, tuner, type TunerSettings } from '../sim/ac'

const STATIONS = [['News', 600], ['Music', 900], ['Talk', 936], ['Sport', 1400]] as const
const INITIAL: TunerSettings & { diode: boolean; nF: number } = { uH: 100, pF: 200, ohms: 150, diode: false, nF: 0 }

export default function RadioTuner() {
  const [s, change, reset] = useExperiment('radio-tuner', INITIAL)
  const m = tuner(s)
  const kHz = m.f0 / 1000
  const levels = STATIONS.map(([name, f]) => ({ name, f, level: m.response(f * 1000) }))
  const best = levels.reduce((a, b) => b.level > a.level ? b : a)
  const talk = levels[2].level
  const low = resonant(s.uH * 1e-6, 365e-12) / 1000, high = resonant(s.uH * 1e-6, 40e-12) / 1000
  const d = detect(s.diode, s.nF)
  const clear = s.diode && d.error < .15
  const near = (f: number) => Math.abs(kHz - f) <= f * .008

  const steps: Experiment[] = [
    {
      title: 'Pick a frequency',
      body: 'Every radio station arrives at the aerial at once. A coil resists fast signals and a capacitor resists slow ones. At one frequency the two are equal and cancel, and the circuit rings strongly. That is resonance.',
      task: 'Turn the tuning capacitor until the circuit is in tune with Sport at 1400 kHz.',
      hint: 'Less capacitance means a higher frequency. With this 100 µH coil you need about 129 pF.',
      error: near(1400) ? null : `The circuit is tuned to ${kHz.toFixed(0)} kHz. ${kHz > 1400 ? 'Add' : 'Remove'} some capacitance.`,
      success: 'At 1400 kHz the coil and the capacitor both have a reactance of about 880 Ω, in opposite directions. They cancel.',
    },
    {
      title: 'Cover the whole band',
      body: 'The tuning knob goes from 40 to 365 pF. Medium wave runs from about 530 to 1600 kHz, and this coil can’t reach the bottom of it.',
      task: 'Swap the coil so that you can tune in News at 600 kHz.',
      hint: 'f = 1 ÷ (2π√(LC)). A bigger coil lowers every frequency. Try 250 µH with about 281 pF.',
      error: s.uH === 100 ? `With 100 µH the lowest you can reach is ${low.toFixed(0)} kHz. Try another coil.` : !near(600) ? `You’re at ${kHz.toFixed(0)} kHz. Move the capacitor until you reach 600.` : s.uH !== 250 ? `That finds News, but this coil tops out at ${high.toFixed(0)} kHz and would miss Sport.` : null,
      success: 'A 250 µH coil with a 365 pF tuning capacitor covers the whole band. It’s the classic crystal radio pair.',
    },
    {
      title: 'Shut out the neighbours',
      body: 'Music is at 900 kHz and Talk is right beside it at 936. The coil’s resistance wastes energy and blurs the peak. Q measures the sharpness: reactance divided by resistance.',
      task: 'Tune to Music and get Talk below 20%.',
      hint: '900 kHz needs about 125 pF. Then choose the coil wire with the least resistance.',
      error: !near(900) ? `Tune to 900 kHz first. You’re at ${kHz.toFixed(0)} kHz.` : talk >= .2 ? `Talk still comes through at ${(talk * 100).toFixed(0)}%. Lower the coil’s resistance.` : null,
      success: `Q is now ${m.Q.toFixed(0)}, so the peak is narrow. Radio builders wind coils with litz wire, many thin strands, to keep the resistance low.`,
    },
    {
      title: 'Find the outline',
      body: 'An AM station sends its sound as the changing height of a fast wave. The top half and bottom half mirror each other, so on average they cancel out and a speaker hears nothing.',
      task: 'Add the diode to keep only the top half.',
      hint: 'Tick Detector diode.',
      error: !s.diode ? 'Fit the detector diode.' : s.nF ? 'Leave the smoothing capacitor out for now, so that you can see what the diode does alone.' : null,
      success: 'Only the top half is left. Its height follows the sound, but it’s still chopped into thousands of pulses a second.',
    },
    {
      title: 'Hear the music',
      body: 'A small capacitor holds each peak until the next one arrives and fills the gaps. Too small and the pulses come through. Too large and it can’t fall fast enough to follow the sound.',
      task: 'Tune to Music, then choose the capacitor that follows the sound best.',
      hint: 'With a 10 kΩ load, aim for a time constant of about 0.1 ms. R × C = 10,000 × 0.00000001.',
      error: !near(900) || talk >= .2 ? 'Tune to Music first, with Talk below 20%.' : !s.diode ? 'The detector needs its diode.' : !clear ? s.nF > 10 ? 'The capacitor holds on for too long and misses the dips.' : 'The output still drops between pulses. Try more capacitance.' : null,
      success: 'That’s a complete radio receiver. A real crystal set has just these parts and an earphone, and no battery at all.',
    },
  ]
  return <Lab id="radio-tuner" steps={steps} reset={reset} hardware={<>
    <p>You can build this as a crystal radio. It needs a strong AM station nearby, and many countries have switched theirs off, so check what you can still receive first.</p>
    <ol>
      <li>Parts: a 250 µH ferrite rod aerial coil, a 40 to 365 pF variable capacitor, a germanium diode such as a 1N34A, a 47 kΩ resistor, a 1 nF capacitor and a high-impedance crystal earphone.</li>
      <li>Connect the coil and the variable capacitor side by side.</li>
      <li>Run the diode from the top of the pair to the earphone. Put the 47 kΩ resistor and the 1 nF capacitor across the earphone.</li>
      <li>Connect the bottom of the pair to a good ground and the top to several metres of wire indoors.</li>
    </ol>
    <p><strong>Never put an aerial wire outside near power lines, and disconnect it before a thunderstorm.</strong> A normal silicon diode won’t work here. The signal is weaker than its 0.6 V turn-on voltage.</p>
  </>}>
    <div className="plot-pair"><Plot x={[500, 1650]} y={[0, 1.15]} xTicks={[[500, '500'], [900, '900'], [1300, '1300'], [1650, '1650 kHz']]} yTicks={[[0, '0'], [.5, '50%'], [1, '100%']]}
      label={`Response of the tuned circuit. The peak is at ${kHz.toFixed(0)} kilohertz. ${levels.map(l => `${l.name} at ${l.f} kilohertz: ${(l.level * 100).toFixed(0)}%`).join('. ')}.`}
      lines={[{ label: 'What the circuit lets through', color: '#50efc7', points: curve(500, 1650, f => m.response(f * 1000), 500) }]}>
      {(sx, sy) => levels.map(l => <g key={l.name}>
        <path d={`M${sx(l.f)} ${sy(0)}V${sy(l.level)}`} stroke="#fbbe68" strokeWidth="5" />
        <text x={sx(l.f) + (l.name === 'Music' ? -5 : l.name === 'Talk' ? 5 : 0)} y={28} textAnchor={l.name === 'Music' ? 'end' : l.name === 'Talk' ? 'start' : 'middle'} fontSize="15" fontWeight="600" fill="#fbbe68">{l.name}</text>
      </g>)}
    </Plot>
    <Plot x={[1, 3]} y={[-1.8, 1.8]} xTicks={[[1, '0'], [2, '1 ms'], [3, '2 ms']]} yTicks={[[-1, '−1'], [0, '0'], [1, '1']]}
      label={`The signal after the detector. ${!s.diode ? 'No diode: a fast wave with a changing height.' : !s.nF ? 'Diode only: pulses.' : clear ? 'It follows the sound closely.' : 'It follows the sound badly.'}`}
      lines={[
        { label: s.diode ? 'Output' : 'Radio wave (slowed down)', color: '#8f8bb8', points: d.points.filter(p => p.t >= .001).map(p => [p.t * 1000, p.out]) },
        { label: 'The sound we want', color: '#50efc7', dash: true, points: d.points.filter((p, i) => p.t >= .001 && i % 6 === 0).map(p => [p.t * 1000, p.audio]) },
      ]} /></div>
    <svg className="lab-diagram wide-text" viewBox="0 0 520 150" role="img" aria-label="Circuit: aerial, coil and tuning capacitor side by side, then a diode, a smoothing capacitor and an earphone.">
      <g fill="none" stroke={WIRE} strokeWidth="3" strokeLinejoin="round"><path d="M50 40V14M34 14L50 30L66 14M50 40H260M340 40H470V56M470 100V126H50M110 40V44M110 124V126M236 40V44M236 124V126M390 40V44M390 124V126M50 126V126" /><circle cx="470" cy="78" r="22" fill="#fff" /></g>
      <Sym kind="inductor" x={110} y={84} rot={90} /><Sym kind="capacitor" x={236} y={84} rot={90} />
      <Sym kind="diode" x={300} y={40} color={s.diode ? WIRE : '#b3b9ca'} /><Sym kind="capacitor" x={390} y={84} rot={90} color={s.nF ? WIRE : '#b3b9ca'} />
      <text x="126" y="90">{s.uH} µH</text><text x="260" y="90">{s.pF} pF</text><text x="414" y="116" className="small">{s.nF ? `${s.nF} nF` : 'none'}</text><text x="470" y="84" textAnchor="middle">Ear</text>
    </svg>
    <div className="lab-controls">
      <Slide label="Tuning capacitor" value={s.pF} min={40} max={365} unit="pF" onChange={pF => change({ pF })} />
      <Pick label="Coil" value={s.uH} options={[[100, '100 µH'], [250, '250 µH'], [600, '600 µH']] as const} onChange={uH => change({ uH })} />
      <Pick label="Coil resistance" value={s.ohms} options={[[150, '150 Ω'], [50, '50 Ω'], [15, '15 Ω']] as const} onChange={ohms => change({ ohms })} />
      <Pick label="Smoothing" value={s.nF} options={[[0, 'None'], [1, '1 nF'], [10, '10 nF'], [1000, '1 µF']] as const} onChange={nF => change({ nF })} />
      <label className="inline"><input type="checkbox" checked={s.diode} onChange={e => change({ diode: e.target.checked })} />Detector diode</label>
    </div>
    <Metrics items={[['Tuned to', `${kHz.toFixed(0)} kHz`], ['Strongest', best.level > .5 ? best.name : 'Nothing', best.level > .5 ? 'good' : undefined], ['Q', m.Q.toFixed(0)]]} />
    <p className="lab-note">Coil reactance here: {inductive(m.f0, s.uH * 1e-6).toFixed(0)} Ω. The second graph draws the radio wave far slower than it really is, so that you can see its shape.</p>
  </Lab>
}
