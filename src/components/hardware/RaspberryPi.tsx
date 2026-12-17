import { MM, PI_H, PI_HEADER, PI_W, PITCH, piPhysical } from './geometry'

const PCB = '#1E7A46'
const PCB_DARK = '#17643A'
const SILK = '#E9F2EC'

function pinColor(label: string) {
  if (label === 'GND') return '#2B2D31'
  if (label === '5V') return '#D93A30'
  if (label === '3V3') return '#E98A1E'
  return '#3FA36B'
}

/** Top view of a Raspberry Pi 4 Model B, drawn to scale, with the GPIO header labelled. `act` lights the green activity LED. */
export default function RaspberryPi({ x, y, act = false, labels = true }: { x: number; y: number; act?: boolean; labels?: boolean }) {
  const mm = (v: number) => v * MM
  return (
    <g transform={`translate(${x} ${y})`}>
      <title>Raspberry Pi 4 Model B</title>
      <rect x="4" y="6" width={PI_W} height={PI_H} rx={mm(3)} fill="#000" opacity="0.16" />
      <rect width={PI_W} height={PI_H} rx={mm(3)} fill={PCB} />
      <rect x="3" y="3" width={PI_W - 6} height={PI_H - 6} rx={mm(2.6)} fill="none" stroke={PCB_DARK} strokeWidth="1" />
      {/* mounting holes */}
      {[[3.5, 3.5], [61.5, 3.5], [3.5, 52.5], [61.5, 52.5]].map(([hx, hy]) => (
        <g key={`${hx}-${hy}`}>
          <circle cx={mm(hx)} cy={mm(hy)} r={mm(3)} fill="#D8C27A" />
          <circle cx={mm(hx)} cy={mm(hy)} r={mm(1.4)} fill="#EDEBE4" />
        </g>
      ))}
      {/* GPIO header */}
      <rect x={piPhysical(1).x - PITCH / 2 - 2} y={piPhysical(2).y - PITCH / 2 - 2} width={20 * PITCH + 4} height={2 * PITCH + 4} rx="2" fill="#151618" />
      {PI_HEADER.map((_, i) => {
        const p = piPhysical(i + 1)
        return (
          <g key={i}>
            <rect x={p.x - 4.4} y={p.y - 4.4} width="8.8" height="8.8" fill="#26282B" stroke="#3A3D42" strokeWidth="0.6" />
            <rect x={p.x - 1.7} y={p.y - 1.7} width="3.4" height="3.4" fill="#D4B04C" />
            {i === 0 && <rect x={p.x - 5.4} y={p.y - 5.4} width="10.8" height="10.8" fill="none" stroke={SILK} strokeWidth="0.9" />}
          </g>
        )
      })}
      {labels &&
        PI_HEADER.map((label, i) => {
          const n = i + 1
          const p = piPhysical(n)
          const short = label.replace('GPIO', '')
          const odd = n % 2 === 1
          const ty = odd ? p.y + 9 : p.y - 9
          return (
            <text key={`l${n}`} x={p.x} y={ty} transform={`rotate(-90 ${p.x} ${ty})`} fontSize="6" fontWeight="700" fontFamily="Inter, Arial, sans-serif" fill={odd ? SILK : '#4A5361'} textAnchor={odd ? 'end' : 'start'} dominantBaseline="middle">
              <tspan fill={odd ? (label.startsWith('GPIO') ? SILK : label === 'GND' ? '#B9C2BC' : '#FFB4A8') : label.startsWith('GPIO') ? '#2E7D4F' : pinColor(label)}>{short}</tspan>
            </text>
          )
        })}
      {/* SoC under its metal lid */}
      <rect x={mm(22)} y={mm(19)} width={mm(15)} height={mm(15)} rx="3" fill="#B9BEC4" stroke="#8E949B" />
      <rect x={mm(23)} y={mm(20)} width={mm(13)} height={mm(13)} rx="2" fill="#C9CED3" />
      <text x={mm(29.5)} y={mm(27.2)} fontSize="6.5" fontFamily="Inter, Arial, sans-serif" fill="#5D646C" textAnchor="middle" fontWeight="700">BCM2711</text>
      {/* RAM */}
      <rect x={mm(40)} y={mm(21)} width={mm(10)} height={mm(12)} rx="1.5" fill="#1C1D20" />
      {/* wireless module */}
      <rect x={mm(7)} y={mm(15)} width={mm(12)} height={mm(9)} rx="1.5" fill="#C2C7CC" stroke="#9AA1A8" />
      {/* USB controller and PoE header */}
      <rect x={mm(53)} y={mm(26)} width={mm(5)} height={mm(5)} fill="#1C1D20" />
      {[0, 1].map((r) => [0, 1].map((c) => <rect key={`poe${r}${c}`} x={mm(66 + c * 2.54) - 3} y={mm(7 + r * 2.54) - 3} width="6" height="6" fill="#151618" />))}
      {/* display and camera connectors */}
      <rect x={mm(1.5)} y={mm(20)} width={mm(4)} height={mm(16)} rx="1" fill="#F1EEE4" stroke="#C9C4B5" />
      <rect x={mm(44)} y={mm(39)} width={mm(4)} height={mm(14)} rx="1" fill="#F1EEE4" stroke="#C9C4B5" transform={`rotate(90 ${mm(46)} ${mm(46)})`} />
      {/* USB and Ethernet on the right edge */}
      {[
        { yy: 2, h: 15.5, c: '#C9CDD3', inner: '#1B1C1F' },
        { yy: 20, h: 15, c: '#C9CDD3', inner: '#2E62C9' },
        { yy: 38, h: 15, c: '#C9CDD3', inner: '#1B1C1F' },
      ].map(({ yy, h, c, inner }, i) => (
        <g key={i}>
          <rect x={mm(66)} y={mm(yy)} width={mm(21.5)} height={mm(h)} rx="2" fill={c} stroke="#8E949B" />
          {i === 0 ? (
            <rect x={mm(70)} y={mm(yy + 3)} width={mm(14)} height={mm(h - 6)} rx="1.5" fill="#3A3D42" />
          ) : (
            <>
              <rect x={mm(70)} y={mm(yy + 2.2)} width={mm(14)} height={mm(3.8)} rx="1" fill={inner} />
              <rect x={mm(70)} y={mm(yy + h - 6)} width={mm(14)} height={mm(3.8)} rx="1" fill={inner} />
            </>
          )}
        </g>
      ))}
      {/* bottom edge: USB-C power, two micro HDMI, audio */}
      <rect x={mm(7)} y={PI_H - mm(4)} width={mm(9)} height={mm(5)} rx="3" fill="#C9CDD3" stroke="#8E949B" />
      <rect x={mm(22)} y={PI_H - mm(4)} width={mm(7)} height={mm(4.5)} rx="1.5" fill="#C9CDD3" stroke="#8E949B" />
      <rect x={mm(35.5)} y={PI_H - mm(4)} width={mm(7)} height={mm(4.5)} rx="1.5" fill="#C9CDD3" stroke="#8E949B" />
      <rect x={mm(50)} y={PI_H - mm(7)} width={mm(7)} height={mm(8)} rx="2" fill="#1B1C1F" />
      <circle cx={mm(53.5)} cy={PI_H - mm(1.5)} r={mm(1.5)} fill="#3A3D42" />
      {/* power and activity LEDs */}
      <circle cx={mm(4)} cy={mm(47)} r="3.2" fill="#E5484D" />
      <circle cx={mm(4)} cy={mm(44)} r="3.2" fill={act ? '#4BE38A' : '#2C5E3D'} />
      {act && <circle cx={mm(4)} cy={mm(44)} r="7" fill="#4BE38A" opacity="0.35" />}
      <text x={mm(8)} y={mm(40)} fontSize="9" fontWeight="700" fontFamily="Inter, Arial, sans-serif" fill={SILK}>Raspberry Pi 4</text>
      <text x={mm(8)} y={mm(43)} fontSize="6.5" fontFamily="Inter, Arial, sans-serif" fill={SILK} opacity="0.85">Model B</text>
    </g>
  )
}
