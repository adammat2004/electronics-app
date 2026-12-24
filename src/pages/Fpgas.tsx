import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Metrics, Prose, Sort, TryIt } from '../components/LessonKit'
import Lut from '../components/Lut'
import { sorted, type SortCase } from '../content/sort'
import type { Question } from '../components/Quiz'

const ID = 'fpgas'
const QUIZ: Question[] = [
  { text: 'What does Verilog code describe?', opts: ['A list of steps', 'A circuit', 'A web page'], right: 1, why: 'It looks like a program, but the tools turn it into gates and flip-flops that all work at once.' },
  { text: 'A lookup table has 4 inputs. How many bits does it store?', opts: ['4', '8', '16'], right: 2, why: 'One for each combination of the inputs, and 4 inputs have 2⁴ = 16.' },
  { text: 'You need to read a sensor each minute and send it over Wi-Fi. What suits best?', opts: ['A microcontroller', 'An FPGA', 'A chip of your own'], right: 0, why: 'It’s slow, step-by-step work. A microcontroller is cheaper and far easier.' },
]
const JOBS: SortCase[] = [
  ['Read a thermometer and show it on a screen', 'Microcontroller', 'Seconds between readings leave plenty of time to do one thing after another.'],
  ['Time 40 signals at once, to the nearest 10 ns', 'FPGA', 'Give every signal its own counter, all running together.'],
  ['Rebuild a 1980s games console, chip for chip', 'FPGA', 'It can become the original chips, with the original timing.'],
  ['A remote control for a lamp', 'Microcontroller', 'It costs under a euro and sleeps for years on a coin cell.'],
]
const same = (a: number[], b: number[]) => a.every((v, i) => v === b[i])

export default function Fpgas() {
  const [table, setTable] = useState<number[]>(Array(8).fill(0))
  const [jobs, setJobs] = useState<Record<number, string>>({})
  const ones = (i: number) => [i >> 2 & 1, i >> 1 & 1, i & 1].filter(Boolean).length
  const made = (f: (n: number) => boolean) => same(table, table.map((_, i) => +f(ones(i))))
  const all = made(n => n === 3), most = made(n => n >= 2), odd = made(n => n % 2 === 1)
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="You’ve wired gates together one chip at a time. An FPGA holds thousands of them, and you decide how they’re connected by loading a file. It isn’t running a program. It becomes your circuit.">
    <Prose>
      <h2>One block that can be any gate</h2>
      <p><strong>FPGA</strong> stands for field-programmable gate array. Its main building block isn’t an AND or an OR. It’s a <strong>lookup table</strong> (LUT): a tiny memory that stores the answer for every combination of its inputs.</p>
      <p>Fill in the answers one way and it’s an AND gate. Fill them in another way and it’s something no shop sells.</p>
    </Prose>
    <TryIt lesson={ID} title="Program a lookup table" goals={[
      ['Make a 3-input AND: 1 only when all three inputs are 1.', all],
      ['Make a vote: 1 when at least two inputs are 1.', most],
      ['Make a parity check: 1 when an odd number of inputs are 1.', odd],
    ]}>
      <Lut name="Output" inputs={['A', 'B', 'C']} table={table} onChange={setTable} />
      <Metrics items={[['Bits stored', table.join('')], ['It’s now', all ? 'an AND gate' : most ? 'a majority vote' : odd ? 'a parity check' : table.every(v => !v) ? 'always 0' : 'something of your own', all || most || odd ? 'good' : undefined]]} />
      <p className="lab-note">With separate gates the vote takes three ANDs and two ORs. Here it’s the same single block as before with different numbers in it.</p>
    </TryIt>
    <Prose>
      <h2>A circuit written as text</h2>
      <p>Beside each lookup table sits a flip-flop, so the chip can remember. Wires between the blocks can be switched to join any of them. You describe what you want in a <strong>hardware description language</strong> such as Verilog, and a tool works out the tables and the wiring.</p>
      <pre className="http">{`module vote(input a, b, c, output y);\n  assign y = (a & b) | (b & c) | (a & c);\nendmodule\n\n// A counter: on every clock tick, add one\nalways @(posedge clk) count <= count + 1;`}</pre>
      <p>Write ten counters and you get ten counters, side by side, all ticking at the same moment. A processor would have to visit them one by one.</p>
    </Prose>
    <TryIt lesson={ID} first={3} title="Which chip for the job?" goals={[['Choose for all four.', sorted(JOBS, jobs)]]}>
      <Sort cases={JOBS} options={['Microcontroller', 'FPGA']} answers={jobs} onAnswer={setJobs} />
    </TryIt>
    <Prose>
      <h2>Where to start for real</h2>
      <p>Small boards with an iCE40 or a Gowin chip cost €20 to €40 and work with free, open tools. Start in a simulator, because it shows every signal at once.</p>
      <p>When a design is needed in millions, a company can have the same Verilog made into a chip of its own, called an <strong>ASIC</strong>. That’s cheap per chip and very expensive to begin, so it’s tried out on FPGAs first.</p>
    </Prose>
  </Lesson>
}
