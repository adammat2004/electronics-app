export const ohmsText = (r: number) => r >= 1000 ? `${Number((r / 1000).toFixed(2))} kΩ` : `${Number(r.toFixed(1))} Ω`
export const ohmsOptions = (values: number[]) => values.map(r => [r, ohmsText(r)] as const)
