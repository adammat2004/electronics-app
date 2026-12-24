import { useEffect, useRef, useState } from 'react'
import { run, shortPath, type Pi } from '../sim/shell'

interface Entry { prompt: string; line: string; out: string }

/** A command line on the pretend Pi. The parent holds its state, so it can check tasks. */
export default function Terminal({ pi, onChange }: { pi: Pi; onChange: (pi: Pi) => void }) {
  const [log, setLog] = useState<Entry[]>([])
  const [line, setLine] = useState('')
  const [back, setBack] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const prompt = `pi@greenhouse:${shortPath(pi.cwd)} $`
  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight) }, [log])
  const recall = (steps: number) => {
    const typed = log.map(e => e.line).filter(Boolean)
    const n = Math.max(0, Math.min(typed.length, steps))
    setBack(n)
    setLine(n ? typed[typed.length - n] : '')
  }
  return <div className="terminal" ref={box} onClick={() => { if (!getSelection()?.toString()) input.current?.focus() }}>
    <pre>Connected to greenhouse.local. Type help to see what this terminal knows.</pre>
    <div role="log" aria-label="Terminal output">{log.map((e, i) => <pre key={i}><span className="prompt">{e.prompt}</span> {e.line}{e.out && `\n${e.out}`}</pre>)}</div>
    <form onSubmit={event => {
      event.preventDefault()
      const reply = run(pi, line)
      setLog(reply.clear ? [] : [...log.slice(-80), { prompt, line, out: reply.out }])
      setLine('')
      setBack(0)
      onChange(reply.pi)
    }}>
      <label htmlFor="terminal-input">{prompt}</label>
      <input id="terminal-input" ref={input} value={line} aria-label="Command" autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck={false}
        onChange={e => setLine(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault()
            recall(back + (e.key === 'ArrowUp' ? 1 : -1))
          }
        }} />
    </form>
  </div>
}
