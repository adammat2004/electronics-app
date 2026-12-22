import { useState, type KeyboardEvent } from 'react'
import Lab, { type Experiment } from './Lab'
import { useExperiment } from './useExperiment'
import { Metrics, Pick } from '../components/LessonKit'
import { COLS, PADS, ROWS, bend, clashes, connected, islands, padAt, trackRise, vias, type Layer, type NetName, type Pt, type Track } from '../sim/pcb'

interface Board { tracks: Track[]; layer: Layer; width: number; pour: boolean }
const INITIAL: Board = { tracks: [], layer: 'top', width: .25, pour: false }
const NETS: NetName[] = ['VIN', 'LED', 'GATE', 'MOTOR', 'GND']
const COPPER: Record<Layer, string> = { top: '#ff6b5e', bottom: '#58a8ff' }
const S = 30, PAD = 28 // pixels per grid step, margin
const at = ([c, r]: Pt) => [PAD + c * S, PAD + 22 + r * S] as const
const same = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1]
/** The outlines printed on the board: label, then column and row of two corners. */
const PARTS: [string, number, number, number, number][] = [
  ['J1 power', .4, 1.4, 1.6, 4.6], ['R1', 5.7, .7, 8.3, 1.3], ['D1', 8.4, 3.4, 11.6, 4.6], ['Q1', 11.4, 7.4, 14.6, 8.6], ['J2 motor', 14.4, 1.4, 15.6, 4.6], ['J3', 10.4, -.6, 12.6, .6],
]

export default function CircuitBoard() {
  const [s, change, reset] = useExperiment('circuit-board', INITIAL)
  const [draft, setDraft] = useState<{ net: NetName; pts: Pt[] } | null>(null)
  const [cursor, setCursor] = useState<Pt>([1, 2])
  const [note, setNote] = useState('Click a pad to start a track.')
  const faults = clashes(s.tracks)
  const done = NETS.filter(n => connected(n, s.tracks, s.pour))
  const heavy = s.tracks.filter(t => t.net === 'VIN' || t.net === 'MOTOR')
  const thin = heavy.length ? Math.min(...heavy.map(t => t.width)) : s.width
  const rise = trackRise(3, thin)

  const commit = (pts: Pt[], net: NetName, message: string) => {
    if (pts.length > 1) change({ tracks: [...s.tracks, { net, layer: s.layer, width: s.width, pts }] })
    setDraft(null)
    setNote(message)
  }
  /** The net of a pad, via or track corner at this point. */
  const netAt = (p: Pt): NetName | undefined => padAt(p)?.net ?? s.tracks.find(t => t.pts.some(q => same(p, q)))?.net
  const click = (p: Pt) => {
    setCursor(p)
    const pad = padAt(p)
    const net = netAt(p)
    if (!draft) {
      if (!net) return setNote('Start on a pad, or on the corner of a track.')
      setDraft({ net, pts: [p] })
      return setNote(`Routing ${net}${pad ? ` from ${pad.name}` : ''} on the ${s.layer} layer. Click to add corners. Finish on another ${net} pad.`)
    }
    const last = draft.pts.at(-1)!
    if (same(last, p)) return commit(draft.pts, draft.net, draft.pts.length > 1 ? 'Track ended here.' : 'Cancelled. Click a pad to start a track.')
    if (pad && pad.net !== draft.net) return setNote(`${pad.name} belongs to ${pad.net}. Joining it to ${draft.net} would be a short circuit.`)
    const pts = [...draft.pts, ...bend(last, p)]
    if (net === draft.net) return commit(pts, draft.net, `${draft.net} joined${pad ? ` to ${pad.name}` : ''}.`)
    setDraft({ ...draft, pts })
    setNote(`${draft.net}: corner added. Finish on a ${draft.net} pad, or click the same point again to stop.`)
  }
  const setLayer = (layer: Layer) => {
    if (draft && draft.pts.length > 1 && layer !== s.layer) {
      // Changing layer in the middle of a track drops a via and carries on below.
      change({ layer, tracks: [...s.tracks, { net: draft.net, layer: s.layer, width: s.width, pts: draft.pts }] })
      setDraft({ net: draft.net, pts: [draft.pts.at(-1)!] })
      setNote(`Via added. ${draft.net} carries on along the ${layer} layer.`)
    } else change({ layer })
  }
  const setWidth = (width: number) => {
    // Without a track in hand, the new width also applies to the nets that carry the motor current.
    change({ width, tracks: draft ? s.tracks : s.tracks.map(t => t.net === 'VIN' || t.net === 'MOTOR' ? { ...t, width } : t) })
  }
  const undo = () => {
    if (draft) { setDraft(null); return setNote('Cancelled. Click a pad to start a track.') }
    change({ tracks: s.tracks.slice(0, -1) })
    setNote('Last track removed.')
  }
  const keys = (e: KeyboardEvent) => {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (move) setCursor([Math.max(0, Math.min(COLS - 1, cursor[0] + move[0])), Math.max(0, Math.min(ROWS - 1, cursor[1] + move[1]))])
    else if (e.key === 'Enter' || e.key === ' ') click(cursor)
    else if (e.key === 'Escape' && draft) undo()
    else return
    e.preventDefault()
  }

  const separate = (net: NetName) => `${net} isn’t finished: ${islands(net, s.tracks, s.pour).map(g => g[0].name).join(' and ')} aren’t joined.`
  const joined = (net: NetName, a: string, b: string) => islands(net, s.tracks, s.pour).some(g => g.some(p => p.id === a) && g.some(p => p.id === b))
  const check = (...nets: NetName[]) => faults.length ? `Design rule check: ${faults[0].text}` : nets.map(n => connected(n, s.tracks, s.pour) ? null : separate(n)).find(Boolean) ?? null
  const steps: Experiment[] = [
    {
      title: 'Draw your first track',
      body: 'This board switches a 12 V motor from a small signal. The parts are placed, and thin grey lines show which pads belong together. Copper tracks replace the jumper wires. Pads that belong together are called a net.',
      task: 'Join Power in + to the left end of R1. Both are on the VIN net.',
      hint: 'Click the pad at J1 marked VIN, then click the left pad of R1. The track bends at 45° by itself.',
      error: faults.length ? `Design rule check: ${faults[0].text}` : !joined('VIN', 'J1.1', 'R1.1') ? 'Those two pads aren’t joined yet.' : null,
      success: 'The grey line has gone, because that connection now exists in copper.',
    },
    {
      title: 'Find a way through',
      body: 'Tracks of different nets must never touch on the same layer. The program checks the gaps for you. This is the design rule check, or DRC.',
      task: 'Finish LED (R1 to D1), then take VIN on to Motor +. Use only the top layer.',
      hint: 'VIN can go over the top of R1: click column by column along the top edge, go down between R1 and J3, then across to J2.',
      error: s.tracks.some(t => t.layer === 'bottom') ? 'Use only the top layer for now. Undo the blue track.' : check('LED', 'VIN'),
      success: 'Routing is a puzzle, and the order you do it in matters.',
    },
    {
      title: 'Go underneath',
      body: 'The signal has to get from J3 to the MOSFET’s gate, but VIN is in the way. A two-layer board has copper on the bottom too. Pads go right through, so a track can start on either side. Anywhere else, a plated hole called a via joins the layers.',
      task: 'Join the two GATE pads without touching VIN.',
      hint: 'Set Layer to Bottom, then click the GATE pad at J3 and the GATE pad at Q1.',
      error: check('VIN', 'LED', 'GATE'),
      success: 'The two tracks cross without touching: one on top, one underneath, with 1.6 mm of board between them.',
    },
    {
      title: 'Make room for the current',
      body: 'The motor draws 3 A. A thin track has more resistance, so it heats up. A common target is no more than 10 °C above the air. VIN and MOTOR both carry the full 3 A.',
      task: 'Route MOTOR on the top layer, then choose a track width that keeps it below 10 °C, with no rule errors.',
      hint: 'Use 2 mm. If the wide VIN track now touches something, remove it and give it more space, with square corners round the pads.',
      error: !connected('MOTOR', s.tracks) ? separate('MOTOR') : rise >= 10 ? `At ${thin} mm the track warms up by ${rise > 300 ? 'over 300' : rise.toFixed(0)} °C. Go wider.` : check('VIN', 'LED', 'GATE', 'MOTOR'),
      success: 'About 1.4 mm is enough for 3 A in ordinary 35 µm copper, so 2 mm leaves a margin. The GATE track carries almost nothing and stays thin.',
    },
    {
      title: 'Fill it with ground',
      body: 'Almost every part needs ground. Instead of drawing each track, fill the empty part of the bottom layer with copper and join it all to GND. It’s easy to route, has very little resistance and picks up less noise.',
      task: 'Turn on the ground fill and pass the whole check: five nets joined, no errors.',
      hint: 'Tick Ground fill. If a net is missing, its grey line is still showing.',
      error: !s.pour ? 'Turn on the ground fill.' : rise >= 10 ? 'Keep VIN and MOTOR at 2 mm.' : check(...NETS),
      success: 'The board passes. A factory would take this as a set of Gerber files, one for each layer, and post you finished boards.',
    },
  ]
  const hidden = done.length === NETS.length && !faults.length
  return <Lab id="circuit-board" steps={steps} reset={() => { reset(); setDraft(null); setNote('Click a pad to start a track.') }} hardware={<>
    <p>Do the same job in KiCad, a free program that professionals use, and order real boards from a factory.</p>
    <ol>
      <li>Install <a href="https://www.kicad.org/" target="_blank" rel="noreferrer">KiCad</a> and draw the schematic: a 2-pin power terminal, a 1 kΩ resistor and LED, a logic-level MOSFET such as an IRLZ44N, a motor terminal and a 2-pin signal header.</li>
      <li>Add two parts this puzzle leaves out: a flyback diode across the motor terminals, stripe to +, and a 10 kΩ resistor from GATE to GND, so the motor stays off while the Arduino starts.</li>
      <li>Give every part a footprint, then place and route the board as you did here. The X key starts a track and V drops a via.</li>
      <li>Run the design rule checker until it finds nothing. Print the board at 100% on paper and lay your real parts on it to check that they fit.</li>
      <li>Export Gerber and drill files, open them in the Gerber viewer for a last look, then upload them to a board maker.</li>
    </ol>
    <p>Solder the shortest parts first. Before you connect power, use a multimeter to check for a short between + and −.</p>
  </>}>
    <svg className="lab-diagram wide-text pcb" viewBox={`0 0 ${PAD * 2 + (COLS - 1) * S} ${PAD * 2 + 22 + (ROWS - 1) * S}`} role="application" tabIndex={0} onKeyDown={keys}
      aria-label={`Circuit board. Arrow keys move the cursor and Enter clicks. Cursor at column ${cursor[0]}, row ${cursor[1]}${padAt(cursor) ? `, ${padAt(cursor)!.name}, net ${padAt(cursor)!.net}` : ''}.`}>
      <rect x="4" y="4" width={PAD * 2 + (COLS - 1) * S - 8} height={PAD * 2 + 22 + (ROWS - 1) * S - 8} rx="12" fill="#0d4f3a" />
      {s.pour && <rect x="14" y="14" width={PAD * 2 + (COLS - 1) * S - 28} height={PAD * 2 + 22 + (ROWS - 1) * S - 28} rx="6" fill="#2a6fae" opacity=".55" />}
      {Array.from({ length: COLS * ROWS }, (_, i) => { const [x, y] = at([i % COLS, Math.floor(i / COLS)]); return <circle key={i} cx={x} cy={y} r="1.5" fill="#6fae95" /> })}
      {PARTS.map(([name, a, b, c, d]) => { const [x, y] = at([a, b]), [x2, y2] = at([c, d]); return <g key={name}><rect x={x} y={y} width={x2 - x} height={y2 - y} rx="4" fill="none" stroke="#e8efe9" strokeWidth="1.6" /></g> })}
      {!hidden && NETS.flatMap(net => { const g = islands(net, s.tracks, s.pour); return g.slice(1).map((group, i) => { const [x, y] = at(g[i][0].at), [x2, y2] = at(group[0].at); return <path key={net + i} d={`M${x} ${y}L${x2} ${y2}`} stroke="#c6d4cd" strokeWidth="1.4" strokeDasharray="5 4" opacity=".75" /> }) })}
      {(['bottom', 'top'] as const).map(layer => <g key={layer} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={layer === s.layer ? 1 : .72}>
        {s.tracks.filter(t => t.layer === layer).map((t, i) => <g key={i}>
          {layer === 'bottom' && s.pour && <path d={`M${t.pts.map(p => at(p).join(' ')).join('L')}`} stroke="#0d4f3a" strokeWidth={t.width / 2.54 * S + 7} />}
          <path d={`M${t.pts.map(p => at(p).join(' ')).join('L')}`} stroke={COPPER[layer]} strokeWidth={Math.max(3, t.width / 2.54 * S)} />
        </g>)}
      </g>)}
      {draft && <path d={`M${draft.pts.map(p => at(p).join(' ')).join('L')}${draft.pts.length === 1 ? 'l0 .1' : ''}`} fill="none" stroke="#ffd166" strokeWidth={Math.max(4, s.width / 2.54 * S)} strokeLinecap="round" strokeLinejoin="round" />}
      {vias(s.tracks).map(v => { const [x, y] = at(v.at); return <g key={v.at.join()}><circle cx={x} cy={y} r="7" fill="#e3bb4f" /><circle cx={x} cy={y} r="3.2" fill="#0a2d22" /></g> })}
      {PADS.map(p => { const [x, y] = at(p.at); return <g key={p.id}><title>{p.name}: {p.net}</title><circle cx={x} cy={y} r="10" fill="#e3bb4f" /><circle cx={x} cy={y} r="4.2" fill="#0a2d22" />
        <text x={x} y={p.at[1] === 0 || p.id.startsWith('Q1') && p.id !== 'Q1.G' ? y - 14 : y + 23} textAnchor={p.id === 'Q1.S' ? 'start' : 'middle'} className="pcb-net">{p.net}</text></g> })}
      {PARTS.map(([name, a, b, , d]) => { const [x, y] = at([a, name === 'J1 power' || name === 'J2 motor' || name === 'R1' ? b : d]); return <text key={name} x={name === 'J2 motor' ? x - 12 : name === 'J3' ? x - 6 : x} y={name === 'R1' ? y + 14 : name.startsWith('J1') || name.startsWith('J2') ? y - 8 : name === 'J3' ? y - 24 : y + (name === 'Q1' ? 16 : 26)} textAnchor={name === 'J3' ? 'end' : 'start'} dx={name === 'R1' ? 28 : 0} className="pcb-part">{name}</text> })}
      {faults.map(f => { const [x, y] = at(f.at); return <circle key={f.text} cx={x} cy={y} r="16" fill="none" stroke="#fff200" strokeWidth="3" /> })}
      <circle cx={at(cursor)[0]} cy={at(cursor)[1]} r="13" fill="none" stroke="white" strokeWidth="1.8" className="pcb-cursor" />
      {Array.from({ length: COLS * ROWS }, (_, i) => { const p: Pt = [i % COLS, Math.floor(i / COLS)]; const [x, y] = at(p); return <rect key={i} data-at={p.join()} x={x - S / 2} y={y - S / 2} width={S} height={S} fill="transparent" style={{ cursor: 'crosshair' }} onClick={() => click(p)} /> })}
    </svg>
    <p className="verdict" role="status">{note}</p>
    <div className="lab-controls">
      <Pick label="Layer" value={s.layer} options={[['top', 'Top (red)'], ['bottom', 'Bottom (blue)']] as const} onChange={setLayer} />
      <Pick label="Track width" value={s.width} options={[[.25, '0.25 mm'], [.5, '0.5 mm'], [1, '1 mm'], [2, '2 mm']] as const} onChange={setWidth} />
      <label className="inline"><input type="checkbox" checked={s.pour} onChange={e => change({ pour: e.target.checked })} />Ground fill</label>
      <button type="button" className="btn btn-secondary" onClick={undo} disabled={!draft && !s.tracks.length}>Undo</button>
    </div>
    <Metrics items={[['Nets joined', `${done.length} of ${NETS.length}`, done.length === NETS.length ? 'good' : undefined], ['Rule errors', `${faults.length}`, faults.length ? 'bad' : 'good'], ['Power track at 3 A', rise > 300 ? '+300 °C or more' : `+${rise.toFixed(0)} °C`, rise < 10 ? 'good' : 'bad']]} />
    <p className="lab-note">Changing the width also changes the VIN and MOTOR tracks you’ve already drawn. New tracks on every net use the width you pick, so set it back before you draw a signal.{faults.length > 0 && ` ${faults.map(f => f.text).join(' ')}`}</p>
  </Lab>
}
