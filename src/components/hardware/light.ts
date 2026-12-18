export function describeLight(b: number) {
  return b >= 0.95 ? 'lit' : b > 0.02 ? `lit at ${Math.round(b * 100)}% brightness` : 'off'
}
