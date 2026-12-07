import { cssVar } from '../styles/cssVar'

/*
  The golden metal of the orb's circuit skin, centre piece and ring layers. A canvas "ink" is either a plain colour or a gradient; the metal is
  a gradient with bright highlights, a rich gold and a dark bronze, repeated in bands so it looks like polished metal catching the light.
  The three golds come from the --orb-gold-* tokens.
*/

export type Ink = string | CanvasGradient

/** A band of metal across the line from (x0, y0) to (x1, y1). `bright` has strong highlights; `deep` is mostly rich gold and bronze. */
export function metal(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, bands: number, tone: 'bright' | 'deep'): CanvasGradient {
  const light = cssVar('--orb-gold-light')
  const mid = cssVar('--orb-gold')
  const deep = cssVar('--orb-gold-deep')
  const stops: [number, string][] =
    tone === 'bright'
      ? [[0, deep], [0.2, mid], [0.4, light], [0.55, mid], [0.8, deep], [1, mid]]
      : [[0, deep], [0.3, deep], [0.5, mid], [0.68, deep], [1, deep]]
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1)
  for (let b = 0; b < bands; b += 1) {
    for (const [at, colour] of stops) gradient.addColorStop(Math.min(1, (b + at) / bands), colour)
  }
  return gradient
}
