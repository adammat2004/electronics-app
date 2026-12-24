import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Metrics, Prose, Slide, TryIt } from '../components/LessonKit'
import Traces from '../components/Traces'
import { uartFrame, uartRead } from '../sim/embedded'
import type { Question } from '../components/Quiz'

const ID = 'uart'
const QUIZ: Question[] = [
  { text: 'How does the receiver know a byte is coming?', opts: ['The line drops from high to low', 'A clock wire ticks', 'It asks for one'], right: 0, why: 'The line rests high. The start bit is always low, so the drop marks the beginning.' },
  { text: 'Board A’s TX pin should connect to board B’s…', opts: ['TX', 'RX', '5V'], right: 1, why: 'One side talks where the other listens, so TX and RX cross over. The grounds must be joined too.' },
  { text: 'At 9,600 baud, about how many characters can you send in a second?', opts: ['9,600', '1,200', '960'], right: 2, why: 'Each character takes 10 bits: a start bit, 8 data bits and a stop bit.' },
]
const SECRET = 'H'.charCodeAt(0), SEND = 'U'.charCodeAt(0)
const show = (byte: number) => byte > 32 && byte < 127 ? `“${String.fromCharCode(byte)}”` : 'an unprintable character'
const TICKS = [[1, ''], ...Array.from({ length: 8 }, (_, i) => [i + 2, ''] as const), [10, '']] as const

export default function Uart() {
  const [bits, setBits] = useState<number[]>(Array(8).fill(0))
  const [drift, setDrift] = useState(0)
  const typed = bits.reduce((sum, b, i) => sum + (b << i), 0)
  const got = uartRead(SEND, 1 + drift / 100)
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="You’ve printed to the Serial Monitor since your first sensor. Now look at what’s really on the wire. Knowing that turns “it prints rubbish” into a two-minute fix.">
    <Prose>
      <h2>Ten bits for every letter</h2>
      <p>The hardware that does this is called a <strong>UART</strong>. There’s no clock wire. Both sides agree on a speed, the <strong>baud rate</strong>, and time each bit for themselves.</p>
      <ol>
        <li>At rest, the line stays high.</li>
        <li>It drops low for one bit. That’s the <strong>start bit</strong>.</li>
        <li>Eight data bits follow, with the smallest one first.</li>
        <li>It goes high for one <strong>stop bit</strong>, ready for the next byte.</li>
      </ol>
    </Prose>
    <TryIt lesson={ID} title="Read a letter off the wire" goals={[
      ['Copy the eight data bits from the trace, in the order they arrive. Which letter is it?', typed === SECRET],
    ]}>
      <Traces rows={[{ label: 'TX', steps: uartFrame(SECRET) }, { label: 'Part', blocks: [{ from: 1, to: 2, text: 'start', tone: 'dim' }, ...Array.from({ length: 8 }, (_, i) => ({ from: i + 2, to: i + 2.96, text: String(2 ** i) })), { from: 10, to: 11, text: 'stop', tone: 'dim' }] }]}
        end={11.4} ticks={TICKS} label={`One serial frame. The data bits, first to last, are ${Array.from({ length: 8 }, (_, i) => SECRET >> i & 1).join(', ')}.`} />
      <div className="switch-row" role="group" aria-label="Data bits, first to last">{bits.map((b, i) => <button key={i} type="button" aria-pressed={!!b} aria-label={`Bit worth ${2 ** i}`} onClick={() => setBits(bits.map((v, k) => k === i ? 1 - v : v))}><b>{b}</b>{2 ** i}</button>)}</div>
      <Metrics items={[['Your byte', String(typed)], ['As a character', show(typed), typed === SECRET ? 'good' : undefined]]} />
      <p className="lab-note">Each number under the trace is what that bit is worth. Add up the ones that are high.</p>
    </TryIt>
    <TryIt lesson={ID} first={1} title="When the clocks disagree" goals={[
      ['Make the receiver’s clock 2 to 3% fast or slow. The letter still gets through.', Math.abs(drift) >= 2 && Math.abs(drift) <= 3 && got.byte === SEND && got.framed],
      ['Find an error big enough to spoil the letter.', got.byte !== SEND],
      ['Now find one where the stop bit is wrong too.', got.byte !== SEND && !got.framed],
    ]}>
      <Traces rows={[{ label: 'TX', steps: uartFrame(SEND) }]} marks={got.at} end={11.4} ticks={TICKS} label={`The sender’s frame, with nine dashed lines where the receiver looks. It reads ${show(got.byte)}.`} />
      <div className="lab-controls"><Slide label="Receiver’s clock" value={drift} min={-15} max={15} text={drift ? `${Math.abs(drift)}% ${drift > 0 ? 'fast' : 'slow'}` : 'exact'} onChange={setDrift} /></div>
      <Metrics items={[['Sent', show(SEND)], ['Received', show(got.byte), got.byte === SEND ? 'good' : 'bad'], ['Stop bit', got.framed ? 'high, as expected' : 'low: framing error', got.framed ? 'good' : 'bad']]} />
      <p className="lab-note">The dashed lines are the moments the receiver looks. It starts from the drop, so any error grows with each bit.</p>
    </TryIt>
    <Prose>
      <h2>When it prints rubbish</h2>
      <ul>
        <li><strong>Strange symbols:</strong> the two baud rates differ. Set both to the same number.</li>
        <li><strong>Nothing at all:</strong> TX and RX aren’t crossed over, or the grounds aren’t joined.</li>
        <li><strong>Odd symbols now and then:</strong> long wires or a fast rate. Try 9,600.</li>
      </ul>
      <p className="tip">A 5 V Arduino’s TX pin can damage the 3.3 V RX pin of a Pi or an ESP32. Put a voltage divider in between.</p>
      <p>GPS receivers, Bluetooth modules and many sensors talk this way. A <strong>logic analyser</strong> costs a few euro and draws the same traces as these from real wires.</p>
    </Prose>
  </Lesson>
}
