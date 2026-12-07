import * as THREE from 'three'
import { cssVar } from '../styles/cssVar'
import { GEM_TILT, gemFaces } from './gemGeometry'

const GLOW_SIZE = 128
const CARD_HEIGHT = 76
const CARD_GEM_SIZE = 28
const CARD_GEM_LIGHT = new THREE.Vector3(-0.4, 0.8, 0.5).normalize()
const CARD_GEM_DARKEST = 0.45

/** Draws the gem (upright, tipped forward by `GEM_TILT`) in `colour`, centred on (cx, cy). Facets are shaded flat. */
function drawGem(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, colour: string) {
  const cos = Math.cos(GEM_TILT)
  const sin = Math.sin(GEM_TILT)
  const tip = (p: THREE.Vector3) => new THREE.Vector3(p.x, p.y * cos - p.z * sin, p.y * sin + p.z * cos)
  const base = new THREE.Color(colour)
  const shaded = new THREE.Color()
  const edge = new THREE.Vector3()
  const other = new THREE.Vector3()
  const faces = gemFaces()
    .map((corners) => corners.map(tip))
    .map((corners) => {
      const normal = edge.subVectors(corners[1], corners[0]).cross(other.subVectors(corners[2], corners[0])).normalize().clone()
      const depth = corners.reduce((sum, c) => sum + c.z, 0) / corners.length
      return { corners, normal, depth }
    })
    .filter((face) => face.normal.z > 0)
    .sort((a, b) => a.depth - b.depth)
  for (const { corners, normal } of faces) {
    const level = CARD_GEM_DARKEST + (1 - CARD_GEM_DARKEST) * Math.max(0, normal.dot(CARD_GEM_LIGHT))
    ctx.fillStyle = shaded.copy(base).multiplyScalar(level).getStyle()
    ctx.beginPath()
    corners.forEach((c, i) => (i ? ctx.lineTo(cx + c.x * size, cy - c.y * size) : ctx.moveTo(cx + c.x * size, cy - c.y * size)))
    ctx.closePath()
    ctx.fill()
  }
}

/** Pure white, used as the neutral tint for sprites (not a theme colour). */
export const WHITE = new THREE.Color(1, 1, 1)

/** A colour as an 8-digit hex string with the given alpha, built at runtime (no literals in source). */
const withAlpha = (color: THREE.Color, alpha: number) =>
  `#${color.getHexString()}${Math.round(alpha * 255).toString(16).padStart(2, '0')}`

/** Soft round glow: a bright core fading through the colour to transparent. */
export function glowTexture(color: THREE.ColorRepresentation = WHITE): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = GLOW_SIZE
  const ctx = canvas.getContext('2d')!
  const tint = new THREE.Color(color)
  const half = GLOW_SIZE / 2
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half)
  gradient.addColorStop(0, withAlpha(WHITE, 1))
  gradient.addColorStop(0.22, withAlpha(tint, 0.9))
  gradient.addColorStop(0.55, withAlpha(tint, 0.25))
  gradient.addColorStop(1, withAlpha(tint, 0))
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, GLOW_SIZE, GLOW_SIZE)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/** A soft colour haze (no white core), for nebula-style clouds that tint whatever is behind the canvas. */
export function cloudTexture(color: THREE.ColorRepresentation): THREE.CanvasTexture {
  const size = GLOW_SIZE * 2
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const tint = new THREE.Color(color)
  const half = size / 2
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half)
  gradient.addColorStop(0, withAlpha(tint, 0.85))
  gradient.addColorStop(0.45, withAlpha(tint, 0.35))
  gradient.addColorStop(1, withAlpha(tint, 0))
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/** A glassy label card with a coloured dot, drawn to a canvas. Returns the texture and its aspect ratio. */
export function holoCard(text: string, accent: string): [THREE.CanvasTexture, number] {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const label = text.length > 46 ? `${text.slice(0, 45)}…` : text
  const font = `600 34px ${cssVar('--font-sans')}`
  ctx.font = font
  canvas.width = Math.ceil(ctx.measureText(label).width) + 80
  canvas.height = CARD_HEIGHT
  ctx.font = font // resizing a canvas resets its context state

  ctx.fillStyle = cssVar('--scene-card-bg')
  ctx.strokeStyle = accent
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(2, 2, canvas.width - 4, canvas.height - 4, 18)
  ctx.fill()
  ctx.stroke()

  drawGem(ctx, 30, canvas.height / 2, CARD_GEM_SIZE, accent)

  ctx.fillStyle = cssVar('--scene-card-ink')
  ctx.textBaseline = 'middle'
  ctx.fillText(label, 52, canvas.height / 2 + 2)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return [texture, canvas.width / canvas.height]
}
