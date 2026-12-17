import { useProgress } from '../state/progress'

export default function ModeToggle({ label = 'Learning mode' }: { label?: string }) {
  const [p, update] = useProgress()
  return (
    <div role="group" aria-label={label} className="segmented">
      <button type="button" aria-pressed={p.mode === 'sim'} onClick={() => update((s) => ({ ...s, mode: 'sim' }))}>
        Simulate
      </button>
      <button type="button" aria-pressed={p.mode === 'build'} onClick={() => update((s) => ({ ...s, mode: 'build' }))}>
        Build for real
      </button>
    </div>
  )
}
