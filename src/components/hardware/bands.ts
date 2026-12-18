const BAND: Record<number, string> = { 0: '#1A1A1A', 1: '#7A4A21', 2: '#D3352B', 3: '#F08A24', 4: '#F2D32E', 5: '#3A9A47', 6: '#2E62C9', 7: '#8A4FC2', 8: '#8B8F95', 9: '#F6F6F6' }

/** Colour bands for a resistor value (4-band, 5% gold tolerance). */
export function resistorBands(ohms: number): string[] {
  const exp = Math.max(0, Math.floor(Math.log10(ohms)) - 1)
  const sig = Math.round(ohms / 10 ** exp)
  const d1 = Math.floor(sig / 10)
  const d2 = sig % 10
  return [BAND[d1], BAND[d2], BAND[exp], '#C9A227']
}
