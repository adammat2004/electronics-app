import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import MeterBench from '../components/MeterBench'
import { Pick } from '../components/LessonKit'
import { projectById, projectProgress } from '../content/path'
import { BENCH, across, readMeter, type BenchState, type Fault } from '../sim/bench'
import { useProgress } from '../state/progress'

const ID = 'fault-finder'
type Diagnosis = '' | Fault | 'switch'
const FAULTS: Fault[] = ['none', 'joint', 'reversed', 'battery', 'resistor']
interface Settings extends BenchState {
  diagnosis: Record<number, Diagnosis>
  /** Different valid measurements taken in each step. */
  seen: Record<number, string[]>
}
const INITIAL: Settings = { ...BENCH, red: 'C', black: 'D', diagnosis: {}, seen: {} }

const WRONG: Record<Exclude<Diagnosis, ''>, string> = {
  none: '',
  joint: 'If the joint were open, B would read the full battery voltage and C would read almost nothing.',
  reversed: 'A backwards LED would block all the current, leaving the full battery voltage across it.',
  battery: 'A flat battery would sag. Compare A to E with the switch open and closed.',
  resistor: 'Check the resistor before you blame it. Disconnect the battery and measure from C to D.',
  switch: 'A bad switch would show voltage at A but none at B when it’s closed.',
}

export default function FaultFinder() {
  const [s, change, reset] = useExperiment(ID, INITIAL)
  const [p] = useProgress()
  const { step } = projectProgress(projectById(ID)!, p)
  const fault = FAULTS[step]
  const diagnosis = s.diagnosis[step] ?? ''
  const seen = s.seen[step] ?? []
  const set = (patch: Partial<BenchState>) => {
    const next = { ...s, ...patch }
    const reading = readMeter(fault, next)
    const key = [next.mode, ...[next.red, next.black].sort(), next.closed].join()
    const useful = next.red !== next.black && reading.value !== null && !seen.includes(key)
    change({ ...patch, ...(useful && { seen: { ...s.seen, [step]: [...seen, key] } }) })
  }
  const diagnose = (right: Fault, evidence: string) => seen.length < 2 ? 'Take at least two different measurements before you decide.'
    : !diagnosis ? 'Choose a diagnosis under the meter.' : diagnosis === right ? null : `${WRONG[diagnosis]} ${evidence}`

  const steps: Experiment[] = [
    {
      title: 'Learn what good looks like',
      body: 'This circuit works. Before you hunt for faults, record its normal readings. Black on E measures everything against the battery’s negative side.',
      task: 'Set the meter to volts and measure across the lit LED, from D to E.',
      hint: 'Put red on D and black on E. Expect about 2 V. Then try C to E and B to E, and remember what you see.',
      error: s.mode === 'volts' && across(s, 'D', 'E') && s.power && s.closed ? null : 'With the battery connected and the switch closed, put one probe on D and the other on E, in volts mode.',
      success: 'About 2 V across the LED and 9 V at A, B and C. The other 7 V is across the resistor. Any fault will change this pattern.',
    },
    {
      title: 'Lamp 1: completely dead',
      body: 'The LED is off. Walk the red probe along the circuit from the battery with black on E. Find the point where the voltage disappears.',
      task: 'Find the fault and choose your diagnosis.',
      hint: 'Compare B and C. They should be the same net.',
      error: diagnose('joint', 'Follow the 9 V from A to B to C.'),
      success: 'B has 9 V and C has nothing, so the joint between them is open. Reheat it with fresh solder. On a breadboard, the same reading means a wire in the wrong hole.',
    },
    {
      title: 'Lamp 2: dead, but powered',
      body: 'A new board, also dark. This time the voltage gets further along.',
      task: 'Find the fault and choose your diagnosis.',
      hint: 'Measure from D to E. A working LED reads about 2 V. What do you see here?',
      error: diagnose('reversed', 'Look closely at the voltage across the LED.'),
      success: 'The full 9 V sits across the LED and none across the resistor, so no current flows. The LED is in backwards. Many LEDs are only rated for 5 V in reverse, so swap it for a new one.',
    },
    {
      title: 'Lamp 3: dim',
      body: 'This one glows weakly. The battery seemed fine when it was tested on its own, before it was fitted.',
      task: 'Find the fault and choose your diagnosis.',
      hint: 'Measure A to E with the switch open, then closed. A healthy battery hardly changes.',
      error: diagnose('battery', 'What happens to the battery when it has to work?'),
      success: 'It drops from 7.6 V to about 4 V under load. The battery is worn out and its internal resistance is high. Always test a battery while it’s working.',
    },
    {
      title: 'Lamp 4: almost off',
      body: 'The last board barely glows. The battery holds its voltage and the LED drops close to 2 V.',
      task: 'Find the fault and choose your diagnosis. You’ll need to switch off to prove it.',
      hint: 'Something is limiting the current too much. Disconnect the battery, choose ohms and measure from C to D.',
      error: diagnose('resistor', 'How much current is flowing, and what sets it?') ?? (seen.some(k => k.startsWith('ohms,C,D')) ? null : 'Good thinking. Now prove it: disconnect the battery and measure the resistor.'),
      success: '47 kΩ instead of 470 Ω. The colour bands are yellow, violet, orange instead of yellow, violet, brown. That’s an easy mistake, and a quick check with a meter catches it.',
    },
  ]
  return <Lab id={ID} steps={steps} reset={reset} hardware={<>
    <p>Build the circuit, then ask a friend to break it. You need a 9 V battery and clip, a switch, a 470 Ω resistor, a red LED, a breadboard and a multimeter.</p>
    <ol>
      <li>Wire + to the switch, then a jumper to the resistor, then the LED’s long leg. Its short leg goes to −.</li>
      <li>Write down the voltage at each point with black on −.</li>
      <li>Look away while a friend makes one change: pull out a wire, swap the resistor for a bigger one, or fit a tired battery. Leave out the backwards LED, because 9 V in reverse can damage it.</li>
      <li>Find the fault from your readings alone. Unplug the battery before every resistance check.</li>
    </ol>
  </>}>
    <MeterBench fault={fault} state={s} change={set} />
    {step > 0 && <div className="lab-controls">
      <Pick label="Your diagnosis" value={diagnosis} options={[['', 'Choose what’s wrong'], ['joint', 'Broken solder joint'], ['reversed', 'LED in backwards'], ['battery', 'Worn-out battery'], ['resistor', 'Wrong resistor value'], ['switch', 'Faulty switch']] as const} onChange={d => change({ diagnosis: { ...s.diagnosis, [step]: d } })} />
    </div>}
    <p className="lab-note">Each step has a different circuit on the bench. <a href="#/theory/multimeter">Review the multimeter lesson</a></p>
  </Lab>
}
