import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/*
  The brilliant-cut gem shared by the launcher, the XIAR avatar and the hero core: a flat table, eight crown
  facets, a girdle and eight pavilion facets down to a point. Everything here is one unit gem (about 1 wide,
  0.9 tall, centred) that callers scale.
*/

const GEM_SIDES = 8
const GEM_CULET = -0.55
const GEM_GIRDLE = { radius: 0.5, height: 0.1 }
const GEM_TABLE = { radius: 0.3, height: 0.35 }

/** The planes of the launcher button's brilliant cut: a table, eight crown facets and eight pavilion facets. */
function gemPlanes(): THREE.Plane[] {
  const ring = (radius: number, height: number, step: number) => {
    const angle = (step / GEM_SIDES) * Math.PI * 2
    return new THREE.Vector3(Math.cos(angle) * radius, height, Math.sin(angle) * radius)
  }
  const planes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -GEM_TABLE.height)]
  const culet = new THREE.Vector3(0, GEM_CULET, 0)
  for (let k = 0; k < GEM_SIDES; k++) {
    const girdleA = ring(GEM_GIRDLE.radius, GEM_GIRDLE.height, k)
    const girdleB = ring(GEM_GIRDLE.radius, GEM_GIRDLE.height, k + 1)
    planes.push(new THREE.Plane().setFromCoplanarPoints(girdleA, girdleB, ring(GEM_TABLE.radius, GEM_TABLE.height, k)))
    planes.push(new THREE.Plane().setFromCoplanarPoints(girdleB, girdleA, culet))
  }
  // Every plane must face outwards: the centre of the gem lies on its inner side.
  const centre = new THREE.Vector3(0, 0, 0)
  return planes.map((plane) => (plane.distanceToPoint(centre) > 0 ? plane.negate() : plane))
}

/**
 * A finely tessellated copy of the button's gem. Each point of a sphere is pushed out to the gem's surface
 * along its own direction, so the flat facets and points are crisp and there are plenty of vertices left for the
 * noise to bend. Smooth normals keep the shading liquid.
 */
export function gemBlob(detail: number, size: number): THREE.BufferGeometry {
  const base = new THREE.IcosahedronGeometry(1, detail)
  base.deleteAttribute('normal')
  base.deleteAttribute('uv')
  const geometry = mergeVertices(base)
  const position = geometry.attributes.position as THREE.BufferAttribute
  const planes = gemPlanes()
  const direction = new THREE.Vector3()
  const centreOffset = (GEM_TABLE.height + GEM_CULET) / 2
  for (let i = 0; i < position.count; i++) {
    direction.fromBufferAttribute(position, i).normalize()
    let reach = Infinity
    for (const plane of planes) {
      const facing = plane.normal.dot(direction)
      if (facing > 1e-6) reach = Math.min(reach, -plane.constant / facing)
    }
    direction.multiplyScalar(reach)
    position.setXYZ(i, direction.x * size, (direction.y - centreOffset) * size, direction.z * size)
  }
  geometry.computeVertexNormals()
  return geometry
}

/** Outline of the gem (culet, girdle, table edge, table centre), with `steps` points per edge so wireframes show more lines. */
function gemProfile(steps: number): THREE.Vector2[] {
  const corners = [new THREE.Vector2(0, GEM_CULET), new THREE.Vector2(GEM_GIRDLE.radius, GEM_GIRDLE.height), new THREE.Vector2(GEM_TABLE.radius, GEM_TABLE.height), new THREE.Vector2(0, GEM_TABLE.height)]
  const profile: THREE.Vector2[] = []
  for (let i = 0; i < corners.length - 1; i++) {
    for (let k = 0; k < steps; k++) profile.push(corners[i].clone().lerp(corners[i + 1], k / steps))
  }
  profile.push(corners[corners.length - 1].clone())
  return profile
}

/** The crisp (not blobby) gem, for wireframes. */
export function gemCage(size: number, steps: number): THREE.BufferGeometry {
  const geometry = new THREE.LatheGeometry(gemProfile(steps), GEM_SIDES)
  geometry.translate(0, -(GEM_TABLE.height + GEM_CULET) / 2, 0)
  geometry.scale(size, size, size)
  return geometry
}

const FACET_LIGHT = new THREE.Vector3(-0.4, 0.8, 0.5).normalize()
const FACET_DARKEST = 0.45

/**
 * The gem for small flat-coloured bodies (the hero's agent orbs): faces are shaded by baking a brightness into
 * vertex colours, so a plain material still shows the facets and the caller can keep tinting `material.color`.
 */
export function gemFacets(size: number): THREE.BufferGeometry {
  const geometry = gemCage(size, 1).toNonIndexed()
  geometry.computeVertexNormals()
  const normal = geometry.attributes.normal as THREE.BufferAttribute
  const shade = new Float32Array(normal.count * 3)
  const face = new THREE.Vector3()
  for (let i = 0; i < normal.count; i++) {
    face.fromBufferAttribute(normal, i)
    const level = FACET_DARKEST + (1 - FACET_DARKEST) * Math.max(0, face.dot(FACET_LIGHT))
    shade.set([level, level, level], i * 3)
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(shade, 3))
  return geometry
}

/** The forward tilt (radians) the launcher button gives its gem, so the top face shows. Reused wherever the gem is drawn "at rest". */
export const GEM_TILT = 0.5

/** The gem's flat faces as lists of corners (table, then crown and pavilion facets), for drawing it without WebGL. */
export function gemFaces(): THREE.Vector3[][] {
  const corner = (radius: number, height: number, step: number) => {
    const angle = (step / GEM_SIDES) * Math.PI * 2
    return new THREE.Vector3(Math.cos(angle) * radius, height - (GEM_TABLE.height + GEM_CULET) / 2, Math.sin(angle) * radius)
  }
  const culet = new THREE.Vector3(0, GEM_CULET - (GEM_TABLE.height + GEM_CULET) / 2, 0)
  const faces: THREE.Vector3[][] = [Array.from({ length: GEM_SIDES }, (_, k) => corner(GEM_TABLE.radius, GEM_TABLE.height, k))]
  for (let k = 0; k < GEM_SIDES; k++) {
    faces.push([corner(GEM_GIRDLE.radius, GEM_GIRDLE.height, k), corner(GEM_GIRDLE.radius, GEM_GIRDLE.height, k + 1), corner(GEM_TABLE.radius, GEM_TABLE.height, k + 1), corner(GEM_TABLE.radius, GEM_TABLE.height, k)])
    faces.push([corner(GEM_GIRDLE.radius, GEM_GIRDLE.height, k + 1), corner(GEM_GIRDLE.radius, GEM_GIRDLE.height, k), culet])
  }
  return faces
}
