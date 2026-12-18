import type { Placed } from '../sim/build'
import type { Drive, MeterReading, MeterSettings } from '../sim/meter'

interface MeterProps {
  parts: Placed[]
  probe: string | null
  selected?: Placed
  reading: MeterReading
  settings: MeterSettings
  change: (s: MeterSettings) => void
}

export default function Meter({ parts, probe, selected, reading, settings, change }: MeterProps) {
  const connected = new Set(parts.flatMap(p => p.legs))
  const pins = [...connected].filter(p => /^uno:D\d+$/.test(p)).map(p => p.slice(4)).sort((a,b) => Number(a.slice(1)) - Number(b.slice(1)))
  const point = probe ?? selected?.legs[0] ?? (connected.has('uno:A0') ? 'uno:A0' : parts.find(p => p.kind === 'led')?.legs[0] ?? 'uno:5V')
  const volts = reading.voltage(point)
  const current = selected && reading.currents.get(selected.id)
  const has = (kind: Placed['kind']) => parts.some(x => x.kind === kind)

  return <section className="dc-meter" aria-label="DC meter">
    <div className="meter-readings" aria-live="polite">
      {reading.warning ? <p role="alert">{reading.warning}</p> : <>
        <div><span>Probe · {point.replace('uno:', '')}</span><strong>{volts === null ? 'Floating' : volts.toFixed(2) + ' V'}</strong></div>
        <div><span>Total current</span><strong>{reading.total.toFixed(2)} mA</strong></div>
        {current !== undefined && selected?.kind !== 'pot' && <div><span>Selected part</span><strong>{Math.abs(current).toFixed(2)} mA</strong></div>}
      </>}
    </div>
    <div className="meter-settings">
      {pins.map(pin => <label key={pin}>{pin}
        <select value={settings.pins?.[pin] ?? 'Open'} onChange={e => change({ ...settings, pins: { ...settings.pins, [pin]: e.target.value as Drive } })}>
          <option value="Open">Input</option><option>LOW</option><option>HIGH</option>
        </select>
      </label>)}
      {has('button') && <label><input type="checkbox" checked={!!settings.pressed} onChange={e => change({ ...settings, pressed: e.target.checked })} />Press {parts.filter(p => p.kind === 'button').length > 1 ? 'all buttons' : 'button'}</label>}
      {has('pot') && <label>Dial <input type="range" min={0} max={100} value={(settings.pot ?? .5) * 100} onChange={e => change({ ...settings, pot: Number(e.target.value) / 100 })} /></label>}
      {has('ldr') && <label>Light <input type="range" min={0} max={100} value={(settings.light ?? .5) * 100} onChange={e => change({ ...settings, light: Number(e.target.value) / 100 })} /></label>}
      <details>
        <summary>How to measure</summary>
        <p>Deselect the placement tool, then tap a hole to read voltage relative to GND. A floating point has no defined voltage. Select an LED or resistor to see its current.</p>
        <p>This DC model uses ideal supplies, 10 kΩ dials, fixed diode drops and a small slope resistance. Digital inputs float until driven. Try LOW for 0 V or HIGH for 5 V. Motor, transistor and digital sensor circuits use the guided projects.</p>
        <p>These are estimates for learning. Check actual component ratings and the <a href="https://docs.arduino.cc/static/c57a658e0f7afad334f6f73e82dfd83d/A000066-full-pinout.pdf" target="_blank" rel="noreferrer">Uno R3 pinout</a> before building.</p>
      </details>
    </div>
  </section>
}
