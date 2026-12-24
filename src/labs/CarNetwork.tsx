import { useEffect, useState } from 'react'
import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import { Metrics, Pick, Slide, Tick } from '../components/LessonKit'
import { canBits, carMessages, CAR_IDS, hex } from '../sim/embedded'

const INITIAL = { speed: 0, revs: 800, brake: false, door: false, lights: false, ends: 1, speedId: 0, byte: 0, scale: 1, brakeId: 0, mask: 0, myId: 0, myBytes: 8, myRate: 1 }
const BUS = 500000, FUTURE = 150000
const IDS = Object.values(CAR_IDS)

export default function CarNetwork() {
  const [s, change, reset] = useExperiment('car-network', INITIAL)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 700)
    return () => clearInterval(timer)
  }, [])
  const works = s.ends === 2, messages = carMessages(s, tick)
  const speedBytes = messages.find(m => m.id === CAR_IDS.speed)!.bytes
  const raw = speedBytes[s.byte] * 256 + (speedBytes[s.byte + 1] ?? 0), decoded = Math.round(raw * s.scale * 10) / 10
  const mine = s.myRate * canBits(s.myBytes)
  const load = (messages.reduce((sum, m) => sum + 1000 / m.every * canBits(m.bytes.length), 0) + FUTURE + mine) / BUS
  const list = [[0, 'Choose…'], ...IDS.map(id => [id, `0x${hex(id, 3)}`])] as [number, string][]
  const link = !works ? `With ${s.ends === 1 ? 'one resistor' : 'three resistors'} the pair measures ${s.ends === 1 ? '120' : '40'} Ω. It should be 60.` : null
  const gauge = link ?? (s.speedId !== CAR_IDS.speed ? 'Find the speed message first.' : s.byte !== 2 ? 'Those aren’t the two bytes that follow the speed.' : s.scale !== .01 ? `At ${s.speed} km/h your gauge says ${decoded.toFixed(0)}.` : null)
  const lamp = gauge ?? (s.brakeId !== CAR_IDS.brake ? 'Press the brake and see which message reacts.' : s.mask !== 1 ? 'Compare the byte with the brake on and off. Which single bit changes?' : null)
  const steps: Experiment[] = [
    {
      title: 'Get on the bus',
      body: 'This is a practice bus from a scrapped car, on a workbench, connected to the simulated car’s controls. Your reader sees only errors. With the power off, a multimeter across the two wires reads 120 Ω.',
      task: 'Fit the right number of 120 Ω resistors so that messages come through.',
      hint: 'One at each end. Two 120 Ω resistors side by side measure 60 Ω.',
      error: link,
      success: 'The table fills up. Each row is one message ID, with its latest bytes in hexadecimal.',
    },
    {
      title: 'Which one is the speed?',
      body: 'Nobody gives you a list of messages. You work it out by changing one thing at a time and watching. Careful: some bytes count up all the time by themselves, so that receivers notice when a message is missing.',
      task: 'Move the speed slider and find the message that follows it.',
      hint: 'Leave everything else alone. Bytes 2 and 3 of one message change only when the speed does.',
      error: link ?? (s.speedId !== CAR_IDS.speed ? s.speedId === CAR_IDS.brake || s.speedId === CAR_IDS.revs ? 'That one has a counter in it. It changes even when the car stands still.' : 'Move the slider and look again.' : null),
      success: 'Changing one thing and watching for the difference is how most car hobbyists start.',
    },
    {
      title: 'Turn bytes into km/h',
      body: 'One byte only reaches 255, so the speed uses two: the first is worth 256 times as much as the second. The result isn’t in km/h yet. It’s been multiplied up so that it can carry decimals.',
      task: 'Choose the bytes and the scale that make your gauge match the slider. Test it above 30 km/h.',
      hint: 'Use bytes 2 and 3. At 50 km/h they make 5,000, so multiply by 0.01.',
      error: gauge ?? (s.speed <= 30 ? 'Check it at more than 30 km/h.' : null),
      success: 'High byte × 256 + low byte, then × 0.01. A list of these recipes is called a DBC file, and carmakers keep theirs secret.',
    },
    {
      title: 'One bit for the brake',
      body: 'On/off things share a byte, with one bit each. The brake message always has another bit set, so you can’t just test whether the byte is zero.',
      task: 'Find the brake message and the bit that follows the pedal.',
      hint: '0x0A4 changes from 40 to 41. In binary only the last bit is different, so use mask 0x01.',
      error: lamp,
      success: 'byte & 0x01 keeps one bit and ignores the rest. Your brake lamp now follows the pedal.',
    },
    {
      title: 'Add a parking sensor',
      body: 'Now add a node of your own to the bench. It sends the distance behind the car, 0 to 500 cm. It mustn’t clash with another message, delay the brakes or fill the bus, which already carries plenty of traffic.',
      task: 'Choose a free ID that never beats the brakes or the engine, enough bytes for the distance, and at least 10 messages a second. Keep the bus under 50% busy.',
      hint: '0x4B0 is free and low priority. 500 doesn’t fit in one byte, so use two. Send 20 times a second.',
      error: lamp ?? (!s.myId ? 'Choose an ID.' : IDS.includes(s.myId) ? 'Another computer already sends that ID. They would clash.' : s.myId < CAR_IDS.speed ? 'That ID would win against the engine’s messages. Parking can wait.' : s.myBytes < 2 ? 'One byte stops at 255 cm.' : s.myRate < 10 ? 'A car moves half a metre in that time. Send more often.' : load >= .5 ? `The bus is ${(load * 100).toFixed(0)}% busy. Send less, or fewer bytes.` : null),
      success: 'It fits in without anyone noticing. Good network design is mostly about not getting in the way.',
    },
  ]
  return <Lab id="car-network" steps={steps} reset={reset} hardware={<>
    <p>Build a small network of your own. You need two ESP32 boards, two 3.3 V CAN transceivers (SN65HVD230) and two 120 Ω resistors. Many transceiver boards already have the resistor fitted.</p>
    <ol>
      <li>Connect each transceiver to 3.3 V, GND and two GPIO pins. Join CAN-H to CAN-H and CAN-L to CAN-L with a twisted pair, and join the grounds.</li>
      <li>Check with a multimeter, power off, that you read about 60 Ω between the two wires.</li>
      <li>Let one board play the car: read a potentiometer as the speed and a button as the brake, and send them as in this project.</li>
      <li>Let the other board listen, decode the bytes and show the speed on a display.</li>
    </ol>
    <p>Keep this on the bench. Sending messages in a real car can affect its brakes, steering and airbags.</p>
  </>}>
    <div className="lab-controls">
      <Pick label="120 Ω resistors on the bus" value={s.ends} options={[[1, 'One'], [2, 'Two, one at each end'], [3, 'Three']]} onChange={v => change({ ends: v })} />
      <Slide label="Car speed" value={s.speed} min={0} max={130} step={5} unit="km/h" onChange={v => change({ speed: v })} />
      <Slide label="Engine speed" value={s.revs} min={800} max={6000} step={100} unit="rpm" onChange={v => change({ revs: v })} />
    </div>
    <div className="lab-controls">
      <Tick label="Brake pedal" checked={s.brake} onChange={v => change({ brake: v })} />
      <Tick label="Headlights" checked={s.lights} onChange={v => change({ lights: v })} />
      <Tick label="Door open" checked={s.door} onChange={v => change({ door: v })} />
    </div>
    {works ? <div className="table-scroll"><table className="truth-table can-table"><caption>Messages on the bus</caption>
      <thead><tr><th>ID</th>{Array.from({ length: 6 }, (_, i) => <th key={i}>Byte {i}</th>)}<th>Every</th></tr></thead>
      <tbody>{messages.map(m => <tr key={m.id}><td>0x{hex(m.id, 3)}</td>{Array.from({ length: 6 }, (_, i) => <td key={i}>{m.bytes[i] === undefined ? '' : hex(m.bytes[i])}</td>)}<td>{m.every} ms</td></tr>)}</tbody>
    </table></div> : <pre className="http">{'No valid messages.\nError: signal reflections on the bus'}</pre>}
    <div className="lab-controls">
      <Pick label="Speed message" value={s.speedId} options={list} onChange={v => change({ speedId: v })} />
      <Pick label="Speed is in bytes" value={s.byte} options={[[0, '0 and 1'], [1, '1 and 2'], [2, '2 and 3'], [3, '3 and 4']]} onChange={v => change({ byte: v })} />
      <Pick label="Multiply by" value={s.scale} options={[[1, '1'], [.1, '0.1'], [.01, '0.01'], [.25, '0.25']]} onChange={v => change({ scale: v })} />
      <Pick label="Brake message" value={s.brakeId} options={list} onChange={v => change({ brakeId: v })} />
      <Pick label="Brake bit" value={s.mask} options={[[0, 'Choose…'], [1, '0x01'], [2, '0x02'], [16, '0x10'], [64, '0x40']]} onChange={v => change({ mask: v })} />
    </div>
    <Metrics items={[['Your speed gauge', works && s.speedId === CAR_IDS.speed ? `${decoded} km/h` : 'no data', works && s.speedId === CAR_IDS.speed && decoded === s.speed && s.speed > 0 ? 'good' : undefined], ['Your brake lamp', works && s.brakeId === CAR_IDS.brake && s.mask ? (messages[0].bytes[0] & s.mask ? 'on' : 'off') : 'no data'], ['Bus busy', `${(load * 100).toFixed(0)}%`, load < .5 ? 'good' : 'bad']]} />
    <div className="lab-controls">
      <Pick label="Parking sensor ID" value={s.myId} options={[[0, 'Choose…'], [0x050, '0x050'], [0x1a0, '0x1A0'], [0x2f0, '0x2F0'], [0x4b0, '0x4B0']]} onChange={v => change({ myId: v })} />
      <Pick label="Bytes" value={s.myBytes} options={[[1, '1'], [2, '2'], [8, '8']]} onChange={v => change({ myBytes: v })} />
      <Pick label="Messages a second" value={s.myRate} options={[[1, '1'], [5, '5'], [20, '20'], [100, '100'], [1000, '1,000']]} onChange={v => change({ myRate: v })} />
    </div>
  </Lab>
}
