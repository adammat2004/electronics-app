import { useEffect, type KeyboardEvent, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { conceptById } from '../content/path'
import type { SortCase } from '../content/sort'
import { useProgress } from '../state/progress'
import LevelEyebrow from './LevelEyebrow'
import LessonEnd from './LessonEnd'
import type { Question } from './Quiz'
import '../labs/labs.css'
import './lessonkit.css'

/** The frame of a hands-on lesson: heading, content, quiz. `goals` is how many experiments it sets. */
export function Lesson({ id, lead, quiz, goals, work, wide = false, children }: { id: string; lead: string; quiz: Question[]; goals: number; work?: string; wide?: boolean; children: ReactNode }) {
  return <div className={`page ${wide ? 'wide' : 'narrow'}`}>
    <div className="stack" style={{ gap: 10 }}>
      <LevelEyebrow concept={id} />
      <h1>{conceptById(id)!.title}</h1>
      <p className="lead">{lead}</p>
    </div>
    {children}
    <LessonEnd lessonId={id} questions={quiz} goals={goals} work={work} />
  </div>
}

export const Prose = ({ children }: { children: ReactNode }) => <section className="stack prose">{children}</section>

/** A goal's text, and whether the experiment currently meets it. */
export type Goal = [text: string, met: boolean]

/** An experiment with goals that tick themselves off and stay ticked. */
export function TryIt({ lesson, title, goals, first = 0, children }: { lesson: string; title: string; goals: Goal[]; first?: number; children: ReactNode }) {
  const [p, update] = useProgress()
  const passed = p.passed[lesson] ?? {}
  const fresh = goals.map(([, met], i) => met && !passed[first + i] ? first + i : -1).filter(i => i >= 0).join()
  useEffect(() => {
    if (!fresh) return
    update(s => ({ ...s, passed: { ...s.passed, [lesson]: { ...s.passed[lesson], ...Object.fromEntries(fresh.split(',').map(i => [i, true])) } } }))
  }, [fresh, lesson, update])
  const count = goals.filter((_, i) => passed[first + i]).length
  return <section className="card try-it">
    <div className="try-head"><h2>{title}</h2><span className={`pill ${count === goals.length ? 'done' : 'teal'}`}>{count} of {goals.length} done</span></div>
    <ul className="try-goals" aria-label="Your tasks">
      {goals.map(([text], i) => <li key={text} className={passed[first + i] ? 'met' : undefined}>
        <span className="tick">{passed[first + i] ? <Check size={13} strokeWidth={3} /> : i + 1}</span>
        <span>{text}{passed[first + i] && <span className="sr-only"> (done)</span>}</span>
      </li>)}
    </ul>
    {children}
  </section>
}

export function Metrics({ items }: { items: [label: string, value: string, tone?: 'good' | 'bad'][] }) {
  return <dl className="lab-metrics" aria-live="polite">
    {items.map(([label, value, tone]) => <div key={label}><dt>{label}</dt><dd className={tone}>{value}</dd></div>)}
  </dl>
}

export function Pick<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return <label>{label}
    <select value={value} onChange={e => onChange(options.find(([v]) => String(v) === e.target.value)![0])}>
      {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
    </select>
  </label>
}

/** `text` replaces the number and unit where the raw value would mean little. */
export function Slide({ label, value, min, max, step = 1, unit = '', text = `${value} ${unit}`, onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; text?: string; onChange: (v: number) => void }) {
  return <label className="slide"><span>{label} <output>{text}</output></span>
    <input type="range" aria-label={label} aria-valuetext={text} {...{ min, max, step, value }} onChange={e => onChange(Number(e.target.value))} />
  </label>
}

/** A row of buttons where one is chosen. */
export function Choice<T extends string | number | boolean>({ label, value, options, onChange }: { label: string; value: T | null; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return <div className="choice">
    <span aria-hidden="true">{label}</span>
    <div className="choice-row" role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={String(v)} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>{text}</button>)}
    </div>
  </div>
}

/** A button that counts as pressed only while it is held, by mouse, touch or keyboard. */
export function HoldButton({ pressed, onPress }: { pressed: boolean; onPress: (down: boolean) => void }) {
  return <button type="button" className="btn btn-ghost hold-button" aria-pressed={pressed}
    onPointerDown={() => onPress(true)} onPointerUp={() => onPress(false)} onPointerLeave={() => onPress(false)} onPointerCancel={() => onPress(false)}
    onBlur={() => onPress(false)} onContextMenu={e => e.preventDefault()}
    onKeyDown={(e: KeyboardEvent) => {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault()
        onPress(true)
      }
    }} onKeyUp={() => onPress(false)}>{pressed ? 'Holding the button' : 'Hold to press the button'}</button>
}

/** Situations to sort into categories, each explained once it has been answered. */
export function Sort({ cases, options, answers, onAnswer }: { cases: SortCase[]; options: readonly string[]; answers: Record<number, string>; onAnswer: (v: Record<number, string>) => void }) {
  return <ul className="triage">
    {cases.map(([text, right, why], i) => {
      const answer = answers[i]
      return <li key={text} className={answer === undefined ? undefined : answer === right ? 'right' : 'wrong'}>
        <span>{text}</span>
        <span className="choice-row" role="group" aria-label={text}>
          {options.map(o => <button key={o} type="button" aria-pressed={answer === o} onClick={() => onAnswer({ ...answers, [i]: o })}>{o}</button>)}
        </span>
        {answer !== undefined && <p role="status"><strong>{answer === right ? 'Yes.' : 'Think again.'}</strong> {why}</p>}
      </li>
    })}
  </ul>
}
