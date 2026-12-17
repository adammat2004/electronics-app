export type LedState = 'on' | 'off' | 'dim'

/** Arduino Uno pin 13 → 220 Ω resistor → LED → GND, drawn on a breadboard. */
export default function BlinkCircuit({ led }: { led: LedState }) {
  const glow = led === 'on' ? 1 : led === 'dim' ? 0.35 : 0
  return (
    <svg
      viewBox="0 0 520 320"
      role="img"
      aria-label={`Arduino Uno pin 13 wired through a 220 ohm resistor to an LED and back to ground. The LED is ${led === 'on' ? 'lit' : led === 'dim' ? 'dimly lit' : 'off'}.`}
      style={{ width: '100%', height: 'auto', background: '#FAFAF7', borderRadius: 10, display: 'block' }}
    >
      <defs>
        <pattern id="holes" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="8" cy="8" r="2" fill="#CFC9BA" />
        </pattern>
      </defs>
      <rect x="20" y="30" width="200" height="260" rx="14" fill="#0B5563" />
      <rect x="40" y="200" width="70" height="60" rx="4" fill="#083F49" />
      <text x="120" y="170" fill="#fff" fontFamily="Space Grotesk, sans-serif" fontWeight="700" fontSize="18" textAnchor="middle">ARDUINO UNO</text>
      <circle cx="176" cy="60" r="5" fill={led === 'off' ? '#5d4a1a' : '#F5A524'} opacity={led === 'off' ? 1 : 0.4 + glow * 0.6} />
      <text x="166" y="64" fill="#cfe3e5" fontFamily="Inter, sans-serif" fontSize="10" textAnchor="end">L</text>
      <rect x="200" y="80" width="14" height="20" fill="#1C1F24" />
      <rect x="200" y="110" width="14" height="20" fill="#1C1F24" />
      <text x="192" y="95" fill="#fff" fontFamily="Inter, sans-serif" fontSize="12" textAnchor="end">13</text>
      <text x="192" y="125" fill="#fff" fontFamily="Inter, sans-serif" fontSize="12" textAnchor="end">GND</text>

      <rect x="280" y="30" width="220" height="260" rx="8" fill="#F1EFE8" stroke="#D9D4C7" />
      <rect x="288" y="38" width="204" height="244" fill="url(#holes)" />

      <path d="M214 90 H300 V200 H330" fill="none" stroke="#E5484D" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M428 200 V262 H250 V120 H214" fill="none" stroke="#1C1F24" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />

      <line x1="330" y1="200" x2="345" y2="200" stroke="#8A8F98" strokeWidth="3" />
      <line x1="385" y1="200" x2="412" y2="200" stroke="#8A8F98" strokeWidth="3" />
      <rect x="345" y="192" width="40" height="16" rx="6" fill="#D8B48A" />
      <rect x="353" y="192" width="4" height="16" fill="#C0392B" />
      <rect x="361" y="192" width="4" height="16" fill="#C0392B" />
      <rect x="369" y="192" width="4" height="16" fill="#6B3E1E" />
      <rect x="377" y="192" width="3" height="16" fill="#B8912F" />
      <text x="365" y="228" fill="#4A5361" fontFamily="Inter, sans-serif" fontSize="12" textAnchor="middle">220 Ω</text>

      <line x1="412" y1="190" x2="412" y2="200" stroke="#8A8F98" strokeWidth="3" />
      <line x1="428" y1="190" x2="428" y2="200" stroke="#8A8F98" strokeWidth="3" />
      <circle className="led-glow" cx="420" cy="166" r="40" fill="#FF5A4E" opacity={0.28 * glow} />
      <path d="M404 186 V164 a16 16 0 0 1 32 0 V186 z" fill="#9E3B34" />
      <path className="led-glow" d="M404 186 V164 a16 16 0 0 1 32 0 V186 z" fill="#FF5A4E" opacity={glow} />
      <rect x="400" y="184" width="40" height="6" rx="2" fill="#8A322C" />

      <text x="466" y="112" fill="#4A5361" fontFamily="Inter, sans-serif" fontSize="12">LED</text>
      <text x="300" y="80" fill="#4A5361" fontFamily="Inter, sans-serif" fontSize="12">pin 13</text>
    </svg>
  )
}
