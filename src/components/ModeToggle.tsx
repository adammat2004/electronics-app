import { Cpu, Monitor } from 'lucide-react'
import { useProgress } from '../state/progress'

export default function ModeToggle({ label = 'Learning mode', small = false }: { label?: string; small?: boolean }) {
  const [p, update] = useProgress()
  return (
    <div role="group" aria-label={label} className={`segmented mode-switch${small ? ' small' : ''}`}>
      <button type="button" aria-pressed={p.mode === 'sim'} title="Practice in your browser without a kit" onClick={() => update(s => ({ ...s, mode: 'sim' }))}>
        <Monitor size={small ? 15 : 17} />Simulate
      </button>
      <button type="button" aria-pressed={p.mode === 'build'} title="Follow along with physical parts and wiring instructions" onClick={() => update(s => ({ ...s, mode: 'build' }))}>
        <Cpu size={small ? 15 : 17} />Build for real
      </button>
    </div>
  )
}
