import * as THREE from 'three'
import { cloudTexture } from './textures'

/** An additive glow sprite of the given size. */
export function glowSprite(texture: THREE.Texture, color: THREE.ColorRepresentation, size: number, opacity = 1): THREE.Sprite {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }),
  )
  sprite.scale.setScalar(size)
  return sprite
}

export interface CloudSpec {
  /** Resolved CSS colour. */
  color: string
  x: number
  y: number
  z: number
  size: number
  opacity: number
}

/**
 * Soft colour clouds placed behind the scene. They use normal (not additive) blending, so they
 * tint the page behind the transparent canvas in both light and dark mode instead of vanishing on white.
 */
export function addClouds(scene: THREE.Scene, specs: CloudSpec[]): THREE.Sprite[] {
  return specs.map(({ color, x, y, z, size, opacity }) => {
    const cloud = hazeSprite(color, size, opacity)
    cloud.position.set(x, y, z)
    scene.add(cloud)
    return cloud
  })
}

/** One soft colour haze sprite (normal blending, so it tints light and dark backgrounds alike). */
export function hazeSprite(color: string, size: number, opacity: number): THREE.Sprite {
  const haze = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTexture(color), transparent: true, opacity, depthWrite: false }))
  haze.scale.setScalar(size)
  return haze
}

/** A cloud of additive round points with per-point colours. */
export function pointCloud(positions: Float32Array, colors: Float32Array, size: number, texture: THREE.Texture): THREE.Points {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ size, map: texture, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  )
}

/** Scatter `count` points over a spherical shell between two radii. */
export function starShell(count: number, innerRadius: number, outerRadius: number): Float32Array {
  const positions = new Float32Array(count * 3)
  const direction = new THREE.Vector3()
  for (let i = 0; i < count; i++) {
    direction.randomDirection().multiplyScalar(innerRadius + Math.random() * (outerRadius - innerRadius))
    positions.set([direction.x, direction.y, direction.z], i * 3)
  }
  return positions
}

const OCTAGON_SIDES = 8

/**
 * A square grid clipped to a regular octagon (flat sides facing the axes) lying on the floor.
 * `apothem` is the centre-to-side distance. Returns the grid lines and a brighter outline,
 * with the two centre lines highlighted.
 */
export function octagonGrid(apothem: number, step: number, lineColor: THREE.ColorRepresentation, accentColor: THREE.ColorRepresentation, opacity: number): THREE.Group {
  const reach = (offset: number) => Math.min(apothem, apothem * Math.SQRT2 - Math.abs(offset))
  const lines: number[] = []
  const centre: number[] = []
  const steps = Math.floor(apothem / step)
  for (let i = -steps; i <= steps; i++) {
    const offset = i * step
    const half = reach(offset)
    const target = i === 0 ? centre : lines
    target.push(offset, 0, -half, offset, 0, half) // line running along z
    target.push(-half, 0, offset, half, 0, offset) // line running along x
  }

  const outline: THREE.Vector3[] = []
  const circumradius = apothem / Math.cos(Math.PI / OCTAGON_SIDES)
  for (let k = 0; k < OCTAGON_SIDES; k++) {
    const angle = Math.PI / OCTAGON_SIDES + (k * Math.PI * 2) / OCTAGON_SIDES
    outline.push(new THREE.Vector3(Math.cos(angle) * circumradius, 0, Math.sin(angle) * circumradius))
  }

  const group = new THREE.Group()
  const make = (geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation, alpha: number, loop = false) => {
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity: alpha })
    return loop ? new THREE.LineLoop(geometry, material) : new THREE.LineSegments(geometry, material)
  }
  const fromArray = (values: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(values, 3))
  group.add(make(fromArray(lines), lineColor, opacity), make(fromArray(centre), accentColor, opacity), make(new THREE.BufferGeometry().setFromPoints(outline), accentColor, 1, true))
  return group
}

/** A faceted brilliant-cut gem: flat table on top, crown to the girdle, pavilion tapering to a point. Unit-width. */
export function gemGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0, -0.5), // culet (bottom point)
    new THREE.Vector2(0.5, 0.06), // girdle
    new THREE.Vector2(0.5, 0.12),
    new THREE.Vector2(0.3, 0.34), // edge of the table
    new THREE.Vector2(0, 0.34), // centre of the table
  ]
  return new THREE.LatheGeometry(profile, OCTAGON_SIDES)
}

/** A line made of two points whose end can be moved every frame. */
export function beamLine(color: THREE.ColorRepresentation, opacity = 1): THREE.Line {
  const geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()])
  return new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity }))
}

export function setLineEnd(line: THREE.Line, end: THREE.Vector3) {
  const positions = line.geometry.attributes.position as THREE.BufferAttribute
  positions.setXYZ(1, end.x, end.y, end.z)
  positions.needsUpdate = true
}
