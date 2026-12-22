/** A small two-layer circuit board: pads, tracks, connections and design-rule checks. Distances in mm. */

export const PITCH_MM = 2.54
export const COLS = 17
export const ROWS = 10
export const CLEARANCE = .2
export const PAD_R = .85
const VIA_R = .6

export type Layer = 'top' | 'bottom'
export type NetName = 'VIN' | 'GND' | 'LED' | 'GATE' | 'MOTOR'
export interface Pad { id: string; name: string; net: NetName; at: Pt }
export type Pt = [col: number, row: number]
export interface Track { net: NetName; layer: Layer; width: number; pts: Pt[] }

/** A 12 V motor switch: power in, a power light, a MOSFET and a header from the microcontroller. */
export const PADS: Pad[] = [
  { id: 'J1.1', name: 'Power in +', net: 'VIN', at: [1, 2] },
  { id: 'J1.2', name: 'Power in −', net: 'GND', at: [1, 4] },
  { id: 'R1.1', name: 'R1 left', net: 'VIN', at: [5, 1] },
  { id: 'R1.2', name: 'R1 right', net: 'LED', at: [9, 1] },
  { id: 'D1.A', name: 'LED +', net: 'LED', at: [9, 4] },
  { id: 'D1.K', name: 'LED −', net: 'GND', at: [11, 4] },
  { id: 'Q1.G', name: 'MOSFET gate', net: 'GATE', at: [12, 8] },
  { id: 'Q1.D', name: 'MOSFET drain', net: 'MOTOR', at: [13, 8] },
  { id: 'Q1.S', name: 'MOSFET source', net: 'GND', at: [14, 8] },
  { id: 'J2.1', name: 'Motor +', net: 'VIN', at: [15, 2] },
  { id: 'J2.2', name: 'Motor −', net: 'MOTOR', at: [15, 4] },
  { id: 'J3.1', name: 'Signal in', net: 'GATE', at: [12, 0] },
  { id: 'J3.2', name: 'Signal GND', net: 'GND', at: [11, 0] },
]
export const padAt = ([c, r]: Pt) => PADS.find(p => p.at[0] === c && p.at[1] === r)

/** The corner of a track that runs straight, then at 45 degrees, as board design programs draw it. */
export function bend([x0, y0]: Pt, [x1, y1]: Pt): Pt[] {
  const dx = x1 - x0, dy = y1 - y0
  if (!dx || !dy || Math.abs(dx) === Math.abs(dy)) return [[x1, y1]]
  const diagonal = Math.min(Math.abs(dx), Math.abs(dy))
  const corner: Pt = [x1 - Math.sign(dx) * diagonal, y1 - Math.sign(dy) * diagonal]
  return [corner, [x1, y1]]
}

type Seg = [Pt, Pt]
const segments = (t: Track): Seg[] => t.pts.slice(1).map((p, i) => [t.pts[i], p])

function pointToSeg([px, py]: Pt, [[ax, ay], [bx, by]]: Seg) {
  const dx = bx - ax, dy = by - ay
  const len = dx * dx + dy * dy
  const k = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0
  return Math.hypot(px - ax - k * dx, py - ay - k * dy)
}
function cross(a: Seg, b: Seg) {
  const side = ([p, q]: Seg, r: Pt) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
  return side(a, b[0]) * side(a, b[1]) < 0 && side(b, a[0]) * side(b, a[1]) < 0
}
const segToSeg = (a: Seg, b: Seg) => cross(a, b) ? 0 : Math.min(pointToSeg(a[0], b), pointToSeg(a[1], b), pointToSeg(b[0], a), pointToSeg(b[1], a))

/** Points where tracks of one net change layer. Pads go through the board, so they need no via. */
export function vias(tracks: Track[]) {
  const found: { net: NetName; at: Pt }[] = []
  for (const a of tracks) for (const b of tracks) {
    if (a.net !== b.net || a.layer !== 'top' || b.layer !== 'bottom') continue
    for (const p of a.pts) for (const q of b.pts)
      if (p[0] === q[0] && p[1] === q[1] && !padAt(p) && !found.some(v => v.at[0] === p[0] && v.at[1] === p[1])) found.push({ net: a.net, at: p })
  }
  return found
}

export interface Fault { text: string; at: Pt }

/** Tracks and pads of different nets that touch or come closer than the clearance. */
export function clashes(tracks: Track[]): Fault[] {
  const faults: Fault[] = []
  const gap = (centres: number, a: number, b: number) => centres * PITCH_MM - a - b
  const holes = [...PADS.map(p => ({ net: p.net, at: p.at, r: PAD_R, name: p.name })), ...vias(tracks).map(v => ({ ...v, r: VIA_R, name: `${v.net} via` }))]
  tracks.forEach((t, i) => {
    for (const s of segments(t)) {
      for (const h of holes)
        if (h.net !== t.net && gap(pointToSeg(h.at, s), t.width / 2, h.r) < CLEARANCE) faults.push({ text: `The ${t.net} track is too close to ${h.name} (${h.net}).`, at: h.at })
      for (const u of tracks.slice(i + 1)) if (u.net !== t.net && u.layer === t.layer)
        for (const w of segments(u)) if (gap(segToSeg(s, w), t.width / 2, u.width / 2) < CLEARANCE)
          faults.push({ text: `The ${t.net} and ${u.net} tracks touch on the ${t.layer} layer.`, at: [(s[0][0] + s[1][0] + w[0][0] + w[1][0]) / 4, (s[0][1] + s[1][1] + w[0][1] + w[1][1]) / 4] })
    }
  })
  return faults.filter((f, i) => faults.findIndex(g => g.text === f.text) === i)
}

/** Groups of pads of one net that copper joins. One group means that the net is finished. */
export function islands(net: NetName, tracks: Track[], pour = false): Pad[][] {
  const pads = PADS.filter(p => p.net === net)
  if (net === 'GND' && pour) return [pads]
  const own = tracks.filter(t => t.net === net)
  const group = [...pads.map((_, i) => i), ...own.map((_, i) => pads.length + i)]
  const join = (a: number, b: number) => {
    const from = group[a], to = group[b]
    group.forEach((g, i) => { if (g === from) group[i] = to })
  }
  const on = (p: Pt, t: Track) => segments(t).some(s => pointToSeg(p, s) < .01)
  own.forEach((t, i) => {
    pads.forEach((p, k) => { if (on(p.at, t)) join(k, pads.length + i) })
    own.slice(i + 1).forEach((u, k) => {
      const meet = t.layer === u.layer
        ? t.pts.some(p => on(p, u)) || u.pts.some(p => on(p, t))
        : t.pts.some(p => u.pts.some(q => p[0] === q[0] && p[1] === q[1]))
      if (meet) join(pads.length + i, pads.length + i + 1 + k)
    })
  })
  const out = new Map<number, Pad[]>()
  pads.forEach((p, i) => out.set(group[i], [...out.get(group[i]) ?? [], p]))
  return [...out.values()]
}

export const connected = (net: NetName, tracks: Track[], pour = false) => islands(net, tracks, pour).length === 1

// ---------- Track width (IPC-2221, 1 oz copper) ----------

const MIL2_PER_MM = 1.378 * 39.37 // thickness of 1 oz copper in mil × mils per mm

/** How far above the air a track of `mm` width warms up while carrying `amps`. */
export function trackRise(amps: number, mm: number, inner = false) {
  const k = inner ? .024 : .048
  return (amps / (k * (mm * MIL2_PER_MM) ** .725)) ** (1 / .44)
}
export function trackWidth(amps: number, rise: number, inner = false) {
  const k = inner ? .024 : .048
  return (amps / (k * rise ** .44)) ** (1 / .725) / MIL2_PER_MM
}
