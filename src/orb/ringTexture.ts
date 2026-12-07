import * as THREE from 'three'
import { cssVar } from '../styles/cssVar'
import { type Ink, metal } from './goldMetal'

/*
  The two flat HUD ring sets that float between the orb's inner globe and its outer glass sphere. Each is drawn once into a square picture
  (the middle of the picture is the middle of the rings) and shown on a tilted plane, like the stacked rings of the reference. All colours
  come from the --orb-ring-* tokens.

  `RING_EXTENT` is the radius, in orb units, that the edge of the picture stands for.
*/

export const RING_EXTENT = 1.45
const N = 2048
const PER_UNIT = N / 2 / RING_EXTENT
const DEG = Math.PI / 180

export function buildRingTexture(variant: 0 | 1): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = N
  canvas.height = N
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.translate(N / 2, N / 2)
    ctx.lineCap = 'butt'
    // polished gold, as a gradient across the whole picture: the rings turn, so the highlights sweep round like light on metal
    const main = metal(ctx, -N / 2, -N / 2, N / 2, N / 2, 3, 'bright')
    const soft = metal(ctx, N / 2, -N / 2, -N / 2, N / 2, 3, 'deep')
    const accent = cssVar('--orb-ring-accent')
    let seed = variant === 0 ? 7 : 19
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }

    const circle = (r: number, width: number, color: Ink, alpha: number, dash: number[] = []) => {
      ctx.setLineDash(dash)
      ctx.strokeStyle = color
      ctx.globalAlpha = alpha
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.arc(0, 0, r * PER_UNIT, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
    }
    const arc = (r: number, from: number, to: number, width: number, color: Ink, alpha: number) => {
      ctx.strokeStyle = color
      ctx.globalAlpha = alpha
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.arc(0, 0, r * PER_UNIT, from * DEG, to * DEG)
      ctx.stroke()
    }
    const ticks = (r1: number, r2: number, every: number, longEvery: number, longReach: number, color: Ink) => {
      for (let d = 0; d < 360; d += every) {
        const long = d % longEvery === 0
        const a = d * DEG
        ctx.strokeStyle = color
        ctx.globalAlpha = long ? 0.95 : 0.6
        ctx.lineWidth = long ? 11 : 6
        ctx.beginPath()
        ctx.moveTo(Math.cos(a) * (long ? r1 - longReach : r1) * PER_UNIT, Math.sin(a) * (long ? r1 - longReach : r1) * PER_UNIT)
        ctx.lineTo(Math.cos(a) * r2 * PER_UNIT, Math.sin(a) * r2 * PER_UNIT)
        ctx.stroke()
      }
    }
    const bars = (r: number, from: number, to: number, count: number, reach: number, color: Ink) => {
      for (let i = 0; i < count; i += 1) {
        const a = (from + ((to - from) * i) / count) * DEG
        const len = 0.02 + rand() * reach
        ctx.strokeStyle = color
        ctx.globalAlpha = 0.7
        ctx.lineWidth = 20
        ctx.beginPath()
        ctx.moveTo(Math.cos(a) * r * PER_UNIT, Math.sin(a) * r * PER_UNIT)
        ctx.lineTo(Math.cos(a) * (r + len) * PER_UNIT, Math.sin(a) * (r + len) * PER_UNIT)
        ctx.stroke()
      }
    }

    if (variant === 0) {
      circle(1.4, 10, main, 1)
      ticks(1.33, 1.37, 2, 10, 0.04, main)
      arc(1.22, 8, 72, 34, main, 0.6)
      arc(1.22, 96, 152, 34, main, 0.5)
      arc(1.22, 178, 262, 34, main, 0.6)
      arc(1.22, 288, 346, 34, main, 0.5)
      arc(1.22, 178, 262, 14, accent, 1)
      circle(1.17, 8, main, 0.95)
      circle(1.1, 10, soft, 0.85, [14, 20])
      bars(1.13, 200, 345, 56, 0.1, soft)
    } else {
      for (let i = 0; i < 24; i += 1) arc(1.3, i * 15 + 1.5, i * 15 + 11, 26, main, i % 5 === 0 ? 1 : 0.7)
      circle(1.22, 8, main, 0.9)
      ticks(1.15, 1.19, 3, 15, 0.035, main)
      arc(1.26, 300, 420, 16, accent, 1)
      circle(1.08, 12, soft, 0.85, [4, 22])
      for (const a of [0, 90, 180, 270]) {
        const r = a * DEG
        ctx.fillStyle = main
        ctx.globalAlpha = 0.95
        ctx.beginPath()
        ctx.moveTo(Math.cos(r) * 1.4 * PER_UNIT, Math.sin(r) * 1.4 * PER_UNIT)
        ctx.lineTo(Math.cos(r + 0.04) * 1.33 * PER_UNIT, Math.sin(r + 0.04) * 1.33 * PER_UNIT)
        ctx.lineTo(Math.cos(r - 0.04) * 1.33 * PER_UNIT, Math.sin(r - 0.04) * 1.33 * PER_UNIT)
        ctx.closePath()
        ctx.fill()
      }
      bars(1.12, 20, 160, 44, 0.09, soft)
    }
    ctx.globalAlpha = 1
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}
