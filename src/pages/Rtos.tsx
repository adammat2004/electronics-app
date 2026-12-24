import { useMemo, useState } from 'react'
import Lesson from '../components/Lesson'
import { Choice, Metrics, Prose, Sort, TryIt } from '../components/LessonKit'
import Traces from '../components/Traces'
import { sorted, type SortCase } from '../content/sort'
import { schedule } from '../sim/embedded'
import type { Question } from '../components/Quiz'

const ID = 'rtos'
const QUIZ: Question[] = [
  { text: 'What does “real-time” mean?', opts: ['As fast as possible', 'Always done before its deadline', 'Using a clock chip'], right: 1, why: 'A slow job that’s never late is real-time. A fast one that’s sometimes late isn’t.' },
  { text: 'A high-priority task becomes ready while a low one is running. What does an RTOS do?', opts: ['Waits for the low one to finish', 'Pauses the low one and runs the high one', 'Runs both at once'], right: 1, why: 'That’s called pre-emption. The low task carries on later, exactly where it stopped.' },
  { text: 'Two tasks both write to the same screen, and the text comes out mixed up. What do you add?', opts: ['A mutex', 'A higher priority', 'More memory'], right: 0, why: 'Only the task holding the mutex may use the screen. The other waits its turn.' },
  { text: 'You need to blink two LEDs and read a button. Do you need an RTOS?', opts: ['Yes', 'No, millis() is enough'], right: 1, why: 'A simple loop is easier to understand and debug. Move to tasks when some jobs are slow and others are urgent.' },
]
const TOOLS: SortCase[] = [
  ['A sensor task passes readings to a logging task', 'Queue', 'Readings wait in line, so none is lost if the logger is busy.'],
  ['Two tasks share one display', 'Mutex', 'Take it, draw, give it back.'],
  ['An interrupt tells a task that the button was pressed', 'Notification', 'The task sleeps, using no processor time, until it’s poked.'],
  ['Wi-Fi sends commands to a motor task', 'Queue', 'Each command is handled in the order it arrived.'],
]
const JOBS = [
  { name: 'Bumper', every: 20, run: 1, deadline: 10 },
  { name: 'Steering', every: 50, run: 10, deadline: 50 },
  { name: 'Upload', every: 300, run: 150, deadline: 300 },
]

export default function Rtos() {
  const [mode, setMode] = useState<'loop' | 'tasks'>('loop')
  const [top, setTop] = useState<'upload' | 'bumper'>('upload')
  const [tools, setTools] = useState<Record<number, string>>({})
  const r = useMemo(() => schedule(JOBS.map((j, i) => ({ ...j, priority: top === 'bumper' ? 3 - i : i + 1 })), mode, 600), [mode, top])
  const bumper = r.jobs[0].worst
  return <Lesson id={ID} goals={4} quiz={QUIZ} lead="With millis() you did two things at once, as long as each was quick. When one job takes 150 ms and another can’t wait 10, you need something that can interrupt a job halfway and come back to it.">
    <Prose>
      <h2>Give every job its own loop</h2>
      <p>A <strong>real-time operating system</strong> (RTOS) lets you write each job as a <strong>task</strong>, with its own loop and its own <strong>priority</strong>. A small program called the scheduler always runs the most important task that has something to do.</p>
      <p>It can stop one task halfway through a line and return to it later. That’s <strong>pre-emption</strong>. FreeRTOS is the best known, and it’s already running on every ESP32.</p>
    </Prose>
    <TryIt lesson={ID} title="Stop when you hit the wall" goals={[
      ['Run everything in one loop. How late can the bumper check be?', mode === 'loop'],
      ['Switch to tasks with the upload on top. Is that any better?', mode === 'tasks' && top === 'upload'],
      ['Put the bumper on top and get its worst delay under 10 ms.', bumper < 10],
    ]}>
      <Traces rows={r.jobs.map((j, i) => ({ label: j.name, blocks: j.blocks.map(b => ({ ...b, tone: i === 0 ? 'bad' as const : i === 1 ? 'good' as const : 'on' as const })) }))} end={300} ticks={[[0, '0'], [100, '100'], [200, '200'], [300, '300 ms']]} label={`When each job has the processor. The bumper check is up to ${bumper} ms late.`} />
      <div className="lab-controls">
        <Choice label="Structure" value={mode} options={[['loop', 'One big loop'], ['tasks', 'RTOS tasks']] as const} onChange={setMode} />
        {mode === 'tasks' && <Choice label="Highest priority" value={top} options={[['upload', 'Upload'], ['bumper', 'Bumper']] as const} onChange={setTop} />}
      </div>
      <Metrics items={[['Bumper answered within', `${bumper} ms`, bumper < 10 ? 'good' : 'bad'], ['At half a metre a second, that’s', `${(bumper / 2).toFixed(bumper < 10 ? 1 : 0)} mm`], ['Upload finishes within', `${r.jobs[2].worst} ms`]]} />
      <p className="lab-note">The bumper is checked every 20 ms and takes 1. Steering takes 10 ms, and an upload 150.</p>
    </TryIt>
    <TryIt lesson={ID} first={3} title="How tasks talk to each other" goals={[['Pick the right tool for each one.', sorted(TOOLS, tools)]]}>
      <Sort cases={TOOLS} options={['Queue', 'Mutex', 'Notification']} answers={tools} onAnswer={setTools} />
    </TryIt>
    <Prose>
      <h2>Two tasks in FreeRTOS</h2>
      <pre className="http">{`void bumperTask(void *) {\n  for (;;) {\n    if (digitalRead(BUMPER) == LOW) stopMotors();\n    vTaskDelay(pdMS_TO_TICKS(20));  // let others run\n  }\n}\n\nvoid setup() {\n  //          function     name      stack  arg   priority\n  xTaskCreate(bumperTask, "bumper", 2048, NULL, 3, NULL);\n  xTaskCreate(uploadTask, "upload", 8192, NULL, 1, NULL);\n}`}</pre>
      <p>The rule for priorities is that <strong>the shorter the deadline, the higher the priority</strong>. “Important” isn’t the same as urgent: the upload may matter more to you, but it can wait.</p>
      <p>Every task needs its own piece of memory, called a stack. Make it too small and the task writes over someone else’s data, which leads to the strangest crashes there are.</p>
    </Prose>
  </Lesson>
}
