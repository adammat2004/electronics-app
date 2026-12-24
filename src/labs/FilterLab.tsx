import { response, sample, type FilterSettings } from '../sim/filter'
import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'

const INITIAL: FilterSettings = { resistance: 10000, capacitance: 0, load: false, buffer: false }

function Schematic({ values }: { values: FilterSettings }) {
  const { resistance, capacitance, load, buffer } = values
  return <svg viewBox="0 0 640 215" className="lab-diagram" role="img" aria-label="Sensor through series resistor, optional shunt capacitor, op-amp voltage follower and load">
    <g fill="none" stroke="#424c6a" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
      <path d="M37 78H92l5 -10 10 20 10 -20 10 20 10 -20 10 20 5 -10H267" />
      {capacitance > 0 && <>
        <path d="M218 78V129M194 129H242M194 139H242M218 139V180M200 180H236M206 187H230M213 194H223" />
        <circle cx="218" cy="78" r="4" fill="#424c6a" />
      </>}
      {buffer ? <>
        <path d="M267 78H313M313 47L313 148L411 98Z" stroke="#0b37c4" fill="#e8eefd" />
        <path d="M411 98H448V78H480M448 98V173H279V118H313" />
        <path d="M323 78h12m-6 -6v12M323 118h12" stroke="#0b37c4" />
        <circle cx="448" cy="98" r="4" fill="#424c6a" />
      </> : <path d="M267 78H480" />}
      <path d="M480 78H598" />
      {load && <>
        <path d="M509 78V106l-10 5 20 10 -20 10 20 10 -20 10 10 5V180M491 180H527M497 187H521M504 194H514" />
        <circle cx="509" cy="78" r="4" fill="#424c6a" />
      </>}
    </g>
    <circle cx="37" cy="78" r="6" fill="#e48516" /><circle cx="598" cy="78" r="6" fill="#0d927a" />
    <text x="37" y="58" textAnchor="middle">In</text>
    <text x="122" y="53" textAnchor="middle">{resistance / 1000} kΩ</text>
    <text x="184" y="138" textAnchor="end">{capacitance ? `${capacitance} nF` : 'No capacitor'}</text>
    <text x="360" y="28" textAnchor="middle">{buffer ? 'Voltage follower' : 'Passive circuit'}</text>
    {load && <text x="532" y="137">10 kΩ</text>}
    <text x="598" y="58" textAnchor="middle">Out</text>
  </svg>
}

function Scope({ model }: { model: ReturnType<typeof response> }) {
  const samples = Array.from({ length: 1001 }, (_,i) => sample(model, i * .0001))
  const path = (key: 'input' | 'output') => samples.map((s, i) => `${i ? 'L' : 'M'}${(48 + i * .57).toFixed(2)} ${(214 - s[key] * 38).toFixed(2)}`).join('')
  return <svg viewBox="0 0 640 248" style={{ width:'100%', background: 'var(--dark)', borderRadius: 12 }} role="img" aria-label="Oscilloscope, 100 milliseconds of input in amber and filtered output in green">
    <defs><pattern id="grid" x="48" y="24" width="57" height="38" patternUnits="userSpaceOnUse"><path d="M0 38V0H57" fill="none" stroke="#4b5878" strokeWidth="1.25" /></pattern></defs>
    <rect x="48" y="24" width="570" height="190" fill="url(#grid)" stroke="#505170" />
    <g fontSize="13" fontFamily="var(--mono)" fill="#d2d3e2">
      {[0,1,2,3,4,5].map(v => <text key={v} x="10" y={218 - v*38}>{v} V</text>)}
      <text x="48" y="235">0 ms</text><text x="618" y="235" textAnchor="end">100 ms</text>
      <text x="265" y="235" fill="#fbbe68">● In</text><text x="345" y="235" fill="#50efc7">● Out</text>
    </g>
    <path d={path('input')} fill="none" stroke="#fbbe68" strokeWidth="1.9" />
    <path d={path('output')} fill="none" stroke="#50efc7" strokeWidth="2.4" />
  </svg>
}

export default function FilterLab() {
  const [values, change, reset] = useExperiment('active-filter', INITIAL)
  const { resistance, capacitance, buffer, load } = values
  const model = response(values)
  const { cutoff, signal, noise } = model
  const passive = buffer || load ? 'Leave the buffer and load disconnected for this test.' : null
  const parts = resistance !== 10000 || capacitance !== 100 ? 'Use a 10 kΩ resistor and 100 nF capacitor for this measurement.' : null
  const steps: Experiment[] = [
    {
      title: 'Find the noise',
      body: 'A sensor produces a slow 10 Hz signal with 500 Hz interference. The scope shows one full sensor cycle. The fast ripples are noise. A capacitor connected to ground gives higher frequencies an easier path away from the output.',
      task: 'Keep the 10 kΩ resistor. Connect a 10 nF capacitor to ground and compare the two traces.',
      hint: 'Use the capacitor menu. At this small capacitance most of the ripple still gets through.',
      error: passive ?? (capacitance === 10 && resistance === 10000 ? null : 'Choose 10 kΩ and 10 nF. Watch the green trace separate from the amber trace.'),
      success: 'The output lags the input and still carries most of the interference. Let’s move the cutoff lower.',
    },
    {
      title: 'Set the cutoff',
      body: 'At cutoff the amplitude falls to 70.7% of the low-frequency value (−3 dB). For an unloaded resistor and capacitor, cutoff in Hz is 1 ÷ (2πRC), with R in ohms and C in farads.',
      task: 'Keep 10 kΩ. Adjust capacitance for a cutoff between 150 and 170 Hz. Compare the signal and noise percentages.',
      hint: 'Increasing C by a factor of ten lowers the cutoff by the same factor. 100 nF is 0.0000001 F.',
      error: passive ?? parts,
      success: 'The cutoff is about 159 Hz. More than 99% of the 10 Hz signal remains, along with about 30% of the noise amplitude.',
    },
    {
      title: 'Connect a load',
      body: 'A device connected to this filter draws current. Model that input with a 10 kΩ resistor to ground. It forms a voltage divider with the series resistor, even at very low frequencies.',
      task: 'Keep the previous RC values. Add the load without a buffer and bring the 10 Hz output down to about half.',
      hint: 'Enable the 10 kΩ load. The resistance seen by the capacitor is now 10 kΩ in parallel with 10 kΩ, or 5 kΩ.',
      error: parts ?? (!load || buffer ? 'Connect the load directly. Switch off the op-amp buffer.' : null),
      success: 'The output centre drops from 2.5 V to 1.25 V and the cutoff doubles. The load changed both the gain and the filter.',
    },
    {
      title: 'Buffer the sensor',
      body: 'A voltage follower connects its output back to the negative input. The op-amp draws very little current at its positive input and supplies the load current from its power rails.',
      task: 'Add the op-amp buffer between the filter and the 10 kΩ load. Recover at least 99% of the sensor amplitude.',
      hint: 'Keep both the load and buffer enabled. The buffer isolates the capacitor from the load.',
      error: parts ?? (!load || !buffer ? 'Enable both the load and the buffer.' : null),
      success: 'The loaded circuit now behaves like the original unloaded RC network. This is a first-order active low-pass filter.',
    },
    {
      title: 'Meet a signal specification',
      body: 'Lowering cutoff removes more ripple but also weakens and delays your signal. Select a pair of components that preserves useful detail while reducing the interference.',
      task: 'With the buffer and load connected, keep at least 95% of the 10 Hz amplitude and less than 10% of the 500 Hz noise.',
      hint: 'Aim for a cutoff between 31 and 50 Hz. Try 47 kΩ with 100 nF.',
      error: !load || !buffer ? 'Keep the buffer and load connected.' : signal.magnitude < .95 ? 'The signal is too weak. Raise the cutoff by decreasing R or C.' : noise.magnitude >= .1 ? 'Too much interference. Lower the cutoff by increasing R or C.' : null,
      success: 'Your filtered signal meets both limits. The remaining shift along the time axis is the filter’s phase lag.',
    },
  ]
  return (
    <Lab id="active-filter" steps={steps} reset={reset} hardware={<>
      <p>Use a regulated 5 V supply, breadboard, MCP6002 in an 8-pin DIP package, two 100 nF ceramic capacitors, 47 kΩ and 10 kΩ resistors, a signal generator and a scope. Wire with power off.</p>
      <ol>
        <li>Put the chip across the board gap. Check the <a href="https://ww1.microchip.com/downloads/en/DeviceDoc/MCP6001-1R-1U-2-4-1-MHz-Low-Power-Op-Amp-DS20001733L.pdf" target="_blank" rel="noreferrer">MCP6002 pinout</a>. Pin 8 goes to +5 V and pin 4 to ground. Place a 100 nF bypass capacitor directly across those supply pins.</li>
        <li>Run the input through 47 kΩ to pin 3. Connect the other 100 nF capacitor between pin 3 and ground. Link pin 1 to pin 2. Connect 10 kΩ from pin 1 to ground.</li>
        <li>For the unused amplifier, tie pin 6 to pin 7 and pin 5 to ground. Share the low-voltage circuit ground with the generator and scope.</li>
        <li>Apply a 1 V peak-to-peak sine centred at 2.5 V. Compare the input and pin 1 at 10 Hz and 500 Hz separately. Expect about 0.96 V and 0.068 V peak-to-peak respectively.</li>
      </ol>
    </>}>
      <Schematic values={values} />
      <div className="lab-controls">
        <label>Series resistor<select value={resistance} onChange={e => change({ resistance: Number(e.target.value) })}>
          {[1000,2200,4700,10000,22000,33000,47000,100000].map(r => <option key={r} value={r}>{r / 1000} kΩ</option>)}
        </select></label>
        <label>Capacitor<select value={capacitance} onChange={e => change({ capacitance: Number(e.target.value) })}>
          {[0,10,47,100,220,470,1000].map(c => <option key={c} value={c}>{c ? `${c} nF` : 'None'}</option>)}
        </select></label>
        <label className="inline"><input type="checkbox" checked={load} onChange={e => change({ load: e.target.checked })} />10 kΩ load</label>
        <label className="inline"><input type="checkbox" checked={buffer} onChange={e => change({ buffer: e.target.checked })} />Op-amp buffer</label>
      </div>
      <Scope model={model} />
      <dl className="lab-metrics" aria-live="polite">
        <div><dt>Cutoff</dt><dd>{isFinite(cutoff) ? `${cutoff.toFixed(1)} Hz` : 'None'}</dd></div>
        <div><dt>10 Hz signal</dt><dd>{(signal.magnitude * 100).toFixed(1)}%</dd></div>
        <div><dt>500 Hz noise</dt><dd>{(noise.magnitude * 100).toFixed(1)}%</dd></div>
      </dl>
      <p className="lab-note">Percentages show output amplitude relative to input for each frequency. The model assumes an ideal source, ideal buffer and steady-state signals. <a href="https://wiki.analog.com/university/courses/electronics/electronics-lab-active-filter" target="_blank" rel="noreferrer">Active filtering lab</a></p>
    </Lab>
  )
}
