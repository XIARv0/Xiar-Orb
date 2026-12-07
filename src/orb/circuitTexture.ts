import * as THREE from 'three'
import { cssVar } from '../styles/cssVar'
import { type Ink, metal } from './goldMetal'

/*
  The circuit-board skin of the orb's glass shell, drawn once into a picture that wraps the sphere (width = all the way round, height =
  pole to pole; the front of the sphere is the middle of the picture).

  The pattern is made in "tangent" coordinates: the front of the sphere is the origin, and a point is described by how far (in radians) and in
  which direction it is from the front. That way the traces keep their shape on the curved glass instead of being stretched by a flat map.
    traces  bundles of fine lines that leave the centre piece and turn in 45 degree steps like a circuit board, ending in small round pads
    filler  shorter traces and chips scattered over the rest of the sphere
    hub     the centre piece at the front: rings, tick marks, arcs and a three-part middle, as outlines only so the eye shows through
  Every colour comes from the --orb-circuit-* and --orb-ring-* tokens.
*/

const W = 4096
const H = 2048
const HUB = 0.9 // the radius of the centre piece, in radians (wide enough for all six bar columns, which reach about 45 degrees to each side)
const EIGHTH = Math.PI / 4

type P = [number, number]

/** The same numbers every time, so the board looks the same each time the orb is shown. */
function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** A spot given as (x, y) radians from the front of the sphere, as a pixel in the wrap-around picture. */
function toPixel(x: number, y: number): P {
  const r = Math.hypot(x, y)
  const phi = Math.atan2(y, x)
  const sr = Math.sin(r)
  const vx = sr * Math.cos(phi)
  const vy = sr * Math.sin(phi)
  const vz = Math.cos(r)
  const lon = Math.atan2(vx, vz)
  const lat = Math.asin(Math.max(-1, Math.min(1, vy)))
  return [(0.5 + lon / (2 * Math.PI)) * W, (0.5 - lat / Math.PI) * H]
}

/** Draws a line through the points (in tangent coordinates), cut into small steps so it bends with the sphere. */
function line(ctx: CanvasRenderingContext2D, pts: P[], width: number, color: Ink, alpha = 1) {
  if (pts.length < 2) return
  ctx.strokeStyle = color
  ctx.globalAlpha = alpha
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  let prev: P | null = null
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i]
    const b = pts[i + 1]
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.02))
    for (let k = 0; k <= steps; k += 1) {
      const t = k / steps
      const px = toPixel(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
      // a line that crosses the edge of the picture starts again on the other side
      if (!prev || Math.abs(px[0] - prev[0]) > W / 2) ctx.moveTo(px[0], px[1])
      else ctx.lineTo(px[0], px[1])
      prev = px
    }
  }
  ctx.stroke()
}

const ring = (r: number, a0 = 0, a1 = Math.PI * 2, step = 0.05): P[] => {
  const out: P[] = []
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step))
  for (let i = 0; i <= n; i += 1) {
    const a = a0 + ((a1 - a0) * i) / n
    out.push([Math.cos(a) * r, Math.sin(a) * r])
  }
  return out
}

const polar = (r: number, a: number): P => [Math.cos(a) * r, Math.sin(a) * r]

/** A small round pad: a ring with a dot in it. */
function pad(ctx: CanvasRenderingContext2D, at: P, size: number, color: Ink, alpha: number) {
  line(ctx, ring(size, 0, Math.PI * 2, 0.5).map((p): P => [p[0] + at[0], p[1] + at[1]]), 3, color, alpha)
  line(ctx, [at, [at[0] + 0.0005, at[1]]], 6, color, alpha)
}

/** How far apart two directions are, from 0 to pi. */
const apart = (a: number, b: number) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI)

/** A trace that leaves the centre piece at angle `a0` and wanders outward in 45 degree turns. */
function trace(rand: () => number, a0: number, from: P, steps: number, outward: number): P[] {
  const pts: P[] = [from]
  let [x, y] = from
  let k = Math.round(a0 / EIGHTH)
  for (let i = 0; i < steps; i += 1) {
    const len = 0.07 + rand() * 0.22
    x += Math.cos(k * EIGHTH) * len
    y += Math.sin(k * EIGHTH) * len
    pts.push([x, y])
    if (Math.hypot(x, y) > 2.75) break
    const t = rand()
    let next = t < 0.35 ? k : t < 0.68 ? k + 1 : k - 1
    // never turn back toward where it came from
    if (apart(next * EIGHTH, Math.atan2(y, x) + outward) > Math.PI / 2 + 0.01) next = k
    k = next
  }
  return pts
}

/** The same path shifted sideways by `by`, for the parallel lines of a bus. */
function beside(pts: P[], by: number): P[] {
  return pts.map((p, i): P => {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(pts.length - 1, i + 1)]
    const d = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2
    return [p[0] + Math.cos(d) * by, p[1] + Math.sin(d) * by]
  })
}

function drawBoard(ctx: CanvasRenderingContext2D) {
  const pink = cssVar('--orb-circuit-pink')
  // the teal and blue of the first version are now polished gold: bright gold with highlights, and a deeper bronze-gold
  const gold = metal(ctx, W * 0.25, 0, W * 0.75, H, 5, 'bright')
  const bronze = metal(ctx, W * 0.25, H, W * 0.75, 0, 4, 'deep')
  const rand = seeded(20251102)
  const density = Math.max(0.2, Number.parseFloat(cssVar('--orb-circuit-density')) || 1)

  // ---- filler first, so the bundles from the centre piece lie over it
  const fillers = Math.round(150 * density)
  for (let i = 0; i < fillers; i += 1) {
    const r = HUB * 1.1 + rand() * (2.6 - HUB * 1.1)
    const a = rand() * Math.PI * 2
    const from: P = polar(r, a)
    const k = Math.floor(rand() * 8)
    const pts: P[] = [from]
    let [x, y] = from
    let h = k
    const n = 3 + Math.floor(rand() * 6)
    for (let s = 0; s < n; s += 1) {
      const len = 0.05 + rand() * 0.16
      x += Math.cos(h * EIGHTH) * len
      y += Math.sin(h * EIGHTH) * len
      pts.push([x, y])
      h += rand() < 0.5 ? 0 : rand() < 0.5 ? 1 : -1
    }
    const colour = rand() < 0.5 ? pink : rand() < 0.5 ? bronze : gold
    line(ctx, pts, 2.2, colour, 0.55)
    pad(ctx, pts[0], 0.012, colour, 0.7)
    pad(ctx, pts[pts.length - 1], 0.012, colour, 0.7)
  }

  // ---- chips with pins
  for (let i = 0; i < Math.round(26 * density); i += 1) {
    const c = polar(HUB + 0.2 + rand() * (2.5 - HUB - 0.2), rand() * Math.PI * 2)
    const w = 0.05 + rand() * 0.06
    const h = 0.035 + rand() * 0.05
    const colour = rand() < 0.5 ? pink : gold
    line(ctx, [[c[0] - w, c[1] - h], [c[0] + w, c[1] - h], [c[0] + w, c[1] + h], [c[0] - w, c[1] + h], [c[0] - w, c[1] - h]], 3, colour, 0.85)
    for (let p = -2; p <= 2; p += 1) {
      line(ctx, [[c[0] + p * (w / 2.4), c[1] - h], [c[0] + p * (w / 2.4), c[1] - h - 0.03]], 2.2, colour, 0.8)
      line(ctx, [[c[0] + p * (w / 2.4), c[1] + h], [c[0] + p * (w / 2.4), c[1] + h + 0.03]], 2.2, colour, 0.8)
    }
  }

  // ---- bundles that lead to the centre piece
  const bundles = Math.round(104 * density)
  for (let i = 0; i < bundles; i += 1) {
    const a0 = (i / bundles) * Math.PI * 2 + (rand() - 0.5) * 0.08
    const from = polar(HUB, a0)
    const path = trace(rand, a0, from, 5 + Math.floor(rand() * 9), 0)
    const above = Math.sin(a0) > 0
    const colour = rand() < 0.72 ? (above ? pink : bronze) : gold
    const lanes = rand() < 0.55 ? [0] : rand() < 0.5 ? [-0.018, 0.018] : [-0.03, 0, 0.03]
    for (const lane of lanes) {
      const p = lane === 0 ? path : beside(path, lane)
      line(ctx, p, lane === 0 ? 3.4 : 2.6, colour, 0.95)
      pad(ctx, p[p.length - 1], 0.014, colour, 0.9)
    }
  }
}

/** The centre piece: rings, tick marks and arcs, with a clear middle so the eye and the bars show through it. */
function drawHub(ctx: CanvasRenderingContext2D) {
  const accent = cssVar('--orb-ring-accent')
  // polished gold across the whole centre piece
  const main = metal(ctx, W / 2 - 620, H / 2 - 620, W / 2 + 620, H / 2 + 620, 2, 'bright')
  line(ctx, ring(HUB), 4, main, 0.95)
  line(ctx, ring(HUB * 0.93), 2.4, main, 0.55)
  // tick marks: short every 3 degrees, long every 15
  for (let d = 0; d < 360; d += 3) {
    const a = (d * Math.PI) / 180
    const long = d % 15 === 0
    line(ctx, [polar(HUB * (long ? 0.82 : 0.86), a), polar(HUB * 0.91, a)], long ? 3.2 : 1.8, main, long ? 0.95 : 0.6)
  }
  // thick arcs with gaps, like the segmented band of the reference
  const arcs: [number, number][] = [[10, 75], [100, 160], [185, 250], [275, 345]]
  for (const [a, b] of arcs) line(ctx, ring(HUB * 0.76, (a * Math.PI) / 180, (b * Math.PI) / 180), 11, main, 0.5)
  line(ctx, ring(HUB * 0.76, (100 * Math.PI) / 180, (160 * Math.PI) / 180), 5, accent, 0.9)
  // the inner disc
  line(ctx, ring(HUB * 0.62), 4.4, main, 0.95)
  line(ctx, ring(HUB * 0.5, 0, Math.PI * 2, 0.12), 2.2, main, 0.6)
}

/** Limits the drawing that follows to the outside of the centre piece, so no line of the board goes inside its outer ring (they may touch it). */
function keepOutsideHub(ctx: CanvasRenderingContext2D) {
  ctx.beginPath()
  ctx.rect(0, 0, W, H)
  ring(HUB, 0, Math.PI * 2, 0.02).forEach(([x, y], i) => {
    const [px, py] = toPixel(x, y)
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  })
  ctx.closePath()
  ctx.clip('evenodd')
}

/** The wrap-around picture for the glass shell. */
export function buildCircuitTexture(): THREE.CanvasTexture {
  const base = document.createElement('canvas')
  base.width = W
  base.height = H
  const b = base.getContext('2d')
  const out = document.createElement('canvas')
  out.width = W
  out.height = H
  const o = out.getContext('2d')
  if (b && o) {
    b.save()
    keepOutsideHub(b)
    drawBoard(b)
    b.restore()
    drawHub(b)
    b.globalAlpha = 1
    // the soft glow: the same picture blurred underneath, then the crisp lines on top
    o.filter = 'blur(7px)'
    o.drawImage(base, 0, 0)
    o.filter = 'none'
    o.globalCompositeOperation = 'lighter'
    o.drawImage(base, 0, 0)
  }
  const texture = new THREE.CanvasTexture(out)
  // the skin is seen small (on the glass shell), so it is filtered down smoothly instead of shimmering; the picture's seam is at the back,
  // behind the globe, where nobody sees it
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  return texture
}
