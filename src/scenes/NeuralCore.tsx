import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { mountScene } from './mountScene'
import { neonPalette, token } from './palette'
import { gemBlob, gemCage, gemFacets } from './gemGeometry'
import { addClouds, beamLine, glowSprite, pointCloud, setLineEnd, starShell } from './sceneParts'
import { WHITE, glowTexture, holoCard } from './textures'
import { cssNumber } from '../styles/cssVar'
import './scenes.css'

export interface CoreAgent {
  id: string
  /** Resolved CSS colour. */
  color: string
  online: boolean
}

/**
  A different object for the middle of the scene (the XIAR orb, instead of the gem and its atom rings). Everything else is the hero's own.
  `update` runs every frame and returns true when it wants the shockwave to go out (the hero does that on a click or when new data arrives).
*/
export interface CoreCentre {
  update: (dt: number, time: number, camera: THREE.PerspectiveCamera) => boolean | void
  dispose: () => void
  /** The radius of its outer shell: the lines from the agent gems end there instead of at the very middle. */
  radius?: number
  /** How far back the camera sits when the scene is wide (the hero's is 15): closer shows the centre object bigger, everything else in proportion. */
  cameraDistance?: number
  /** How close to the middle the particle donut may start (the hero's is 3). */
  clearance?: number
}
export type CentreFactory = (world: THREE.Group, host: HTMLElement, renderer: THREE.WebGLRenderer) => CoreCentre

interface NeuralCoreProps {
  agents: CoreAgent[]
  headlines: string[]
  /** Changes whenever fresh data arrives; each change fires a shockwave. */
  pulse: number
  /** Another object for the middle of the scene. */
  centre?: CentreFactory
}

const PLASMA_VERTEX = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vToEye;
  varying float vSurge;
  void main() {
    vec3 p = position;
    float surge = 0.2 * sin(p.x * 2.7 + uTime * 1.1) * sin(p.y * 3.3 - uTime * 0.9) * sin(p.z * 3.1 + uTime * 0.7)
                + 0.035 * sin(p.y * 8.0 + p.x * 2.0 + uTime * 2.6);
    p += normal * surge;
    vSurge = surge;
    vNormal = normalize(normalMatrix * normal);
    vec4 viewPos = modelViewMatrix * vec4(p, 1.0);
    vToEye = normalize(-viewPos.xyz);
    gl_Position = projectionMatrix * viewPos;
  }
`

const PLASMA_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uFlash;
  uniform vec3 uVeinColor;
  varying vec3 vNormal;
  varying vec3 vToEye;
  varying float vSurge;
  vec3 rainbow(float t) { return 0.55 + 0.45 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + t)); }
  void main() {
    float rim = pow(1.0 - max(dot(vNormal, vToEye), 0.0), 2.0);
    float vein = pow(abs(sin(vSurge * 34.0 + uTime * 1.8)), 12.0);
    vec3 colour = rainbow(uTime * 0.05 + vSurge * 1.4) * (0.04 + rim * 0.8) + uVeinColor * vein * 0.4 + uFlash * 0.5;
    gl_FragColor = vec4(colour, 1.0);
  }
`

export const VORTEX_VERTEX = /* glsl */ `
  attribute vec4 aOrbit;   // radius, start angle, height, speed
  attribute vec3 aTint;
  uniform float uTime;
  uniform vec3 uPointer;
  uniform float uWave;
  varying vec3 vTint;
  varying float vOpacity;
  void main() {
    float radius = aOrbit.x;
    float angle = aOrbit.y + uTime * (1.5 / radius) * aOrbit.w;
    vec3 pos = vec3(cos(angle) * radius, aOrbit.z + sin(angle * 3.0 + uTime) * 0.15, sin(angle) * radius * 0.62);
    vec3 away = pos - uPointer;
    float push = exp(-dot(away, away) * 0.35);
    pos += normalize(away + 1e-4) * push * 1.6;
    float ring = exp(-pow(radius - uWave, 2.0) * 1.2);
    pos.y += ring * 1.4 * sin(angle * 5.0);
    pos.xz *= 1.0 + ring * 0.18;
    vTint = aTint * (0.9 + push * 1.8 + ring * 2.2);
    vOpacity = 0.6 + ring * 0.4;
    vec4 viewPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = (1.8 + aOrbit.w * 2.0 + ring * 4.0) * (30.0 / -viewPos.z);
    gl_Position = projectionMatrix * viewPos;
  }
`

export const VORTEX_FRAGMENT = /* glsl */ `
  varying vec3 vTint;
  varying float vOpacity;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(vTint, smoothstep(0.5, 0.0, d) * vOpacity);
  }
`

const CAGE_EDGE_STEPS = 2
const ORB_SPIN = 0.9
const SHOCK_SECONDS = 3
const RING_COUNT = 3
const RING_RADIUS = 3.2
const ATOM_SPIN = 0.3
const PACKETS_PER_AGENT = 3
const MAX_HEADLINE_CARDS = 6

/**
 * Mission Control hero: a glowing gem-shaped plasma core with atom-like orbit rings, a GPU particle
 * vortex that parts around the cursor, the agent fleet in orbit with data packets flowing
 * to the core, and headlines drifting past as glass cards. Click anywhere (or new data) fires
 * a shockwave. Live values arrive through refs so polling never rebuilds the scene.
 */
export default function NeuralCore({ agents, headlines, pulse, centre }: NeuralCoreProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const live = useRef({ agents, headlines, pulse })
  const sceneKey = agents.map((a) => a.id).join() + '|' + headlines.join('|')

  // Keep live values current for the animation loop without rebuilding the scene.
  useEffect(() => {
    live.current = { agents, headlines, pulse }
  })

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const zone = host.parentElement ?? host

    const pointer = new THREE.Vector2(9, 9)
    const shock = { startedAt: -10, now: 0 }
    const onMove = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect()
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
    }
    const onClick = (event: MouseEvent) => {
      if (!(event.target as HTMLElement).closest('a,button,input,textarea,label')) shock.startedAt = shock.now
    }
    zone.addEventListener('pointermove', onMove)
    // with another centre object the shockwave goes out when it asks for it, not on a click
    if (!centre) zone.addEventListener('click', onClick)
    let lastPulse = live.current.pulse

    const dispose = mountScene(
      host,
      (scene, camera, renderer) => {
        const palette = neonPalette()
        const glow = glowTexture(WHITE)
        const world = new THREE.Group()
        scene.add(world)
        const custom = centre?.(world, host, renderer)
        const isWide = () => host.clientWidth / Math.max(1, host.clientHeight) > 1.1
        const layout = () => ({ x: isWide() && !centre ? 5.5 : 0, z: isWide() ? (custom?.cameraDistance ?? 15) : custom ? custom.cameraDistance! * 1.7 : 26, lookX: isWide() && !centre ? 1.5 : 0 })
        const start = layout()
        camera.position.set(0, 3, start.z)
        world.position.x = start.x

        // Nebula clouds behind the core; the page background shows through between them.
        addClouds(scene, [
          { color: token('--scene-nebula-a'), x: -10, y: 4, z: -30, size: 34, opacity: 0.7 },
          { color: token('--scene-nebula-b'), x: 14, y: -6, z: -30, size: 30, opacity: 0.7 },
          { color: token('--scene-nebula-c'), x: 4, y: 9, z: -30, size: 26, opacity: 0.7 },
        ])

        // Plasma core, wireframe cage, aura and orbit rings
        const coreMaterial = new THREE.ShaderMaterial({
          uniforms: { uTime: { value: 0 }, uFlash: { value: 0 }, uVeinColor: { value: new THREE.Color(token('--scene-plasma-veins')) } },
          vertexShader: PLASMA_VERTEX,
          fragmentShader: PLASMA_FRAGMENT,
        })
        const core = new THREE.Mesh(gemBlob(Math.round(cssNumber('--scene-core-detail', 24)), cssNumber('--hero-core-size', 3.4)), coreMaterial)
        const cage = new THREE.Mesh(
          gemCage(cssNumber('--hero-cage-size', 5), CAGE_EDGE_STEPS),
          new THREE.MeshBasicMaterial({ color: token('--scene-cage'), wireframe: true, transparent: true, opacity: 0.35 }),
        )
        const aura = glowSprite(glow, palette[3], 8, 0.35)
        // Both gems are tipped forward (so their tops show) and turn about their own upright axis.
        core.rotation.x = cage.rotation.x = cssNumber('--hero-gem-tilt', 0.4)
        if (!custom) world.add(core, cage, aura)
        // Orbit rings like an atom's: identical circles whose planes all contain the vertical axis, spaced evenly
        // round it, the whole set turning slowly about that axis.
        const atomTilt = new THREE.Group()
        atomTilt.rotation.x = cssNumber('--hero-gem-tilt', 0.4)
        const atom = new THREE.Group()
        for (let i = 0; i < RING_COUNT; i++) {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(RING_RADIUS, 0.016, 8, 200),
            new THREE.MeshBasicMaterial({ color: palette[i], transparent: true, opacity: 0.8 }),
          )
          ring.rotation.y = (i / RING_COUNT) * Math.PI
          atom.add(ring)
        }
        atomTilt.add(atom)
        if (!custom) world.add(atomTilt)

        // GPU particle vortex
        const particleCount = Math.round(cssNumber('--scene-vortex-particles', 7000))
        const orbits = new Float32Array(particleCount * 4)
        const tints = new Float32Array(particleCount * 3)
        const palettes = palette.map((c) => new THREE.Color(c))
        const tint = new THREE.Color()
        for (let i = 0; i < particleCount; i++) {
          const nearest = custom?.clearance ?? 3
          const radius = nearest + Math.pow(Math.random(), 1.4) * (14 - nearest)
          orbits.set([radius, Math.random() * Math.PI * 2, (Math.random() - 0.5) * (2.2 - radius * 0.1), 0.25 + Math.random()], i * 4)
          tint.copy(palettes[i % 5]).lerp(palettes[(i + 2) % 5], Math.random() * 0.5)
          tints.set([tint.r, tint.g, tint.b], i * 3)
        }
        const vortexGeometry = new THREE.BufferGeometry()
        vortexGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(particleCount * 3), 3))
        vortexGeometry.setAttribute('aOrbit', new THREE.BufferAttribute(orbits, 4))
        vortexGeometry.setAttribute('aTint', new THREE.BufferAttribute(tints, 3))
        const vortexMaterial = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: { uTime: { value: 0 }, uPointer: { value: new THREE.Vector3(99, 0, 0) }, uWave: { value: 99 } },
          vertexShader: VORTEX_VERTEX,
          fragmentShader: VORTEX_FRAGMENT,
        })
        const vortex = new THREE.Points(vortexGeometry, vortexMaterial)
        vortex.rotation.x = 0.32
        vortex.frustumCulled = false
        world.add(vortex)

        // Shockwave ring and starfield
        const wave = new THREE.Mesh(
          new THREE.RingGeometry(0.96, 1, 128),
          new THREE.MeshBasicMaterial({ color: token('--scene-shockwave'), transparent: true, side: THREE.DoubleSide, opacity: 0 }),
        )
        wave.rotation.x = -Math.PI / 2 + 0.32
        world.add(wave)
        const starCount = Math.round(cssNumber('--scene-star-count', 1500))
        const stars = pointCloud(starShell(starCount, 30, 90), new Float32Array(starCount * 3).fill(0.9), 0.25, glow)
        scene.add(stars)

        // Agent fleet: planet + glow + beam to the core + packets riding the beam
        const offline = new THREE.Color(token('--scene-offline'))
        const fleet = live.current.agents.map((agent, i) => {
          const orbit = new THREE.Group()
          orbit.rotation.set(0.32 + (i - 2) * 0.12, 0, i % 2 ? 0.18 : -0.15)
          world.add(orbit)
          const planet = new THREE.Mesh(gemFacets(cssNumber('--hero-orb-size', 0.8)), new THREE.MeshBasicMaterial({ color: agent.color, vertexColors: true }))
          planet.rotation.x = cssNumber('--hero-gem-tilt', 0.4)
          const halo = glowSprite(glow, agent.color, 2.4)
          const beam = beamLine(agent.color)
          const packets = Array.from({ length: PACKETS_PER_AGENT }, () => {
            const packet = glowSprite(glow, agent.color, 0.55)
            world.add(packet)
            return packet
          })
          orbit.add(planet, halo)
          world.add(beam)
          return { planet, halo, beam, packets, radius: 5 + i * 0.9, speed: 0.22 - i * 0.025, phase: i * 1.25, color: new THREE.Color(agent.color) }
        })

        // Headlines orbiting as glass cards
        const cards = live.current.headlines.slice(0, MAX_HEADLINE_CARDS).map((headline, i) => {
          const [texture, aspect] = holoCard(headline, palette[i % palette.length])
          const card = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, color: token('--scene-mute') }))
          card.scale.set(0.62 * aspect, 0.62, 1)
          world.add(card)
          return card
        })

        const raycaster = new THREE.Raycaster()
        const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
        const inverse = new THREE.Matrix4()
        const localRay = new THREE.Ray()
        const hit = new THREE.Vector3()
        const worldPoint = new THREE.Vector3()

        const frame = (dt: number, t: number) => {
          shock.now = t
          if (custom?.update(dt, t, camera)) shock.startedAt = t
          if (live.current.pulse !== lastPulse) {
            lastPulse = live.current.pulse
            shock.startedAt = t
          }
          const since = t - shock.startedAt
          const states = live.current.agents

          coreMaterial.uniforms.uTime.value = t
          coreMaterial.uniforms.uFlash.value = Math.max(0, 1 - since * 2.5) * 0.9
          vortexMaterial.uniforms.uTime.value = t
          vortexMaterial.uniforms.uWave.value = since < SHOCK_SECONDS ? since * 7 : 99
          wave.scale.setScalar(0.5 + since * 7)
          ;(wave.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - since / 2)

          const beat = 1 + Math.pow(Math.max(0, Math.sin(t * 2.4)), 10) * 0.25 + Math.max(0, 1 - since * 3) * 0.4
          core.scale.setScalar(beat)
          aura.scale.setScalar(8 * beat)
          core.rotation.y += dt * 0.35
          cage.rotation.y += dt * 0.35
          atom.rotation.y += dt * ATOM_SPIN
          stars.rotation.y += dt * 0.01

          // Pointer → a point on the vortex plane, in the vortex's own space
          raycaster.setFromCamera(pointer, camera)
          vortex.updateMatrixWorld()
          inverse.copy(vortex.matrixWorld).invert()
          localRay.copy(raycaster.ray).applyMatrix4(inverse)
          const uniform = vortexMaterial.uniforms.uPointer.value as THREE.Vector3
          if (localRay.intersectPlane(floor, hit)) uniform.copy(hit)
          else uniform.set(99, 0, 0)

          fleet.forEach((member, i) => {
            const online = states[i]?.online ?? false
            const angle = member.phase + t * member.speed
            member.planet.rotation.y += dt * ORB_SPIN
            member.planet.position.set(Math.cos(angle) * member.radius, 0, Math.sin(angle) * member.radius)
            member.halo.position.copy(member.planet.position)
            const tint = online ? member.color : offline
            ;(member.planet.material as THREE.MeshBasicMaterial).color.copy(tint)
            ;(member.halo.material as THREE.SpriteMaterial).color.copy(tint)
            member.halo.scale.setScalar(online ? 2.2 + Math.sin(t * 4 + i) * 0.5 : 1)
            member.planet.getWorldPosition(worldPoint)
            world.worldToLocal(worldPoint)
            // the line ends on the centre object's shell when it has one (the hero's ends at the very middle)
            const toShell = custom?.radius ? Math.min(1, custom.radius / Math.max(1e-3, worldPoint.length())) : 0
            setLineEnd(member.beam, worldPoint)
            if (toShell > 0) {
              const at = member.beam.geometry.attributes.position as THREE.BufferAttribute
              at.setXYZ(0, worldPoint.x * toShell, worldPoint.y * toShell, worldPoint.z * toShell)
              at.needsUpdate = true
            }
            ;(member.beam.material as THREE.LineBasicMaterial).opacity = online ? 0.5 + Math.sin(t * 5 + i) * 0.25 : 0.05
            member.packets.forEach((packet, k) => {
              const along = (t * 0.6 + k / PACKETS_PER_AGENT + i * 0.17) % 1
              packet.position.copy(worldPoint).multiplyScalar(1 - along * (1 - toShell))
              packet.visible = online
              ;(packet.material as THREE.SpriteMaterial).opacity = Math.sin(along * Math.PI)
            })
          })

          cards.forEach((card, i) => {
            const angle = t * 0.09 + i * ((Math.PI * 2) / cards.length)
            card.position.set(Math.cos(angle) * 9.2, Math.sin(t * 0.5 + i) * 0.7 + (i % 2 ? 1.6 : -1.4), Math.sin(angle) * 9.2 * 0.55)
            ;(card.material as THREE.SpriteMaterial).opacity = 0.35 + 0.65 * (Math.sin(angle) * 0.5 + 0.5)
          })

          // Ease the layout and let the camera drift with the pointer
          const target = layout()
          world.position.x += (target.x - world.position.x) * 0.1
          camera.position.x += (pointer.x * 2.5 - camera.position.x) * 0.03
          camera.position.y += (3 + pointer.y * 2 - camera.position.y) * 0.03
          camera.position.z += (target.z - camera.position.z) * 0.1
          camera.lookAt(target.lookX, 0, 0)
        }
        // the centre object frees its own things when the scene goes
        return Object.assign(frame, { dispose: () => custom?.dispose() })
      },
      { fov: 50 },
    )

    return () => {
      zone.removeEventListener('pointermove', onMove)
      zone.removeEventListener('click', onClick)
      dispose()
    }
  }, [sceneKey])

  return <div ref={hostRef} className="scene-host scene-core" aria-hidden="true" />
}
