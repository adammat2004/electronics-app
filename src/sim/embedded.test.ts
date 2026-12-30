import { expect, test } from 'vitest'
import { arbitrate, averageCurrent, canBits, carMessages, runChip, schedule, uartRead, type Chip, type Job } from './embedded'

test('a receiver reads a byte with a slightly wrong clock but not a very wrong one', () => {
  for (const byte of [0, 72, 85, 255]) for (const ratio of [.97, 1, 1.03]) expect(uartRead(byte, ratio)).toMatchObject({ byte, framed: true })
  expect(uartRead(85, 1.1)).toMatchObject({ framed: false })
  expect(uartRead(85, 1.1).byte).not.toBe(85)
})

test('average current is dominated by whichever part is on longest', () => {
  expect(averageCurrent(40, .5, 600, .01)).toBeCloseTo(.0433, 3)
  expect(averageCurrent(40, 4, 600, 40)).toBeCloseTo(40)
})

const oven = (o: { p?: number[]; screen?: number; draw?: number; card?: boolean } = {}): Job[] => {
  const { p = [4, 3, 2, 1], screen = 200, draw = 90, card = false } = o
  return [
    { name: 'Safety', every: 50, run: 2, deadline: 10, priority: p[0] },
    { name: 'Heater', every: 100, run: 15, deadline: 50, priority: p[1], bus: card ? 5 : 0 },
    { name: 'Screen', every: screen, run: draw, deadline: 200, priority: p[2] },
    { name: 'Logger', every: 1000, run: 60, deadline: 1000, priority: p[3], offset: 85, bus: card ? 25 : 0 },
  ]
}
const late = (r: ReturnType<typeof schedule>) => r.jobs.filter(j => j.late).map(j => j.name)

test('priorities, overload and priority inversion in the oven', () => {
  expect(late(schedule(oven(), 'loop', 4000))).toContain('Safety')
  expect(late(schedule(oven({ p: [4, 1, 3, 2] }), 'tasks', 4000))).toEqual(['Heater'])
  expect(late(schedule(oven(), 'tasks', 4000))).toEqual([])
  expect(late(schedule(oven({ screen: 100 }), 'tasks', 4000))).toContain('Logger')
  const card = oven({ screen: 100, draw: 30, card: true })
  expect(late(schedule(card, 'tasks', 4000, false))).toEqual(['Heater'])
  expect(late(schedule(card, 'tasks', 4000, true))).toEqual([])
})

test('the scheduler never runs two jobs at once and never loses time', () => {
  const r = schedule(oven(), 'tasks', 1000)
  const used = Array<number>(1000).fill(0)
  for (const j of r.jobs) for (const b of j.blocks) for (let t = b.from; t < b.to; t++) used[t]++
  expect(Math.max(...used)).toBe(1)
  expect(used.filter(Boolean).length).toBeCloseTo(r.load * 1000, -2)
})

test('the traffic light chip counts, waits for the button and remembers a tap', () => {
  const chip: Chip = {
    s1: [0, 1, 1, 0, 0, 1, 1, 0], s0: [1, 0, 0, 0, 1, 0, 1, 0],
    red: [1, 0, 0, 0], green: [0, 1, 1, 0], amber: [0, 0, 0, 1],
    memory: [0, 0, 1, 0, 1, 1, 1, 1],
  }
  const states = (o: Parameters<typeof runChip>[2]) => runChip(chip, 12, o).map(x => x.state)
  expect(states({ button: false, remember: false, pressed: () => false })).toEqual([0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3])
  expect(states({ button: true, remember: false, pressed: t => t === 1 })).not.toContain(3)
  expect(states({ button: true, remember: true, pressed: t => t === 1 })).toEqual([0, 1, 2, 3, 0, 1, 2, 2, 2, 2, 2, 2])
})

test('the lowest CAN ID wins and equal IDs clash', () => {
  expect(arbitrate([0x3d8, 0x1a0, 0x224])).toMatchObject({ winners: [1] })
  expect(arbitrate([0x3d8, 0x1a0, 0x0a4]).bus.reduce((n, b) => n * 2 + b, 0)).toBe(0x0a4)
  expect(arbitrate([null, 0x1a0, 0x1a0]).winners).toEqual([1, 2])
  expect(canBits(8)).toBe(122)
})

test('the speed message carries km/h times 100 in bytes 2 and 3', () => {
  const car = { speed: 85, revs: 2000, brake: false, door: false, lights: false }
  const { bytes } = carMessages(car, 9)[2]
  expect(bytes[2] * 256 + bytes[3]).toBe(8500)
  expect(carMessages({ ...car, brake: true }, 9)[0].bytes[0] ^ carMessages(car, 9)[0].bytes[0]).toBe(1)
})
