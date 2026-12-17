import { describe, expect, it } from 'vitest'
import { checkBuild, expandLegs, netsOf, placementProblem, type Placed } from './build'
import { BLINK_BUILD, BUTTON_BUILD, TRAFFIC_BUILD, TRANSISTOR_BUILD } from '../content/builds'

let n = 0
const wire = (a: string, b: string): Placed => ({ id: `w${n++}`, kind: 'wire', legs: [a, b] })
const res = (a: string, b: string, ohms = 220): Placed => ({ id: `r${n++}`, kind: 'resistor', legs: [a, b], ohms })
const led = (anode: string, cathode: string, color: Placed['color'] = 'red'): Placed => ({ id: `l${n++}`, kind: 'led', legs: [anode, cathode], color })

// The layout the ready-made Blink diagram uses.
const blink = () => [wire('uno:D13', 'a2'), res('c2', 'c6'), led('e6', 'e7'), wire('a7', 'top-:5'), wire('uno:GND_TOP', 'top-:1')]

describe('breadboard nets', () => {
  it('joins five holes of a column and whole rails', () => {
    const net = netsOf([])
    expect(net('a3')).toBe(net('e3'))
    expect(net('e3')).not.toBe(net('f3'))
    expect(net('top-:1')).toBe(net('top-:23'))
    expect(net('uno:GND')).toBe(net('uno:GND_TOP'))
  })
  it('a wire joins two strips', () => {
    const net = netsOf([wire('a1', 'j5')])
    expect(net('c1')).toBe(net('g5'))
  })
})

describe('placing parts', () => {
  it('a button straddles the gap', () => {
    expect(expandLegs('button', 'c14')).toEqual(['e14', 'f14', 'e16', 'f16'])
    expect(expandLegs('button', 'c30')).toBeNull()
  })
  it('rejects taken holes and far-apart LED legs', () => {
    const parts = blink()
    expect(placementProblem('wire', [], 'a2', parts)).toMatch(/already/)
    expect(placementProblem('led', ['a10'], 'a20', parts)).toMatch(/closer/)
    expect(placementProblem('resistor', [], 'uno:D3', parts)).toMatch(/Only wires/)
    expect(placementProblem('wire', ['b10'], 'uno:D3', parts)).toBeNull()
  })
})

describe('checking a build', () => {
  it('accepts the Blink circuit', () => {
    expect(checkBuild(blink(), BLINK_BUILD).ok).toBe(true)
  })
  it('accepts the LED before the resistor, and a direct GND wire', () => {
    const parts = [wire('uno:D13', 'a10'), led('b10', 'b11'), res('d11', 'd16'), wire('a16', 'uno:GND')]
    expect(checkBuild(parts, BLINK_BUILD).ok).toBe(true)
  })
  it('asks for missing parts', () => {
    const r = checkBuild([wire('uno:D13', 'a2')], BLINK_BUILD)
    expect(r.ok).toBe(false)
    expect(r.messages.join(' ')).toMatch(/Add a resistor/)
  })
  it('spots a backwards LED', () => {
    const parts = [wire('uno:D13', 'a2'), res('c2', 'c6'), led('e7', 'e6'), wire('a7', 'top-:5'), wire('uno:GND_TOP', 'top-:1')]
    expect(checkBuild(parts, BLINK_BUILD).messages[0]).toMatch(/wrong way round/)
  })
  it('spots a resistor in one column', () => {
    const parts = [wire('uno:D13', 'a2'), res('b2', 'd2'), led('e6', 'e7'), wire('a7', 'uno:GND')]
    expect(checkBuild(parts, BLINK_BUILD).messages[0]).toMatch(/same breadboard column/)
  })
  it('spots the wrong pin', () => {
    const parts = [wire('uno:D12', 'a2'), res('c2', 'c6'), led('e6', 'e7'), wire('a7', 'uno:GND')]
    const text = checkBuild(parts, BLINK_BUILD).messages.join(' ')
    expect(text).toMatch(/Pin 13 should connect/)
    expect(text).toMatch(/Pin 12 is connected/)
  })
  it('spots a missing ground', () => {
    const parts = [wire('uno:D13', 'a2'), res('c2', 'c6'), led('e6', 'e7'), wire('a7', 'top-:5')]
    expect(checkBuild(parts, BLINK_BUILD).messages.join(' ')).toMatch(/short leg .* should connect to GND|GND/)
  })
  it('spots the wrong resistor value', () => {
    const parts = [wire('uno:D13', 'a2'), res('c2', 'c6', 10000), led('e6', 'e7'), wire('a7', 'uno:GND')]
    expect(checkBuild(parts, BLINK_BUILD).messages[0]).toMatch(/220 Ω/)
  })
  it('checks the button circuit', () => {
    const btn: Placed = { id: 'b', kind: 'button', legs: expandLegs('button', 'e14')! }
    const parts = [...blink(), btn, wire('uno:D2', 'a14'), wire('a16', 'top-:12')]
    const r = checkBuild(parts, BUTTON_BUILD)
    expect(r.messages).toEqual([])
    expect(r.ok).toBe(true)
  })
  it('checks traffic light colours', () => {
    const chainAt = (pin: number, col: number, color: Placed['color']) => [wire(`uno:D${pin}`, `a${col}`), res(`c${col}`, `c${col + 4}`), led(`e${col + 4}`, `e${col + 5}`, color), wire(`a${col + 5}`, 'top-:20')]
    const good = [...chainAt(12, 2, 'red'), ...chainAt(11, 9, 'yellow'), ...chainAt(10, 16, 'green'), wire('uno:GND_TOP', 'top-:1')]
    expect(checkBuild(good, TRAFFIC_BUILD).ok).toBe(true)
    const swapped = [...chainAt(12, 2, 'green'), ...chainAt(11, 9, 'yellow'), ...chainAt(10, 16, 'red'), wire('uno:GND_TOP', 'top-:1')]
    expect(checkBuild(swapped, TRAFFIC_BUILD).messages.join(' ')).toMatch(/pin 12 should be red/)
  })
  it('checks the transistor switch', () => {
    const q: Placed = { id: 'q', kind: 'npn', legs: expandLegs('npn', 'c20')! } // E c20, B c21, C c22
    const parts = [q, wire('uno:D9', 'a10'), res('b10', 'b21', 1000), wire('a20', 'uno:GND'), wire('uno:5V', 'top+:1'), res('top+:10', 'g12'), led('h12', 'h13'), wire('j13', 'e22')]
    const r = checkBuild(parts, TRANSISTOR_BUILD)
    expect(r.messages).toEqual([])
    expect(r.ok).toBe(true)
    // base resistor and LED resistor swapped
    const swapped = parts.map((x) => (x.kind === 'resistor' ? { ...x, ohms: x.ohms === 1000 ? 220 : 1000 } : x))
    expect(checkBuild(swapped, TRANSISTOR_BUILD).messages[0]).toMatch(/base resistor should be 1 kΩ/)
  })
})

describe('sensor builds', () => {
  it('checks the night light divider and spots it upside down', async () => {
    const { NIGHT_BUILD } = await import('../content/builds')
    const ledSide = [wire('uno:D9', 'a2'), res('c2', 'c6'), led('e6', 'e7'), wire('a7', 'uno:GND_TOP')]
    const ldr: Placed = { id: 'ldr', kind: 'ldr', legs: ['g10', 'g11'] }
    const good = [...ledSide, ldr, wire('uno:5V', 'j10'), res('h11', 'h15', 10000), wire('j15', 'uno:GND'), wire('i11', 'uno:A0')]
    expect(checkBuild(good, NIGHT_BUILD).messages).toEqual([])
    const flipped = [...ledSide, ldr, wire('uno:GND', 'j10'), res('h11', 'h15', 10000), wire('j15', 'uno:5V'), wire('i11', 'uno:A0')]
    const r = checkBuild(flipped, NIGHT_BUILD)
    expect(r.ok).toBe(false)
  })
  it('checks the thermometer legs', async () => {
    const { THERMO_BUILD } = await import('../content/builds')
    const t: Placed = { id: 't', kind: 'tmp36', legs: expandLegs('tmp36', 'f20')! }
    const base = [wire('uno:D13', 'a2'), res('c2', 'c6'), led('e6', 'e7'), wire('a7', 'uno:GND_TOP'), t]
    expect(checkBuild([...base, wire('j20', 'uno:5V'), wire('j21', 'uno:A0'), wire('j22', 'uno:GND')], THERMO_BUILD).ok).toBe(true)
    const wrong = checkBuild([...base, wire('j22', 'uno:5V'), wire('j21', 'uno:A0'), wire('j20', 'uno:GND')], THERMO_BUILD)
    expect(wrong.messages.join(' ')).toMatch(/TMP36/)
  })
})

describe('I2C builds', () => {
  it('checks the weather station, with SDA/SCL pins counting as A4/A5', async () => {
    const { WEATHER_BUILD } = await import('../content/builds')
    const lcd: Placed = { id: 'lcd', kind: 'lcd', legs: expandLegs('lcd', 'j10')! }
    const bme: Placed = { id: 'bme', kind: 'bme280', legs: expandLegs('bme280', 'f20')! }
    const power = [wire('uno:5V', 'bottom+:1'), wire('uno:GND', 'bottom-:2'), wire('i10', 'bottom-:8'), wire('i11', 'bottom+:9'), wire('j20', 'bottom+:16'), wire('j21', 'bottom-:17')]
    const bus = [wire('uno:A4', 'g12'), wire('uno:A5', 'g13'), wire('h12', 'h23'), wire('i13', 'i22')]
    expect(checkBuild([lcd, bme, ...power, ...bus], WEATHER_BUILD).messages).toEqual([])
    const viaHeader = [wire('uno:SDA', 'g12'), wire('uno:SCL', 'g13'), wire('h12', 'h23'), wire('i13', 'i22')]
    expect(checkBuild([lcd, bme, ...power, ...viaHeader], WEATHER_BUILD).ok).toBe(true)
    const swapped = [wire('uno:A4', 'g13'), wire('uno:A5', 'g12'), wire('h12', 'h23'), wire('i13', 'i22')]
    const r = checkBuild([lcd, bme, ...power, ...swapped], WEATHER_BUILD)
    expect(r.ok).toBe(false)
    expect(r.messages.join(' ')).toMatch(/SDA/)
  })
})
