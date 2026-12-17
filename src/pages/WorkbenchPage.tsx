import { useState } from 'react'
import Workbench from '../components/Workbench'
import { BUILD_CHALLENGES } from '../content/builds'

const FREE = 'free'

export default function WorkbenchPage() {
  const [which, setWhich] = useState<string>(FREE)
  const [high, setHigh] = useState<Record<number, boolean>>({})
  const challenge = BUILD_CHALLENGES.find((c) => c.id === which)
  const pins = challenge ? [...new Set(Object.values(challenge.parts).flatMap((p) => (p.pin !== undefined ? [p.pin] : [])))].sort((a, b) => b - a) : []

  return (
    <div className="page wide">
      <div className="stack" style={{ gap: 8 }}>
        <span className="eyebrow" style={{ color: 'var(--teal)' }}>Workbench</span>
        <h1 style={{ fontSize: 34 }}>Build a circuit</h1>
        <p className="lead" style={{ maxWidth: 760 }}>
          Pick parts from the left and plug them into the breadboard. Choose a challenge to have your circuit checked, or build anything you like. Click any hole to see everything it’s connected to.
        </p>
      </div>

      <div className="card stack" style={{ padding: 16, gap: 14 }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600, fontSize: 15 }}>
            Challenge
            <select value={which} onChange={(e) => setWhich(e.target.value)} style={{ font: 'inherit', fontWeight: 500, padding: '8px 10px', borderRadius: 8, border: '1px solid var(--line-strong)', minHeight: 40 }}>
              <option value={FREE}>Free build (no checking)</option>
              {BUILD_CHALLENGES.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </label>
          {pins.length > 0 && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }} role="group" aria-label="Pin outputs">
              <span className="muted" style={{ fontSize: 14 }}>Try it:</span>
              {pins.map((pin) => (
                <button key={pin} type="button" className="btn btn-ghost" aria-pressed={!!high[pin]} style={{ minHeight: 36, padding: '6px 12px', fontSize: 14, background: high[pin] ? 'var(--amber-soft)' : undefined }} onClick={() => setHigh({ ...high, [pin]: !high[pin] })}>
                  Pin {pin}: {high[pin] ? 'HIGH' : 'LOW'}
                </button>
              ))}
            </div>
          )}
        </div>
        {challenge && <p style={{ fontSize: 15, lineHeight: 1.55, maxWidth: 900 }}>{challenge.brief}</p>}
        <Workbench
          key={which}
          storageKey={`spark-lab-build-v1:${challenge?.id ?? FREE}`}
          challenge={challenge}
          brightness={(pin) => (high[pin] ? 1 : 0)}
          doneNote={pins.length ? `Switch pin ${pins[0]} to HIGH above to light it up.` : undefined}
        />
      </div>
    </div>
  )
}
