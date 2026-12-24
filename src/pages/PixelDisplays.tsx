import { useState } from 'react'
import { Link } from 'react-router-dom'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, TryIt } from '../components/LessonKit'
import type { Question } from '../components/Quiz'

const ID = 'pixel-displays'
const QUIZ: Question[] = [
  { text: 'On a 128 × 64 screen, where is pixel (0, 63)?', opts: ['Top left', 'Bottom left', 'Bottom right'], right: 1, why: 'x is 0, so it’s at the left edge. y counts downwards, so 63 is the bottom row.' },
  { text: 'Your code draws a circle but the screen doesn’t change. What’s missing?', opts: ['display.display()', 'A backlight', 'A resistor'], right: 0, why: 'Drawing only changes the copy in memory. display() sends it to the screen.' },
  { text: 'How much memory does a 128 × 64 black and white picture need?', opts: ['64 bytes', '1,024 bytes', '8,192 bytes'], right: 1, why: '8,192 pixels at one bit each, divided by 8 bits in a byte.' },
]
const N = 8
const SCREENS = { '128x32': [128, 32, 1], '128x64': [128, 64, 1], tft: [240, 320, 16] } as const

export default function PixelDisplays() {
  const [draft, setDraft] = useState<boolean[]>(Array(N * N).fill(false))
  const [shown, setShown] = useState<boolean[]>(Array(N * N).fill(false))
  const [kind, setKind] = useState<keyof typeof SCREENS>('128x32')
  const [last, setLast] = useState<[number, number] | null>(null)
  const lit = (x: number, y: number) => draft[y * N + x]
  const column = (x: number) => Array.from({ length: N }, (_, y) => +lit(x, y) << y).reduce((a, b) => a | b, 0)
  const hex = (n: number) => '0x' + n.toString(16).toUpperCase().padStart(2, '0')
  const [w, h, depth] = SCREENS[kind]
  const bytes = w * h * depth / 8
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="An LCD like the one on the weather station shows letters in fixed boxes. A graphic display lets you light any dot you like, so you can draw bars, icons and graphs.">
    <Prose>
      <h2>Every dot has an address</h2>
      <p>A picture on a screen is a grid of <strong>pixels</strong>. You name one by its column (x) and row (y), counting from 0 in the top left corner. On a black and white OLED each pixel is one bit: on or off.</p>
      <p>The chip in a small OLED, the SSD1306, stores pixels eight at a time in vertical strips. The top pixel of each strip is the smallest bit.</p>
    </Prose>
    <TryIt lesson={ID} title="Draw in memory, then show it" goals={[
      ['Light the pixel at x = 5, y = 2.', lit(5, 2)],
      ['Make the first column (x = 0) read 0xFF by lighting all eight of its pixels.', column(0) === 255],
      ['Draw any picture with at least 14 pixels, then send it to the screen.', shown.filter(Boolean).length >= 14],
    ]}>
      <div className="pixel-pair">
        <div><p><strong>In the Arduino’s memory</strong></p>
          <div className="pixels" role="group" aria-label="Pixels in memory">{draft.map((on, i) => { const x = i % N, y = Math.floor(i / N); return <button key={i} type="button" aria-pressed={on} aria-label={`x ${x}, y ${y}`} onClick={() => { setDraft(draft.map((v, k) => k === i ? !v : v)); setLast([x, y]) }} /> })}</div></div>
        <div><p><strong>On the screen</strong></p>
          <svg viewBox="0 0 80 80" className="mini-oled" role="img" aria-label={`The screen shows ${shown.filter(Boolean).length} lit pixels.`}><rect width="80" height="80" rx="5" fill="#0b0d12" />{shown.map((on, i) => on && <rect key={i} x={4 + i % N * 9} y={4 + Math.floor(i / N) * 9} width="8.500" height="8.500" fill="#ddf2ff" />)}</svg></div>
      </div>
      <div className="choice-row">
        <button type="button" onClick={() => setShown(draft)}>display.display()</button>
        <button type="button" onClick={() => setDraft(Array(N * N).fill(false))}>display.clearDisplay()</button>
      </div>
      <Metrics items={[['Last click', last ? `x ${last[0]}, y ${last[1]}` : 'None'], ['Column 0', hex(column(0)), column(0) === 255 ? 'good' : undefined], ['Pixels in memory', `${draft.filter(Boolean).length}`]]} />
      <p className="lab-note">All eight columns as bytes: {Array.from({ length: N }, (_, x) => hex(column(x))).join(' ')}. That’s exactly what travels down the wire.</p>
    </TryIt>
    <Prose>
      <h2>Will it fit?</h2>
      <p>The copy in memory is called a <strong>frame buffer</strong>. An Arduino Uno has 2,048 bytes of working memory for everything, so size matters.</p>
    </Prose>
    <TryIt lesson={ID} title="Count the bytes" first={3} goals={[['Find the screen whose picture can’t fit in an Uno at all.', bytes > 2048]]}>
      <div className="lab-controls"><Pick label="Screen" value={kind} options={[['128x32', '128 × 32 OLED, 1 bit'], ['128x64', '128 × 64 OLED, 1 bit'], ['tft', '240 × 320 colour TFT, 16 bits']] as const} onChange={setKind} /></div>
      <Metrics items={[['Pixels', (w * h).toLocaleString('en')], ['Frame buffer', `${bytes.toLocaleString('en')} bytes`], ['Share of an Uno', `${Math.round(bytes / 20.48)}%`, bytes > 2048 ? 'bad' : bytes > 1000 ? undefined : 'good']]} />
      <p className="lab-note">{bytes > 2048 ? 'Colour screens keep the picture in their own memory. An Uno has to redraw small pieces directly, and an ESP32 has room for more.' : 'It fits, but leave space for your variables. If a real OLED stays blank, running out of memory is a common cause.'}</p>
    </TryIt>
    <Prose>
      <h2>Choosing a display</h2>
      <ul>
        <li><strong>7-segment:</strong> big, bright digits. Great for clocks and scores.</li>
        <li><strong>Character LCD (16 × 2):</strong> cheap and easy for text.</li>
        <li><strong>OLED:</strong> small, sharp and works over two I2C wires. Lit pixels fade over the years, so don’t show the same thing all day.</li>
        <li><strong>TFT:</strong> colour, over SPI, best with an ESP32 or a Raspberry Pi.</li>
        <li><strong>E-paper:</strong> keeps its picture with no power at all, but takes seconds to change.</li>
      </ul>
      <p>Put one to work in the <Link to="/projects/oled-gauge">OLED gauge</Link>.</p>
    </Prose>
  </Lesson>
}
