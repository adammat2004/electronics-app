import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Choice, Metrics, Pick, Prose, Tick, TryIt } from '../components/LessonKit'
import Traces from '../components/Traces'
import type { Question } from '../components/Quiz'

const ID = 'watchdogs'
const QUIZ: Question[] = [
  { text: 'What does a watchdog do?', opts: ['Restarts the chip if the program stops checking in', 'Finds the bug', 'Guards the power supply'], right: 0, why: 'It’s a separate timer in the chip. It doesn’t know what went wrong, only that nobody reset it.' },
  { text: 'Your loop normally takes 1 second, and sending a reading can take 5. Which timeout suits?', opts: ['1 second', '2 seconds', '8 seconds'], right: 2, why: 'It must be longer than the slowest healthy loop, or it will restart a program that’s working.' },
  { text: 'Why is it a bad idea to reset the watchdog from a timer interrupt?', opts: ['Interrupts are slow', 'The interrupt keeps running even when loop() is stuck', 'It uses too much power'], right: 1, why: 'The dog would be told all is well while the program is frozen.' },
]
const END = 40, FREEZE = 20, BOOT = 1
type Feed = 'loop' | 'interrupt'

/** A program that loops every second, but takes 3 s when it sends. At FREEZE it hangs until something restarts it. */
function run(timeout: number, freeze: boolean, feed: Feed) {
  const busy: { from: number; to: number; text?: string; tone?: 'good' | 'bad' | 'dim' }[] = []
  const resets: number[] = []
  let t = 0, last = 0, loops = 0, frozen = false, stuck = 0
  while (t < END) {
    const length = loops % 6 === 5 ? 3 : 1
    if (freeze && !frozen && t >= FREEZE) {
      frozen = true
      const until = timeout && feed === 'loop' ? Math.max(t, last + timeout) : END
      busy.push({ from: t, to: Math.min(END, until), text: 'frozen', tone: 'bad' })
      stuck = until - t
      t = until
      if (t >= END) break
    } else if (timeout && feed === 'loop' && last + timeout < t + length) {
      busy.push({ from: t, to: Math.min(END, last + timeout), tone: 'good' })
      t = last + timeout
    } else {
      busy.push({ from: t, to: Math.min(END, t + length) - .08, tone: 'good' })
      t += length
      last = t
      loops++
      continue
    }
    resets.push(t)
    busy.push({ from: t, to: Math.min(END, t + BOOT), tone: 'dim' })
    t += BOOT
    last = t
    loops = 0
  }
  const recovered = freeze && stuck < END - FREEZE
  return { busy, resets, stuck, recovered, needless: resets.length - (recovered ? 1 : 0) }
}

export default function Watchdogs() {
  const [timeout, setTimeoutS] = useState(0)
  const [freeze, setFreeze] = useState(false)
  const [feed, setFeed] = useState<Feed>('loop')
  const r = run(timeout, freeze, feed)
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="Sooner or later a program gets stuck: a sensor never answers, or a loop never ends. On your desk you press reset. On a mountain, the chip has to press it for you.">
    <Prose>
      <h2>A timer that expects to hear from you</h2>
      <p>A <strong>watchdog</strong> is a countdown built into the chip that runs separately from your program. Your loop resets it each time round. If the countdown ever reaches zero, the whole chip restarts.</p>
      <pre className="http">{`#include <avr/wdt.h>\n\nvoid setup() {\n  wdt_enable(WDTO_4S);  // restart after 4 s of silence\n}\n\nvoid loop() {\n  readSensor();\n  sendReading();\n  wdt_reset();          // still alive\n}`}</pre>
    </Prose>
    <TryIt lesson={ID} title="Rescue a frozen program" goals={[
      ['With no watchdog, freeze the program and see how long it stays stuck.', !timeout && freeze],
      ['Choose a timeout so short that it restarts a healthy program.', !freeze && r.needless > 0],
      ['Choose one that recovers from the freeze and never restarts a healthy program.', freeze && r.recovered && !r.needless],
      ['Reset the watchdog from a timer interrupt instead, and watch it fail to notice.', freeze && !!timeout && feed === 'interrupt'],
    ]}>
      <Traces rows={[{ label: 'Program', blocks: r.busy }, { label: 'Restarts', blocks: r.resets.map(t => ({ from: t, to: t + .5, tone: 'bad' as const })) }]} end={END} ticks={[[0, '0'], [10, '10'], [20, '20'], [30, '30'], [40, '40 s']]}
        label={`${r.resets.length} restarts in 40 seconds.${freeze ? ` The program freezes at 20 seconds and ${r.recovered ? `recovers after ${r.stuck.toFixed(0)} seconds` : 'never recovers'}.` : ''}`} />
      <div className="lab-controls">
        <Pick label="Watchdog timeout" value={timeout} options={[[0, 'Off'], [2, '2 seconds'], [4, '4 seconds'], [8, '8 seconds']] as const} onChange={setTimeoutS} />
        <Choice label="Reset it from" value={feed} options={[['loop', 'The end of loop()'], ['interrupt', 'A timer interrupt']] as const} onChange={setFeed} />
        <Tick label="Freeze the program at 20 s" checked={freeze} onChange={setFreeze} />
      </div>
      <Metrics items={[['Needless restarts', String(r.needless), r.needless ? 'bad' : 'good'], ['Stuck for', !freeze ? '0 s' : r.recovered ? `${r.stuck.toFixed(0)} s` : 'ever', freeze && !r.recovered ? 'bad' : 'good']]} />
      <p className="lab-note">Each block is one trip round the loop. Every sixth takes 3 seconds, because it sends its readings.</p>
    </TryIt>
    <Prose>
      <h2>Do it properly</h2>
      <ul>
        <li>Reset the watchdog in one place, at the end of <code className="code-inline">loop()</code>, after checking that things went well.</li>
        <li>Set the timeout to about twice your slowest healthy loop.</li>
        <li>Save the reason for each restart. A device that restarts every night has a bug that the watchdog is hiding.</li>
        <li>Put outputs somewhere safe first thing in <code className="code-inline">setup()</code>. A heater mustn’t stay on through a restart.</li>
      </ul>
      <p className="tip">Some older Arduino Nanos have a bootloader that gets stuck restarting after a watchdog reset. Test on yours before you rely on it.</p>
    </Prose>
  </Lesson>
}
