import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Activity, Choice, Metrics, Prose, TryIt } from '../components/LessonKit'
import type { Question } from '../components/Quiz'

const ID = 'i2c-spi'

const QUIZ: Question[] = [
  { text: 'How many signal wires does I2C use, however many devices are on it?', opts: ['Two: SDA and SCL', 'One per device', 'Four'], right: 0, why: 'Every I2C device shares the same SDA (data) and SCL (clock) wires, plus power and ground.' },
  { text: 'Two devices on one I2C bus both use address 0x76. What happens?', opts: ['They clash: both answer at once', 'The Arduino picks one at random', 'It works fine'], right: 0, why: 'Addresses must be unique on a bus. Many boards have a jumper or pin to pick a second address, like 0x77.' },
  { text: 'On an Arduino Uno, which pins are SDA and SCL?', opts: ['A4 and A5', 'D0 and D1', 'D11 and D13'], right: 0, why: 'A4 is SDA and A5 is SCL. The two pins above AREF are the same connections.' },
  { text: 'The scanner finds nothing at 0x27. What should you check first?', opts: ['Power, GND, and that SDA and SCL aren’t swapped', 'The delay() values', 'The serial baud rate'], right: 0, why: 'Most I2C faults are wiring: a missing ground, no power, or SDA and SCL swapped.' },
  { text: 'Why does SPI need a CS (chip select) wire for each device?', opts: ['SPI has no addresses: CS picks who’s listening', 'To carry power', 'To make it slower'], right: 0, why: 'SPI devices share clock and data wires, and the one whose CS is pulled LOW is the one listening.' },
]

interface Device { addr: number; name: string; color: string }
const DEVICES: Device[] = [
  { addr: 0x27, name: 'LCD screen', color: '#1F7A4A' },
  { addr: 0x3c, name: 'OLED display', color: '#2B2D31' },
  { addr: 0x76, name: 'BME280 sensor', color: '#6E3FA8' },
]
const hex = (n: number) => `0x${n.toString(16).toUpperCase().padStart(2, '0')}`

/** I2C scanner: the classic sketch that pings every address and reports who answers. */
function BusExplorer({ plugged, setPlugged }: { plugged: Record<number, boolean>; setPlugged: (v: Record<number, boolean>) => void }) {
  const [addr, setAddr] = useState<number | null>(null)
  const [log, setLog] = useState('')
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current)
  }, [])

  const scan = () => {
    if (timer.current) clearInterval(timer.current)
    let a = 0x08
    let found = 0
    setLog('Scanning...\n')
    timer.current = setInterval(() => {
      const cur = a
      setAddr(cur)
      if (plugged[cur]) {
        found++
        const name = DEVICES.find((d) => d.addr === cur)!.name
        setLog((l) => `${l}I2C device found at address ${hex(cur)}  (${name})\n`)
      }
      a++
      if (a > 0x77) {
        clearInterval(timer.current!)
        timer.current = null
        setAddr(null)
        setLog((l) => `${l}Done. ${found === 0 ? 'No I2C devices found.' : `${found} device${found === 1 ? '' : 's'} found.`}\n`)
      }
    }, 22)
  }

  const W = 640
  const busY = { sda: 70, scl: 96 }
  const devX = (i: number) => 250 + i * 140
  return (
    <TryIt lesson={ID} title="Scan the bus" goals={[
      ['Get the scanner to find the OLED display.', log.includes('0x3C')],
      ['Make a scan come back empty, as it would with a loose SDA wire.', log.includes('No I2C')],
    ]}>
      <p>The scanner knocks on every address from 0x08 to 0x77 and lists who answers.</p>
      <svg viewBox={`0 0 ${W} 230`} role="img" aria-label={`An Arduino with SDA and SCL wires running to ${DEVICES.filter((d) => plugged[d.addr]).map((d) => `${d.name} at ${hex(d.addr)}`).join(', ') || 'no devices'}.${addr !== null ? ` Now asking address ${hex(addr)}.` : ''}`} style={{ width: '100%', height: 'auto', background: 'var(--bg)', borderRadius: 5 }}>
        <rect x="20" y="40" width="130" height="90" rx="8" fill="#0F7C8A" />
        <text x="85" y="78" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff">Arduino</text>
        <text x="85" y="98" textAnchor="middle" fontSize="11" fill="#D5EFF2">A4 = SDA · A5 = SCL</text>
        {/* pull-up resistors */}
        {[0, 1].map((i) => (
          <g key={i}>
            <line x1={180 + i * 22} y1="16" x2={180 + i * 22} y2={i === 0 ? busY.sda : busY.scl} stroke="#7A8592" strokeWidth="1.5" />
            <rect x={176 + i * 22} y="26" width="8" height="22" rx="2" fill="#D9BB8C" stroke="#9C8460" />
          </g>
        ))}
        <line x1="170" y1="16" x2="212" y2="16" stroke="#E5484D" strokeWidth="2" />
        <text x="216" y="20" fontSize="10" fill="#7A8592">pull-ups to +V</text>
        <line x1="150" y1={busY.sda} x2={W - 20} y2={busY.sda} stroke="#2F6FD0" strokeWidth="4" strokeLinecap="round" />
        <line x1="150" y1={busY.scl} x2={W - 20} y2={busY.scl} stroke="#F0B90B" strokeWidth="4" strokeLinecap="round" />
        <text x={W - 24} y={busY.sda - 8} textAnchor="end" fontSize="12" fontWeight="700" fill="#2F6FD0">SDA (data)</text>
        <text x={W - 24} y={busY.scl + 18} textAnchor="end" fontSize="12" fontWeight="700" fill="#B8860B">SCL (clock)</text>
        {DEVICES.map((d, i) => {
          const on = plugged[d.addr]
          const asked = addr === d.addr
          const x = devX(i)
          return (
            <g key={d.addr} opacity={on ? 1 : 0.35}>
              {on && <line x1={x - 8} y1={busY.sda} x2={x - 8} y2="150" stroke="#2F6FD0" strokeWidth="3" />}
              {on && <line x1={x + 8} y1={busY.scl} x2={x + 8} y2="150" stroke="#F0B90B" strokeWidth="3" />}
              <rect x={x - 55} y="150" width="110" height="56" rx="8" fill={d.color} stroke={asked && on ? '#F5A524' : 'none'} strokeWidth="4" strokeDasharray={on ? undefined : '5 4'} />
              <text x={x} y="174" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#fff">{d.name}</text>
              <text x={x} y="194" textAnchor="middle" fontSize="13" fontFamily="var(--mono)" fill="#e3eafb">{hex(d.addr)}</text>
            </g>
          )
        })}
        {addr !== null && (
          <text x="20" y="160" fontSize="13" fontFamily="var(--mono)" fill="var(--ink)">
            asking {hex(addr)}…
          </text>
        )}
      </svg>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        {DEVICES.map((d) => (
          <label key={d.addr} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 15, minHeight: 36, padding: '0 10px', background: 'var(--soft)', borderRadius: 8 }}>
            <input type="checkbox" checked={!!plugged[d.addr]} onChange={(e) => setPlugged({ ...plugged, [d.addr]: e.target.checked })} />
            {d.name} plugged in
          </label>
        ))}
        <button type="button" className="btn btn-primary" onClick={scan}>Run I2C scanner</button>
      </div>
      <div className="serial">
        <div className="serial-head"><span>Serial monitor</span></div>
        <pre aria-live="polite" tabIndex={0}>{log || 'Press "Run I2C scanner".'}</pre>
      </div>
    </TryIt>
  )
}

type Slot = { label: string; bit: 0 | 1; who: 'arduino' | 'device' | 'nobody'; what: string }

/** The bits of one I2C write: start, address, write bit, ACK, data, ACK, stop. */
function slotsFor(addr: number, data: number, answers: boolean): Slot[] {
  const out: Slot[] = []
  for (let i = 6; i >= 0; i--) out.push({ label: `A${i}`, bit: ((addr >> i) & 1) as 0 | 1, who: 'arduino', what: `Address bit ${i}. ${hex(addr)} is ${addr.toString(2).padStart(7, '0')} in binary, sent most significant bit first.` })
  out.push({ label: 'W', bit: 0, who: 'arduino', what: 'Read/write bit: 0 means “I’m going to write to you”. A 1 would mean “send me data”.' })
  out.push(answers
    ? { label: 'ACK', bit: 0, who: 'device', what: 'Acknowledge: the device with that address pulls SDA LOW to say “I’m here”. Nobody else answers.' }
    : { label: 'NACK', bit: 1, who: 'nobody', what: 'No acknowledge: nobody pulled SDA LOW, so the pull-up keeps it HIGH. The Arduino knows no device has this address. This is exactly what the scanner looks for.' })
  if (!answers) return out
  for (let i = 7; i >= 0; i--) out.push({ label: `D${i}`, bit: ((data >> i) & 1) as 0 | 1, who: 'arduino', what: `Data bit ${i}. ${data} is ${data.toString(2).padStart(8, '0')} in binary.` })
  out.push({ label: 'ACK', bit: 0, who: 'device', what: 'The device acknowledges the data byte. The Arduino could send more bytes now, each followed by an ACK.' })
  return out
}

function Waveform() {
  const [addr, setAddr] = useState(0x27)
  const [data, setData] = useState(72)
  const [step, setStep] = useState(-1)
  const answers = DEVICES.some(d => d.addr === addr)
  const slots = slotsFor(addr, data, answers)
  const last = slots.length // stop condition
  const S = 30
  const x0 = 60
  const startX = x0
  const slotX = (i: number) => x0 + 24 + i * S
  const endX = slotX(slots.length)
  const W = endX + 70
  const hi = { scl: 40, sda: 110 }
  const lo = { scl: 70, sda: 140 }

  let scl = `M10 ${hi.scl} H${slotX(0)}`
  slots.forEach((_, i) => {
    scl += ` V${lo.scl} H${slotX(i) + S / 2} V${hi.scl} H${slotX(i + 1)}`
  })
  scl += ` V${lo.scl} H${endX + S / 2} V${hi.scl} H${W - 10}`

  const lvl = (b: 0 | 1) => (b ? hi.sda : lo.sda)
  let sda = `M10 ${hi.sda} H${startX} V${lo.sda}`
  let cur: 0 | 1 = 0
  slots.forEach((s, i) => {
    sda += ` H${slotX(i) + 3}`
    if (s.bit !== cur) sda += ` V${lvl(s.bit)}`
    cur = s.bit
  })
  sda += ` H${endX + 3} V${lo.sda} H${endX + S / 2 + 8} V${hi.sda} H${W - 10}`

  const explain =
    step === -1
      ? 'Start condition: SDA falls while SCL is still HIGH. Every device on the bus wakes up and listens.'
      : step === last
        ? 'Stop condition: SDA rises while SCL is HIGH. The bus is free again.'
        : `${slots[step].label} (${slots[step].bit ? 'HIGH' : 'LOW'}, ${slots[step].who === 'nobody' ? 'nobody answered' : `sent by the ${slots[step].who === 'arduino' ? 'Arduino' : 'device'}`}): ${slots[step].what}`
  const hx = step === -1 ? startX - 12 : step === last ? endX + 2 : slotX(step)
  const hw = step === -1 || step === last ? S : S

  return (
    <TryIt lesson={ID} first={2} title="What travels down the wires" goals={[
      ['Step through a message until a device acknowledges its address.', slots[step]?.label === 'ACK'],
      ['Send to an address nobody has, and step to the bit that says so.', slots[step]?.label === 'NACK'],
    ]}>
      <p>One I2C write, bit by bit. SCL ticks; SDA changes while SCL is LOW and is read when SCL goes HIGH.</p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div role="group" aria-label="Address" className="segmented small">
          {[0x27, 0x76, 0x50].map((a) => (
            <button key={a} type="button" aria-pressed={addr === a} onClick={() => { setAddr(a); setStep(-1) }}>{hex(a)}{a === 0x50 ? ' (nobody)' : ''}</button>
          ))}
        </div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 15 }}>
          Data byte
          <input type="number" min={0} max={255} value={data} onChange={(e) => setData(Math.max(0, Math.min(255, Math.trunc(Number(e.target.value) || 0))))} style={{ width: 72, font: 'inherit', padding: '6px 8px', borderRadius: 8, border: '1px solid var(--line-strong)' }} />
        </label>
      </div>
      <div style={{ overflowX: 'auto' }} tabIndex={0} role="region" aria-label="Timing diagram">
        <svg viewBox={`0 0 ${W} 190`} role="img" aria-label={`I2C timing diagram for address ${hex(addr)}${answers ? ` and data ${data}` : ', with no answer'}.`} style={{ width: Math.max(640, W), maxWidth: 'none', height: 'auto', display: 'block' }}>
          <rect x={hx} y="18" width={hw} height="150" rx="4" fill="#FFE8B8" />
          {slots.map((s, i) => (
            <g key={i}>
              <rect x={slotX(i)} y="150" width={S - 2} height="20" rx="3" fill={s.who === 'nobody' ? '#FCE3E2' : s.who === 'device' ? '#DFF3E6' : '#EEF1F4'} />
              <text x={slotX(i) + S / 2 - 1} y="164" textAnchor="middle" fontSize="10" fontWeight="600" fill="#3B4450">{s.label}</text>
              <text x={slotX(i) + S / 2} y="96" textAnchor="middle" fontSize="11" fontFamily="var(--mono)" fill="#7A8592">{s.bit}</text>
            </g>
          ))}
          <text x={startX - 2} y="164" textAnchor="middle" fontSize="10" fontWeight="600" fill="#3B4450">S</text>
          <text x={endX + S / 2 + 6} y="164" textAnchor="middle" fontSize="10" fontWeight="600" fill="#3B4450">P</text>
          <text x="10" y={hi.scl - 8} fontSize="11" fontWeight="700" fill="#B8860B">SCL</text>
          <text x="10" y={hi.sda - 8} fontSize="11" fontWeight="700" fill="#2F6FD0">SDA</text>
          <path d={scl} fill="none" stroke="#E0A800" strokeWidth="2.5" strokeLinejoin="round" />
          <path d={sda} fill="none" stroke="#2F6FD0" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      </div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-ghost" onClick={() => setStep(Math.max(-1, step - 1))} disabled={step === -1}>Back</button>
        <button type="button" className="btn btn-primary" onClick={() => setStep(step >= last ? -1 : step + 1)}>{step >= last ? 'Start again' : 'Next bit'}</button>
        <span className="muted" style={{ fontSize: 14 }}>Green: the device pulled SDA LOW. Red: nobody did.</span>
      </div>
      <p className="verdict" aria-live="polite">{explain}</p>
    </TryIt>
  )
}

/** Two SPI devices sharing three wires, picked with their own CS lines. */
function ChipSelect() {
  const [sd, setSd] = useState(true)
  const [tft, setTft] = useState(true)
  const who = !sd && !tft ? 'Both' : !sd ? 'SD card' : !tft ? 'Screen' : 'Nobody'
  const levels = [[true, 'HIGH'], [false, 'LOW']] as const
  return <TryIt lesson={ID} first={4} title="Pick a device on SPI" goals={[
    ['Talk to the SD card only.', who === 'SD card'],
    ['Cause a clash, with two devices answering at once.', who === 'Both'],
  ]}>
    <div className="lab-controls">
      <Choice label="CS for the SD card (pin 10)" value={sd} options={levels} onChange={setSd} />
      <Choice label="CS for the colour screen (pin 9)" value={tft} options={levels} onChange={setTft} />
    </div>
    <Metrics items={[['Listening', who, who === 'Both' ? 'bad' : who === 'Nobody' ? undefined : 'good'], ['SCK, MOSI, MISO', 'Shared'], ['Addresses used', 'None']]} />
    <p className={`verdict ${who === 'Both' ? 'bad' : ''}`} role="status">{who === 'Both' ? 'Both devices take in the data, and if both reply they fight over MISO. Set one CS HIGH before pulling the other LOW.'
      : who === 'Nobody' ? 'Both CS lines are HIGH, so every device ignores the clock and data.' : `Only the ${who === 'Screen' ? 'screen' : who} has its CS LOW, so only it is listening.`}</p>
  </TryIt>
}

export default function I2cSpi() {
  const [plugged, setPlugged] = useState<Record<number, boolean>>({ 0x27: true, 0x3c: false, 0x76: true })
  return <Lesson id={ID} goals={6} quiz={QUIZ} lead="Screens, sensors and memory chips don’t want one pin each. They talk over a shared bus instead: a few wires that carry numbers, one bit at a time.">
    <Prose>
      <h2>Two wires, many parts</h2>
      <p>So far, every part has had its own pin: an LED on pin 13, a sensor on A0. That runs out fast. A screen with 32 characters would need dozens of pins. Instead, smart parts have a tiny chip of their own and receive <strong>messages</strong>.</p>
      <p><strong>I2C</strong> (say “eye-squared-see”) uses just two wires for everything: <strong>SDA</strong> carries the data and <strong>SCL</strong> is a clock that says when each bit is ready. Every device has an <strong>address</strong>, a number like 0x27, and only answers messages sent to it. You can hang dozens of devices on the same two wires.</p>
      <p>The <strong>0x</strong> means the number is written in hexadecimal (base 16). 0x27 is 39 and 0x76 is 118. Datasheets and libraries almost always write addresses this way.</p>
    </Prose>
    <Activity title="Scan the bus" goals={2}><BusExplorer plugged={plugged} setPlugged={setPlugged} /></Activity>
    <Prose>
      <h2>Why the pull-up resistors?</h2>
      <p>I2C devices never drive a wire HIGH. They can only pull it LOW, or let go. The pull-up resistors (usually 4.7 kΩ or 10 kΩ, often already on the breakout boards) bring the wire back HIGH when everyone lets go. That’s what makes sharing safe: two devices can never fight, one pushing HIGH while another pulls LOW.</p>
    </Prose>
    <Activity title="What travels down the wires" first={2} goals={2}><Waveform /></Activity>
    <Prose>
      <h2>SPI: faster, with more wires</h2>
      <p><strong>SPI</strong> is the other common bus. It uses a clock (<strong>SCK</strong>), a wire from the Arduino to the device (<strong>MOSI</strong>, sometimes called COPI or SDI), a wire back (<strong>MISO</strong>, CIPO or SDO), and a <strong>chip select</strong> (CS) wire for each device. There are no addresses: the device whose CS is pulled LOW is the one listening.</p>
      <p>SPI is many times faster than I2C, which is why SD cards and colour displays use it. On an Uno it lives on pins 13 (SCK), 12 (MISO) and 11 (MOSI), and you pick any free pin for each CS.</p>
    </Prose>
    <Activity title="Pick a device on SPI" first={4} goals={2}><ChipSelect /></Activity>
    <Prose>
      <h2>Serial, I2C or SPI?</h2>
      <p>You usually don’t choose: the part you buy decides. This is how the three compare.</p>
    </Prose>
    <div className="card" style={{ padding: 0, overflowX: 'auto' }} tabIndex={0} role="region" aria-label="Serial, I2C and SPI compared">
      <table className="compare">
        <thead>
          <tr><td></td><th scope="col">Serial (UART)</th><th scope="col">I2C</th><th scope="col">SPI</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">Signal wires</th><td>2 (TX, RX)</td><td>2 (SDA, SCL)</td><td>3 + one CS per device</td></tr>
          <tr><th scope="row">Devices</th><td>Two, one at each end</td><td>Many, picked by address</td><td>Many, picked by CS</td></tr>
          <tr><th scope="row">Typical speed</th><td>9,600–115,200 bits/s</td><td>100,000–400,000 bits/s</td><td>Millions of bits/s</td></tr>
          <tr><th scope="row">You’ll meet it in</th><td>The serial monitor, GPS modules, Pi ↔ Arduino</td><td>LCD backpacks, OLEDs, BME280, clocks</td><td>SD cards, colour TFT screens, radios</td></tr>
        </tbody>
      </table>
    </div>
    <Prose>
      <h2>Gotchas</h2>
      <ul>
        <li><strong>Unknown address?</strong> Upload an I2C scanner sketch (in the Arduino IDE: File › Examples › Wire). It prints every address that answers.</li>
        <li><strong>Same address twice?</strong> Two identical sensors clash. Many boards have a pad or pin to switch address (the BME280 can be 0x76 or 0x77).</li>
        <li><strong>3.3 V parts:</strong> many sensors run on 3.3 V. Breakout boards usually include a regulator and level shifting, so check the board, not just the chip.</li>
        <li><strong>Long wires:</strong> I2C was made for short hops on one circuit board. Past about a metre it gets unreliable.</li>
      </ul>
      <p>Put it to work: <Link to="/projects/weather">Weather station</Link> puts a sensor and a screen on the same two wires.</p>
    </Prose>
  </Lesson>
}
