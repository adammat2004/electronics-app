import type { ReactNode } from 'react'
import { pixelPath, type OledView } from '../../sim/oled'
import { PITCH, type Point } from './geometry'
import { ESP, ESP_BOTTOM, ESP_TOP, MODULE_COLORS, OLED_SIZE, ULN, espPin, ulnPin } from './moduleLayout'
import { Lead } from './Parts'

const { RED, BLACK, BLUE, YELLOW } = MODULE_COLORS

const label = { fontFamily: 'Inter, Arial, sans-serif', fontWeight: 700 } as const

/** Leads from breadboard holes to a module's header pins, which run along its top edge from `x`. */
function Leads({ legs, colors, x, y }: { legs: Point[]; colors: string[]; x: number; y: number }) {
  return <>{legs.map((p, i) => <g key={i}>
    <rect x={x + i * PITCH - 1.6} y={y - 9} width="3.2" height="12" fill="#D9B44A" />
    <Lead from={p} to={{ x: x + i * PITCH, y: y - 6 }} color={colors[i]} />
  </g>)}</>
}

function Board({ x, y, w, h, fill, stroke, children }: { x: number; y: number; w: number; h: number; fill: string; stroke: string; children?: ReactNode }) {
  return <>
    <rect x={x} y={y} width={w} height={h} rx="5" fill="#000" opacity=".16" transform="translate(3 4)" />
    <rect x={x} y={y} width={w} height={h} rx="5" fill={fill} stroke={stroke} />
    {children}
  </>
}

const Screw = ({ x, y }: { x: number; y: number }) => <circle cx={x} cy={y} r="4.5" fill="#F0F1EC" stroke="#C9A64A" strokeWidth="1.6" />

/** HC-SR04 distance sensor lying on the desk at `body`: VCC, TRIG, ECHO, GND. */
export function Ultrasonic({ legs, body: { x, y } }: { legs: Point[]; body: Point }) {
  const names = ['VCC', 'TRIG', 'ECHO', 'GND']
  const px = x - PITCH * 1.5
  const top = y - 42
  return <g>
    <title>HC-SR04 distance sensor: VCC, TRIG, ECHO and GND. One can sends sound, the other hears the echo.</title>
    <Board x={x - 112} y={top} w={224} h={100} fill="#1D6FB8" stroke="#134E85">
      {[[-102, 10], [102, 10], [-102, 90], [102, 90]].map(([dx, dy]) => <Screw key={`${dx}${dy}`} x={x + dx} y={top + dy} />)}
      {[-66, 66].map((dx, i) => <g key={dx}>
        <circle cx={x + dx} cy={top + 53} r="39" fill="#AEB4BD" />
        <circle cx={x + dx} cy={top + 53} r="36" fill="#D9DDE2" />
        <circle cx={x + dx} cy={top + 53} r="28" fill="#3C4149" />
        <path d={`M${x + dx - 25} ${top + 53}h50M${x + dx} ${top + 28}v50M${x + dx - 18} ${top + 35}l36 36M${x + dx + 18} ${top + 35}l-36 36`} stroke="#6B727C" strokeWidth="1.5" />
        <text x={x + dx} y={top + 57} textAnchor="middle" fontSize="13" fill="white" {...label}>{i ? 'R' : 'T'}</text>
      </g>)}
      <text x={x} y={top + 66} textAnchor="middle" fontSize="9.5" fill="#DCEBFA" {...label}>HC-SR04</text>
      <rect x={x - 17} y={top + 72} width="34" height="15" rx="7" fill="#C9CDD3" stroke="#8E949B" />
      {names.map((n, i) => <text key={n} transform={`translate(${px + i * PITCH + 2.5} ${top + 34}) rotate(-90)`} fontSize="7.5" fill="white" {...label}>{n}</text>)}
    </Board>
    <Leads legs={legs} colors={[RED, BLUE, YELLOW, BLACK]} x={px} y={top} />
  </g>
}

/** HC-SR501 motion sensor: VCC, OUT, GND. */
export function Pir({ legs, body: { x, y }, motion }: { legs: Point[]; body: Point; motion: boolean }) {
  const top = y - 36
  const px = x - PITCH
  return <g>
    <title>PIR motion sensor: VCC, OUT and GND{motion ? '. It sees movement.' : ''}</title>
    <Board x={x - 57} y={top} w={114} h={96} fill="#2C7A4B" stroke="#1C5533">
      {['VCC', 'OUT', 'GND'].map((n, i) => <text key={n} x={px + (i - 1) * 9 + i * PITCH} y={top + 12} textAnchor="middle" fontSize="7.5" fill="white" {...label}>{n}</text>)}
      <circle cx={x} cy={top + 56} r="37" fill="#B9BDB5" />
      <circle cx={x} cy={top + 56} r="35" fill={motion ? '#FFF1D6' : '#F4F5F2'} />
      <g stroke="#C9CCC5" fill="none">
        <circle cx={x} cy={top + 56} r="12" /><circle cx={x} cy={top + 56} r="24" />
        {[0, 45, 90, 135].map(a => <path key={a} d="M-35 0H35" transform={`translate(${x} ${top + 56}) rotate(${a})`} />)}
      </g>
      {motion && <circle cx={x} cy={top + 56} r="42" fill="none" stroke="#F49719" strokeWidth="3" strokeDasharray="6 5" />}
    </Board>
    <Leads legs={legs} colors={[RED, YELLOW, BLACK]} x={px} y={top} />
  </g>
}

/** One-channel 5 V relay module: VCC, GND, IN, with COM, NO and NC screw terminals underneath. */
export function RelayModule({ legs, body: { x, y }, on }: { legs: Point[]; body: Point; on: boolean }) {
  const top = y - 40
  const px = x - PITCH
  return <g>
    <title>Relay module: VCC, GND and IN. The relay is {on ? 'on, so COM and NO are joined' : 'off, so COM and NO are apart'}.</title>
    <Board x={x - 87} y={top} w={174} h={100} fill="#23408F" stroke="#162B66">
      {['VCC', 'GND', 'IN'].map((n, i) => <text key={n} x={px + (i - 1) * 9 + i * PITCH} y={top + 13} textAnchor="middle" fontSize="7.5" fill="white" {...label}>{n}</text>)}
      <rect x={x - 76} y={top + 20} width="100" height="48" rx="2" fill="#3F8EF0" stroke="#2B6CC0" />
      <text x={x - 26} y={top + 40} textAnchor="middle" fontSize="10.5" fill="white" {...label}>RELAY 5 V</text>
      <text x={x - 26} y={top + 56} textAnchor="middle" fontSize="10.5" fill="#DCEBFF" {...label}>{on ? 'ON' : 'OFF'}</text>
      <circle cx={x + 48} cy={top + 34} r="6" fill={on ? '#7DFFA0' : '#3C5B49'} style={on ? { filter: 'drop-shadow(0 0 4px #5CFF8A)' } : undefined} />
      <text x={x + 48} y={top + 53} textAnchor="middle" fontSize="7.5" fill="white" {...label}>LED</text>
      <rect x={x - 62} y={top + 74} width="124" height="26" rx="2" fill="#2FA35B" stroke="#1F7440" />
      {['NC', 'COM', 'NO'].map((n, i) => <g key={n}>
        <circle cx={x - 42 + i * 42} cy={top + 88} r="7.5" fill="#D5DADF" stroke="#7F868E" /><path d={`M${x - 47 + i * 42} ${top + 88}h10`} stroke="#6B727A" strokeWidth="2" />
        <text x={x - 27 + i * 42} y={top + 83} textAnchor="middle" fontSize="7" fill="white" {...label}>{n}</text>
      </g>)}
    </Board>
    <Leads legs={legs} colors={[RED, BLACK, BLUE]} x={px} y={top} />
  </g>
}

/** Screen pixels are drawn this many units wide. */
const DOT = 2.4

/** 0.96" 128 × 64 I2C OLED: GND, VCC, SCL, SDA. */
export function Oled({ legs, body: { x, y }, view }: { legs: Point[]; body: Point; view?: OledView | null }) {
  const left = x - OLED_SIZE.w / 2
  const top = y - OLED_SIZE.h / 2
  const px = x - PITCH * 1.5
  const text = view?.text.replace(/\s+/g, ' ').trim()
  return <g>
    <title>{`OLED screen, drawn larger than life: GND, VCC, SCL and SDA.${text ? ` It shows ${text}.` : ' It is dark.'}`}</title>
    <Board x={left} y={top} w={OLED_SIZE.w} h={OLED_SIZE.h} fill="#24459C" stroke="#172F70">
      {[[12, 12], [318, 12], [12, 202], [318, 202]].map(([dx, dy]) => <Screw key={`${dx}${dy}`} x={left + dx} y={top + dy} />)}
      {['GND', 'VCC', 'SCL', 'SDA'].map((n, i) => <text key={n} transform={`translate(${px + i * PITCH + 3} ${top + 23}) rotate(-90)`} fontSize="8" fill="white" {...label}>{n}</text>)}
      <rect x={left + 6} y={top + 28} width="318" height="168" rx="3" fill="#0B0D12" />
      <g transform={`translate(${left + 11} ${top + 35}) scale(${DOT})`}>
        <rect width="128" height="64" fill="#05070B" />
        {view && <path d={pixelPath(view)} fill="#DDF2FF" />}
      </g>
    </Board>
    <Leads legs={legs} colors={[BLACK, RED, YELLOW, BLUE]} x={px} y={top} />
  </g>
}

/** ULN2003 driver board with IN1 to IN4 on its left edge. */
export function UlnBoard({ at, active }: { at: Point; active: number | null }) {
  return <g>
    <title>ULN2003 stepper driver board</title>
    <Board x={at.x} y={at.y} w={ULN.w} h={ULN.h} fill="#1E7D54" stroke="#125338">
      {[0, 1, 2, 3].map(i => {
        const p = ulnPin(at, i)
        return <g key={i}>
          <rect x={p.x - 4} y={p.y - 4} width="8" height="8" fill="#D9B44A" />
          <text x={p.x + 9} y={p.y + 4} fontSize="11" fill="white" {...label}>IN{i + 1}</text>
          <circle cx={at.x + 40 + i * 24} cy={at.y + 122} r="7" fill={active === i ? '#FF4B40' : '#5B2B2B'} style={active === i ? { filter: 'drop-shadow(0 0 4px #FF4B40)' } : undefined} />
          <text x={at.x + 40 + i * 24} y={at.y + 142} fontSize="10" textAnchor="middle" fill="white" {...label}>{'ABCD'[i]}</text>
        </g>
      })}
      <rect x={at.x + 58} y={at.y + 24} width="38" height="74" rx="2" fill="#26272B" />
      <text transform={`translate(${at.x + 81} ${at.y + 61}) rotate(-90)`} textAnchor="middle" fontSize="10" fill="#C9CDD3" {...label}>ULN2003</text>
      <rect x={at.x + 112} y={at.y + 34} width="30" height="56" rx="2" fill="#F1EFE7" stroke="#BDB9A9" />
    </Board>
  </g>
}

export function Esp32Board({ at, online }: { at: Point; online: boolean }) {
  return <g>
    <title>ESP32 development board{online ? ', connected to Wi-Fi' : ''}</title>
    <Board x={at.x} y={at.y} w={ESP.w} h={ESP.h} fill="#22252E" stroke="#0F1116">
      <rect x={at.x - 8} y={at.y + 54} width="34" height="34" rx="3" fill="#C9CDD3" stroke="#8E949B" />
      <rect x={at.x + 132} y={at.y + 36} width="94" height="70" rx="3" fill="#D5D9DE" stroke="#8E949B" />
      <text x={at.x + 179} y={at.y + 76} textAnchor="middle" fontSize="13" fill="#3C4149" {...label}>ESP32</text>
      <path d={`M${at.x + 234} ${at.y + 40}h16v10h-16v10h16v10h-16v10h16v10h-16v10h16`} fill="none" stroke="#D9B44A" strokeWidth="2.5" />
      <rect x={at.x + 60} y={at.y + 52} width="34" height="34" fill="#111318" stroke="#454954" />
      <circle cx={at.x + 112} cy={at.y + 45} r="5" fill={online ? '#5AB4FF' : '#33404E'} style={online ? { filter: 'drop-shadow(0 0 5px #5AB4FF)' } : undefined} />
      {(['top', 'bottom'] as const).flatMap(row => (row === 'top' ? ESP_TOP : ESP_BOTTOM).map((n, i) => {
        const p = espPin(at, n, row)
        return <g key={row + i}>
          <rect x={p.x - 4} y={p.y - 4} width="8" height="8" fill="#D9B44A" /><rect x={p.x - 1.7} y={p.y - 1.7} width="3.4" height="3.4" fill="#22252E" />
          <text x={p.x} y={p.y + (row === 'top' ? 14 : -8)} textAnchor="middle" fontSize="7.5" fill="white" {...label}>{n}</text>
        </g>
      }))}
    </Board>
  </g>
}
