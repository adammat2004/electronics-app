import {
  PITCH, UNO_BOTTOM_ANALOG, UNO_BOTTOM_ANALOG_X, UNO_BOTTOM_POWER, UNO_BOTTOM_POWER_X, UNO_BOTTOM_Y, UNO_H,
  UNO_TOP_LEFT, UNO_TOP_LEFT_X, UNO_TOP_RIGHT, UNO_TOP_RIGHT_X, UNO_TOP_Y, UNO_W,
} from './geometry'

interface Props {
  x: number
  y: number
  /** On-board "L" LED, wired to pin 13. */
  ledL?: boolean
  powered?: boolean
  highlightPins?: string[]
}

const PCB = '#00838A'
const PCB_DARK = '#006A70'
const SILK = '#F2FBFB'

function Header({ x, y, labels, labelSide }: { x: number; y: number; labels: readonly string[]; labelSide: 'below' | 'above' }) {
  const w = labels.length * PITCH
  return (
    <g>
      <rect x={x - 1} y={y - PITCH / 2 - 1} width={w + 2} height={PITCH + 2} rx="1.5" fill="#111" />
      {labels.map((l, i) => {
        const cx = x + PITCH / 2 + i * PITCH
        return (
          <g key={i}>
            <rect x={cx - 3.6} y={y - 3.6} width="7.2" height="7.2" fill="#2a2a2a" />
            <rect x={cx - 2} y={y - 2} width="4" height="4" fill="#050505" />
            {l && (
              <text
                x={cx}
                y={labelSide === 'below' ? y + 12 : y - 12}
                fill={SILK}
                fontSize="6.2"
                fontFamily="Inter, Arial, sans-serif"
                fontWeight="600"
                textAnchor={labelSide === 'below' ? 'end' : 'start'}
                transform={`rotate(-90 ${cx} ${labelSide === 'below' ? y + 12 : y - 12})`}
                dominantBaseline="middle"
              >
                {l}
              </text>
            )}
          </g>
        )
      })}
    </g>
  )
}

function SmdLed({ x, y, on, color, label }: { x: number; y: number; on: boolean; color: string; label: string }) {
  return (
    <g>
      {on && <circle cx={x} cy={y} r="9" fill={color} opacity="0.45" filter="url(#uno-glow)" />}
      <rect x={x - 3.5} y={y - 2.2} width="7" height="4.4" rx="0.8" fill={on ? color : '#E8E2C8'} stroke="#B9B39A" strokeWidth="0.5" />
      <text x={x - 7} y={y + 0.5} fill={SILK} fontSize="6" fontFamily="Inter, Arial, sans-serif" fontWeight="700" textAnchor="end" dominantBaseline="middle">{label}</text>
    </g>
  )
}

/** Top view of an Arduino Uno R3, drawn to scale (1 mm = 5 px). */
export default function ArduinoUno({ x, y, ledL = false, powered = true }: Props) {
  // Board outline: the Uno's right edge has a stepped profile; approximated with small chamfers.
  const outline = `M6 0 H${UNO_W - 10} L${UNO_W - 4} 6 V${UNO_H - 40} L${UNO_W} ${UNO_H - 34} V${UNO_H - 6} L${UNO_W - 6} ${UNO_H} H6 Q0 ${UNO_H} 0 ${UNO_H - 6} V6 Q0 0 6 0 Z`
  return (
    <g transform={`translate(${x} ${y})`}>
      <title>Arduino Uno</title>
      <defs>
        <filter id="uno-glow" x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <linearGradient id="uno-metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F3F4F6" />
          <stop offset="0.5" stopColor="#C9CDD3" />
          <stop offset="1" stopColor="#A7ADB5" />
        </linearGradient>
        <linearGradient id="uno-pcb" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0096A0" />
          <stop offset="1" stopColor={PCB} />
        </linearGradient>
      </defs>

      {/* shadow + board */}
      <path d={outline} fill="#000" opacity="0.18" transform="translate(3 5)" />
      <path d={outline} fill="url(#uno-pcb)" stroke={PCB_DARK} strokeWidth="1" />

      {/* traces for texture */}
      <g stroke="#00767C" strokeWidth="1.2" fill="none" opacity="0.7">
        <path d="M120 40 H200 L215 55 V120" />
        <path d="M110 48 H190 L205 63 V140" />
        <path d="M70 120 H150 L160 130" />
        <path d="M290 40 V80 L270 100 H240" />
        <path d="M300 230 V200 L280 180" />
        <path d="M150 230 V210 L170 190 H220" />
      </g>

      {/* mounting holes */}
      {[[14, 12.5 * 5], [15.3 * 5, 50.8 * 5], [66 * 5, 13 * 5], [66 * 5, 35.5 * 5]].map(([hx, hy], i) => (
        <g key={i}>
          <circle cx={hx} cy={hy} r="9" fill="#D9DDE2" />
          <circle cx={hx} cy={hy} r="5.5" fill="#F6F7F9" stroke="#B5BBC3" />
        </g>
      ))}

      {/* USB-B socket overhanging the left edge */}
      <g>
        <rect x="-31" y="47" width="80" height="60" rx="2" fill="url(#uno-metal)" stroke="#8A9099" />
        <rect x="-31" y="54" width="10" height="46" fill="#9AA0A8" />
        <rect x="-26" y="61" width="44" height="32" rx="2" fill="#5F656D" />
        <rect x="-20" y="67" width="32" height="20" rx="1" fill="#E9EBEE" />
      </g>
      {/* DC barrel jack */}
      <g>
        <rect x="-10" y="190" width="68" height="46" rx="3" fill="#1C1D20" />
        <rect x="-10" y="196" width="12" height="34" fill="#2A2B30" />
        <circle cx="20" cy="213" r="11" fill="#0F0F11" stroke="#333" />
        <circle cx="20" cy="213" r="3" fill="#888" />
      </g>

      {/* reset button */}
      <g>
        <rect x="16" y="6" width="30" height="30" rx="2" fill="url(#uno-metal)" stroke="#8A9099" />
        <circle cx="31" cy="21" r="8.5" fill="#B83B32" />
        <circle cx="31" cy="21" r="6" fill="#D4483D" />
        <text x="31" y="45" fill={SILK} fontSize="6.5" fontFamily="Inter, Arial, sans-serif" fontWeight="700" textAnchor="middle">RESET</text>
      </g>

      {/* 16 MHz crystal */}
      <g>
        <rect x="84" y="150" width="36" height="14" rx="7" fill="url(#uno-metal)" stroke="#8A9099" />
        <text x="102" y="159.5" fill="#555" fontSize="5.5" fontFamily="Arial" textAnchor="middle">16.000</text>
      </g>
      {/* voltage regulator + capacitors */}
      <rect x="68" y="206" width="24" height="18" rx="1" fill="#1C1D20" />
      <rect x="72" y="196" width="16" height="10" fill="url(#uno-metal)" />
      {[[110, 205], [128, 205]].map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r="8" fill="#2C2E33" />
          <circle cx={cx} cy={cy} r="6.2" fill="url(#uno-metal)" />
          <path d={`M${cx - 6} ${cy} H${cx + 6} M${cx} ${cy - 6} V${cy + 6}`} stroke="#8A9099" strokeWidth="0.8" />
        </g>
      ))}
      {/* USB interface chip */}
      <rect x="66" y="64" width="26" height="26" rx="1.5" fill="#1F2124" transform="rotate(45 79 77)" />

      {/* ATmega328P DIP-28 */}
      <g>
        {Array.from({ length: 14 }, (_, i) => (
          <g key={i}>
            <rect x={148 + i * PITCH} y="145" width="4" height="7" fill="url(#uno-metal)" />
            <rect x={148 + i * PITCH} y="189" width="4" height="7" fill="url(#uno-metal)" />
          </g>
        ))}
        <rect x="140" y="150" width="176" height="41" rx="2" fill="#1C1D20" />
        <rect x="140" y="150" width="176" height="41" rx="2" fill="none" stroke="#2F3136" />
        <circle cx="150" cy="170.5" r="3" fill="#121315" />
        <text x="228" y="168" fill="#8C9096" fontSize="8" fontFamily="Arial" fontWeight="700" textAnchor="middle">ATMEGA328P-PU</text>
        <text x="228" y="179" fill="#6C7076" fontSize="6" fontFamily="Arial" textAnchor="middle">MICROCHIP</text>
      </g>
      {/* ICSP header */}
      <g>
        {[0, 1, 2].map((c) => [0, 1].map((r) => (
          <rect key={`${c}${r}`} x={UNO_W - 34 + r * PITCH} y={110 + c * PITCH} width="8" height="8" fill="#151515" />
        )))}
        <text x={UNO_W - 21} y="157" fill={SILK} fontSize="6" fontFamily="Inter, Arial, sans-serif" fontWeight="700" textAnchor="middle">ICSP</text>
      </g>

      {/* branding */}
      <text x="208" y="108" fill={SILK} fontSize="34" fontFamily="'Space Grotesk', Arial, sans-serif" fontWeight="700" letterSpacing="1">UNO</text>
      <text x="210" y="124" fill={SILK} fontSize="9" fontFamily="Inter, Arial, sans-serif" fontWeight="600" letterSpacing="2">MICROCONTROLLER</text>

      {/* on-board LEDs */}
      <SmdLed x={120} y={58} on={ledL && powered} color="#FFB020" label="L" />
      <SmdLed x={120} y={74} on={false} color="#FFB020" label="TX" />
      <SmdLed x={120} y={88} on={false} color="#FFB020" label="RX" />
      <SmdLed x={UNO_W - 30} y={92} on={powered} color="#5CE065" label="ON" />

      {/* headers */}
      <Header x={UNO_TOP_LEFT_X} y={UNO_TOP_Y} labels={UNO_TOP_LEFT} labelSide="below" />
      <Header x={UNO_TOP_RIGHT_X} y={UNO_TOP_Y} labels={UNO_TOP_RIGHT} labelSide="below" />
      <Header x={UNO_BOTTOM_POWER_X} y={UNO_BOTTOM_Y} labels={UNO_BOTTOM_POWER} labelSide="above" />
      <Header x={UNO_BOTTOM_ANALOG_X} y={UNO_BOTTOM_Y} labels={UNO_BOTTOM_ANALOG} labelSide="above" />
      <text x={(UNO_TOP_LEFT_X + UNO_TOP_RIGHT_X + 8 * PITCH) / 2 + 20} y="56" fill={SILK} fontSize="7" fontFamily="Inter, Arial, sans-serif" fontWeight="700" textAnchor="middle" letterSpacing="1">DIGITAL (PWM ~)</text>
      <text x={UNO_BOTTOM_POWER_X + 4.5 * PITCH} y={UNO_BOTTOM_Y - 44} fill={SILK} fontSize="7" fontFamily="Inter, Arial, sans-serif" fontWeight="700" textAnchor="middle" letterSpacing="1">POWER</text>
      <text x={UNO_BOTTOM_ANALOG_X + 3 * PITCH} y={UNO_BOTTOM_Y - 44} fill={SILK} fontSize="7" fontFamily="Inter, Arial, sans-serif" fontWeight="700" textAnchor="middle" letterSpacing="1">ANALOG IN</text>
    </g>
  )
}
