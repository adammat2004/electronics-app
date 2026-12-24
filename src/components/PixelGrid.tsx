/** A small grey picture drawn as squares, dark for low values and light for high. */
export default function PixelGrid({ pixels, size, label }: { pixels: number[]; size: number; label: string }) {
  return <svg className="pixel-grid" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
    {pixels.map((v, i) => {
      const c = Math.round(20 + 225 * Math.max(0, Math.min(1, v)))
      return <rect key={i} x={i % size} y={Math.floor(i / size)} width="1.02" height="1.02" fill={`rgb(${c},${c},${Math.min(255, c + 8)})`} />
    })}
  </svg>
}
