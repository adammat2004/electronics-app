import { useEffect, type KeyboardEvent, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import type { SortCase } from '../content/sort'
import { useProgress } from '../state/progress'
import '../labs/labs.css'
import './lessonkit.css'

export const Prose = ({ children }: { children: ReactNode }) => <section className="stack prose">{children}</section>

/** Holds an experiment that lives in a component of its own. `title`, `first` and `goals` (how many) match the TryIt inside. */
export const Activity = ({ children }: { title: string; first?: number; goals: number; children: ReactNode }) => <>{children}</>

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
  const current = goals.findIndex((_, i) => !passed[first + i])
  return <section className="try-it split">
    <div className="split-side">
      <span className="eyebrow">Try it</span>
      <h2>{title}</h2>
      <ol className="try-goals" aria-label="Your tasks">
        {goals.map(([text], i) => <li key={text} className={passed[first + i] ? 'met' : i === current ? 'current' : undefined}>
          <span className="tick">{passed[first + i] ? <Check size={13} strokeWidth={3} /> : i + 1}</span>
          <span>{text}{passed[first + i] && <span className="sr-only"> (done)</span>}</span>
        </li>)}
      </ol>
      <p className="try-status" role="status">{count === goals.length ? 'All done. Continue when you’re ready.' : goals.length > 1 ? `${count} of ${goals.length} done` : ''}</p>
    </div>
    <div className="split-main">{children}</div>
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

export function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return <label className="text-field">{label}
    <input type="text" value={value} spellCheck={false} autoCapitalize="off" autoComplete="off" onChange={e => onChange(e.target.value)} />
  </label>
}

export function Tick({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="inline"><input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />{label}</label>
}

/** A list of outcomes, each marked good or bad in words as well as colour. */
export function Outcomes({ items }: { items: [name: string, text: string, good: boolean][] }) {
  return <ul className="checklist" aria-live="polite">{items.map(([name, text, good]) => <li key={name} className={good ? 'good' : 'bad'}><strong>{name}</strong><span>{text}</span></li>)}</ul>
}
