/** A lookup table whose answers can be switched between 0 and 1. The first input is the leftmost column. */
export default function Lut({ name, inputs, table, onChange, current }: { name: string; inputs: string[]; table: number[]; onChange: (v: number[]) => void; current?: number }) {
  const bits = (i: number) => inputs.map((_, k) => i >> (inputs.length - 1 - k) & 1)
  return <table className="truth-table lut">
    <caption>{name}</caption>
    <thead><tr>{inputs.map(i => <th key={i}>{i}</th>)}<th>Out</th></tr></thead>
    <tbody>{table.map((v, i) => <tr key={i} className={i === current ? 'current' : undefined}>
      {bits(i).map((b, k) => <td key={k}>{b}</td>)}
      <td><button type="button" aria-pressed={!!v} aria-label={`${name}, ${inputs.map((n, k) => `${n} ${bits(i)[k]}`).join(', ')}`} onClick={() => onChange(table.map((o, k) => k === i ? 1 - o : o))}>{v}</button></td>
    </tr>)}</tbody>
  </table>
}
