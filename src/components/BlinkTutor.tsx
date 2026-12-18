import { useState } from 'react'

const values = [22, 220, 10000]

/** A close-up of the part on the bench, followed by a low-voltage resistor experiment. */
export default function BlinkTutor({ step }: { step: number }) {
  const [ohms, setOhms] = useState(220)
  if (step === 0) return (
    <div className="blink-tutor">
      <svg viewBox="0 0 310 105" role="img" aria-label="Red LED with a long positive leg on the left and a short negative leg on the right.">
        <defs>
          <linearGradient id="led-glass">
            <stop stopColor="#a81a35" /><stop offset=".24" stopColor="#ff6171" /><stop offset=".55" stopColor="#f13049" /><stop offset="1" stopColor="#a51430" />
          </linearGradient>
        </defs>
        <path d="M143 25v70m24-70v54" stroke="#82879e" strokeWidth="5" />
        <path d="M143 25v70m24-70v54" stroke="#dbe1ec" strokeWidth="2" />
        <path d="M131 45V29a24 24 0 0 1 48 0v16z" fill="url(#led-glass)" />
        <rect x="127" y="42" width="56" height="9" rx="3" fill="url(#led-glass)" />
        <path d="M141 31q0-12 9-16" fill="none" stroke="#fff" opacity=".8" strokeWidth="4" strokeLinecap="round" />
        <path d="M137 83H95M173 69h41" fill="none" stroke="#878ca6" strokeDasharray="3 2" />
        <g fill="#282d49" fontSize="13" fontWeight="650">
          <text x="88" y="72" textAnchor="end">Long leg</text>
          <text x="220" y="58">Short leg</text>
        </g>
        <g fill="#636a86" fontSize="12">
          <text x="88" y="90" textAnchor="end">Anode (+)</text>
          <text x="220" y="76">Cathode (−)</text>
        </g>
      </svg>
    </div>
  )
  if (step !== 1) return null
  const mA = 3000 / ohms
  return (
    <div className="blink-tutor resistor-tutor">
      <strong>Try a resistor</strong>
      <div className="segmented small" role="group" aria-label="Test resistance">
        {values.map(r => <button type="button" key={r} aria-pressed={ohms === r} onClick={() => setOhms(r)}>{r === 10000 ? '10 k' : r + ' '}Ω</button>)}
      </div>
      <output aria-live="polite">
        <span>3 V ÷ {ohms.toLocaleString('en-IE')} Ω ≈ <strong>{mA.toFixed(1)} mA</strong></span>
        <span className={mA > 20 ? 'unsafe' : ''}>{mA > 20 ? 'Too much current. Never wire this value.' : mA < 1 ? 'The LED will be dim.' : 'A good match for this red LED.'}</span>
      </output>
    </div>
  )
}
