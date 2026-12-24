import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Choice, Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import Plot from '../components/Plot'
import { quantise, weights } from '../sim/ml'
import type { Question } from '../components/Quiz'

const ID = 'tiny-models'
const QUIZ: Question[] = [
  { text: 'Storing weights as 8-bit whole numbers instead of 32-bit floats makes a model…', opts: ['4 times smaller', '8 times smaller', '24 times smaller'], right: 0, why: '32 bits is 4 bytes and 8 bits is 1 byte.' },
  { text: 'Where does the training happen for a microcontroller model?', opts: ['On the microcontroller', 'On a computer, before the weights are copied over'], right: 1, why: 'Training needs far more memory and time than running the finished model.' },
  { text: 'Your model needs 400 kB and the chip has 320 kB of RAM. What’s the first thing to try?', opts: ['Quantise it', 'Buy more RAM', 'Lower the battery voltage'], right: 0, why: 'It often costs less than 1% accuracy, and most chips run whole numbers faster too.' },
]
const BOARDS = [['uno', 'Arduino Uno', 2], ['esp32', 'ESP32', 320], ['pi', 'Raspberry Pi 4', 4e6]] as const

export default function TinyModels() {
  const [bits, setBits] = useState(3)
  const [hidden, setHidden] = useState(64)
  const [type, setType] = useState<32 | 8>(32)
  const [board, setBoard] = useState<string>('esp32')
  const wave: [number, number][] = Array.from({ length: 121 }, (_, i) => [i / 20, .9 * Math.sin(i / 20 * 1.05)])
  const error = Math.max(...wave.map(([, y]) => Math.abs(y - quantise(y, bits)))) * 100
  const count = weights(400, hidden, 4), kB = count * type / 8 / 1024
  const room = BOARDS.find(b => b[0] === board)![2]
  // A microcontroller also needs working memory for its own program.
  const fits = kB < room * .5
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="An ESP32 has about 320 kilobytes of working memory. A photo from your phone is ten times that. To run a neural network there, you have to count every byte.">
    <Prose>
      <h2>Do you need all those decimals?</h2>
      <p>A trained weight looks like 0.4273916. Computers normally store it as a 32-bit <strong>float</strong>, which takes 4 bytes. But a network adds up thousands of them, so a tiny error in each hardly matters.</p>
      <p><strong>Quantising</strong> rounds every weight to one of 256 evenly spaced steps, so it fits in a single byte. Fewer bits mean bigger steps.</p>
    </Prose>
    <TryIt lesson={ID} title="Round it off" goals={[
      ['Use 2 bits and see what’s left of the shape.', bits === 2],
      ['Find the fewest bits that keep the worst error under 1%.', bits === 7],
    ]}>
      <Plot x={[0, 6]} y={[-1, 1]} xTicks={[[0, ''], [3, ''], [6, '']]} yTicks={[[-1, '−1'], [0, '0'], [1, '1']]} label={`Original values and the same values stored in ${bits} bits. The worst error is ${error.toFixed(1)} percent.`}
        lines={[{ label: 'Original', color: '#7fa0ff', points: wave }, { label: `Stored in ${bits} bits`, color: '#fbbe68', points: wave.flatMap(([x, y], i): [number, number][] => { const q = quantise(y, bits); const before = i ? quantise(wave[i - 1][1], bits) : q; return before === q ? [[x, q]] : [[x, before], [x, q]] }) }]} />
      <div className="lab-controls"><Slide label="Bits per number" value={bits} min={2} max={8} onChange={setBits} /></div>
      <Metrics items={[['Steps available', `${2 ** bits}`], ['Worst error', `${error.toFixed(1)}%`, error < 1 ? 'good' : 'bad']]} />
    </TryIt>
    <Prose>
      <h2>Count the bytes</h2>
      <p>Every neuron has one weight for each input, plus a bias. So the first layer usually takes nearly all the space:</p>
      <div className="formula">weights ≈ inputs × hidden neurons</div>
      <p>Leave at least half the memory free. The chip also needs room for the input, the sums in progress and the rest of your program.</p>
    </Prose>
    <TryIt lesson={ID} first={2} title="Squeeze a sound model onto a chip" goals={[
      ['The model has 400 inputs. Give it 256 hidden neurons, and see that it doesn’t fit an ESP32.', board === 'esp32' && hidden === 256 && type === 32 && !fits],
      ['Make it fit without removing any neurons.', board === 'esp32' && hidden === 256 && fits],
      ['See whether an Arduino Uno can run even the smallest version.', board === 'uno' && hidden === 16 && type === 8],
    ]}>
      <div className="lab-controls">
        <Pick label="Board" value={board} options={BOARDS.map(b => [b[0], b[1]] as const)} onChange={setBoard} />
        <Pick label="Hidden neurons" value={hidden} options={[16, 64, 128, 256].map(v => [v, `${v}`] as const)} onChange={setHidden} />
      </div>
      <Choice label="Store each weight as" value={type} options={[[32, '32-bit float'], [8, '8-bit integer']] as const} onChange={setType} />
      <Metrics items={[['Weights', count.toLocaleString('en')], ['Size', `${kB.toFixed(0)} kB`, fits ? 'good' : 'bad'], ['Board’s RAM', room > 1e5 ? '4 GB' : `${room} kB`]]} />
      <p className={`verdict ${fits ? 'good' : 'bad'}`} role="status">{fits ? 'It fits, with room for the rest of the program.' : board === 'uno' ? 'Not a chance. An Uno has 2 kB for everything.' : 'Too big. It would use more than half of the memory.'}</p>
    </TryIt>
    <Prose>
      <h2>Tools that do it for you</h2>
      <ul>
        <li><strong>TensorFlow Lite for Microcontrollers</strong> (now called LiteRT) converts and quantises a model, then runs it from a C++ array in your sketch.</li>
        <li><strong>Edge Impulse</strong> does the whole job in a browser, from recording to a ready Arduino library.</li>
      </ul>
      <p>Test again after quantising. If accuracy falls by more than a point or two, train a slightly bigger model.</p>
    </Prose>
  </Lesson>
}
