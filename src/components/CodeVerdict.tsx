import { useEffect, useRef } from 'react'
import { Check, CheckCircle2, Minus, X, XCircle } from 'lucide-react'
import type { HardwareTest, Marking } from '../sim/marker'

const HEADINGS: Record<NonNullable<HardwareTest['show']>, string> = {
  serial: 'Yours printed', lcd: 'Your screen showed', oled: 'Your screen showed', pages: 'Your pages said',
}
const STATES = { pass: 'Passed', fail: 'Failed', skipped: 'Not tried yet' }

/** What happened when the learner's program was run and checked. */
export default function CodeVerdict({ marking: { ok, message, checks, got, show }, well }: { marking: Marking; well: string }) {
  const note = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Bring it into view inside the lesson column. On a phone that column doesn't scroll by itself.
    const column = note.current?.closest('.ide-steps')
    if (!column) return
    const hidden = note.current!.getBoundingClientRect().bottom - column.getBoundingClientRect().bottom
    if (hidden > 0) column.scrollBy({ top: hidden + 16 })
  }, []) // a new check always starts by clearing the old result
  return <div ref={note} className={`verdict-note ${ok ? 'good' : 'bad'}`} role="status">
    {ok ? <CheckCircle2 size={19} /> : <XCircle size={19} />}
    <div>
      <p><strong>{ok ? 'That works.' : 'Not yet.'}</strong> {ok ? well : message}</p>
      {checks.length > 1 && <ul className="code-checks">
        {checks.map(({ name, state }) => <li key={name} className={state}>
          {state === 'pass' ? <Check size={15} /> : state === 'fail' ? <X size={15} /> : <Minus size={15} />}
          <span>{name}<span className="sr-only">. {STATES[state]}</span></span>
        </li>)}
      </ul>}
      {show && got !== undefined && <div className="compare"><div><span>{HEADINGS[show]}</span><pre tabIndex={0}>{got || '(nothing)'}</pre></div></div>}
    </div>
  </div>
}
