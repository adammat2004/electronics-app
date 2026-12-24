import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Choice, Metrics, Outcomes, Prose, Sort, Tick, TryIt } from '../components/LessonKit'
import { sorted, type SortCase } from '../content/sort'
import type { Question } from '../components/Quiz'

const ID = 'saved-settings'
const QUIZ: Question[] = [
  { text: 'Your sketch counts visitors in a variable. What’s the count after a power cut?', opts: ['The same', '0', 'A random number'], right: 1, why: 'Variables live in RAM, which forgets everything without power. The program starts from the beginning.' },
  { text: 'What wears out EEPROM?', opts: ['Reading it', 'Writing it', 'Leaving it on'], right: 1, why: 'Each cell survives around 100,000 writes. You can read it as often as you like.' },
  { text: 'A new Arduino reads 255 from an EEPROM address you’ve never written. Why?', opts: ['The chip is faulty', 'Blank EEPROM reads as 255', 'Someone saved 255'], right: 1, why: 'Every bit starts as 1. Check for that, or save a marker value that proves your data is there.' },
]
const PLACES: SortCase[] = [
  ['The last ten readings, for a running average', 'RAM', 'They change all the time, and losing them costs nothing.'],
  ['The Wi-Fi password', 'EEPROM', 'It changes once in a blue moon and must survive a power cut.'],
  ['The text “Hello” that the display shows at start-up', 'Program flash', 'It never changes, so it can live beside the program.'],
  ['The high score', 'EEPROM', 'Save it only when somebody beats it.'],
]
const WHEN = [['loop', 'Every loop'], ['change', 'On every change'], ['settled', '5 s after the last change']] as const
const WRITES = { loop: 864000, change: 4000, settled: 20 }

export default function SavedSettings() {
  const [where, setWhere] = useState<'ram' | 'eeprom'>('ram')
  const [when, setWhen] = useState<typeof WHEN[number][0]>('loop')
  const [cut, setCut] = useState(false)
  const [marker, setMarker] = useState(false)
  const [blank, setBlank] = useState(false)
  const [places, setPlaces] = useState<Record<number, string>>({})
  const days = 100000 / WRITES[when], saved = where === 'eeprom'
  const life = days < 1 ? `${(days * 24).toFixed(1)} hours` : days < 365 ? `${days.toFixed(0)} days` : `${(days / 365).toFixed(0)} years`
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="Unplug your dimmer and it forgets how bright you like it. Microcontrollers have a small memory that doesn’t forget, but you can wear it out in an afternoon.">
    <Prose>
      <h2>Three kinds of memory</h2>
      <ul>
        <li><strong>RAM</strong> holds your variables. It’s fast, never wears out and forgets everything at power-off.</li>
        <li><strong>Flash</strong> holds your program. It keeps its contents but is written in large blocks.</li>
        <li><strong>EEPROM</strong> keeps single bytes without power. An Arduino Uno has 1,024 of them.</li>
      </ul>
      <p>On an Uno, <code className="code-inline">EEPROM.put(0, level)</code> saves a variable at address 0 and <code className="code-inline">EEPROM.get(0, level)</code> reads it back. An ESP32 does the same job with its <code className="code-inline">Preferences</code> library, which uses flash.</p>
    </Prose>
    <TryIt lesson={ID} title="A lamp that remembers" goals={[
      ['Keep the brightness in RAM and cut the power. The lamp forgets.', !saved && cut],
      ['Save it in EEPROM so the power cut doesn’t matter.', saved && cut],
      ['Change when it saves, so the memory lasts more than 10 years.', saved && days > 3650],
    ]}>
      <div className="lab-controls">
        <Choice label="Keep the brightness in" value={where} options={[['ram', 'RAM'], ['eeprom', 'EEPROM']] as const} onChange={setWhere} />
        <Choice label="Save it" value={when} options={WHEN} onChange={setWhen} />
        <Tick label="Cut the power, then restore it" checked={cut} onChange={setCut} />
      </div>
      <Outcomes items={[
        ['The lamp:', !cut ? 'is at 60%, as you set it' : saved ? 'came back at 60%' : 'came back at 100%, having forgotten', !cut || saved],
        ['Writes a day:', saved ? WRITES[when].toLocaleString('en') : 'none', !saved || days > 365],
        ['EEPROM lasts:', saved ? life : 'as long as the chip', !saved || days > 365],
      ]} />
      <p className="lab-note">This assumes a loop that runs 10 times a second, and a dial turned 20 times a day that passes 200 values each time.</p>
    </TryIt>
    <TryIt lesson={ID} first={3} title="The very first switch-on" goals={[
      ['Start a brand new lamp, and stop it from trusting an empty memory.', blank && marker],
    ]}>
      <div className="lab-controls">
        <Tick label="Use a new, blank chip" checked={blank} onChange={setBlank} />
        <Tick label="Check for a marker before trusting the data" checked={marker} onChange={setMarker} />
      </div>
      <pre className="http">{marker ? `if (EEPROM.read(0) == 42) {\n  EEPROM.get(1, level);\n} else {\n  level = 60;  // sensible default\n}` : 'EEPROM.get(1, level);'}</pre>
      <Metrics items={[['Byte 0', blank ? '255 (blank)' : '42'], ['Brightness at start-up', blank && !marker ? '−1: nonsense' : '60%', blank && !marker ? 'bad' : 'good']]} />
      <p className="lab-note">The marker is any number you choose. Change it when you change what you store, and old data will be ignored too.</p>
    </TryIt>
    <TryIt lesson={ID} first={4} title="Where does it belong?" goals={[['Find a home for all four.', sorted(PLACES, places)]]}>
      <Sort cases={PLACES} options={['RAM', 'EEPROM', 'Program flash']} answers={places} onAnswer={setPlaces} />
    </TryIt>
    <Prose>
      <h2>Spread the wear</h2>
      <p>Sometimes you must write often. Then don’t use the same place each time. Write to address 0, then 10, then 20, and start again at the end. With 50 places the memory lasts 50 times longer. This is called <strong>wear levelling</strong>, and it’s how SD cards and phones survive.</p>
      <p><code className="code-inline">EEPROM.update()</code> helps too: it reads first and only writes if the value is different.</p>
    </Prose>
  </Lesson>
}
