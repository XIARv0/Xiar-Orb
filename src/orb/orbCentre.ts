import * as THREE from 'three'
import { voicePlayer } from '../lib/voicePlayer'
import type { CentreFactory } from '../scenes/NeuralCore'
import { cssNumber, cssVar } from '../styles/cssVar'
import { buildCircuitTexture } from './circuitTexture'
import { watchGaze } from './gaze'
import { BARS, HISTORY, TOP_BARS, orbFragment, orbVertex, shellFragment } from './orbShader'
import { RING_EXTENT, buildRingTexture } from './ringTexture'

/*
  The XIAR orb as the centre object of the Mission Control hero scene (scenes/NeuralCore.tsx). The hero draws everything else (the nebula, the
  stars, the particle donut, the shockwave, the agent gems with their lines and pulses, the headlines and the camera); this draws only what is
  at its middle: a glass globe that shows when she speaks. It listens to the same voice player that plays her replies (lib/voicePlayer.ts), so
  whatever she says through it, the orb answers with ripples from the eye and the analysers. All colours and sizes come from the --orb-* tokens.

  The orb is built with a globe radius of 1 and drawn this many times bigger in the hero's world, which puts the outer edge of its ring layers
  (1.4) where the hero's own atom rings are (3.2).
*/
const ORB_SCALE = 2.3
/** The glass shell's radius (the globe is 1): the lines from the agent gems end on it. */
const SHELL_RADIUS = 1.035
/** The ring layers reach this far (the globe is 1). */
const RING_REACH = 1.4
/** How much clear space the particle donut keeps round the ring layers (in the hero's units). */
const BREATHING_ROOM = 0.6
/** The shockwave waits this long before it can fire again (seconds). */
const SHOCK_COOLDOWN = 1.4

const ATTACK = 0.55
const RELEASE = 0.1
const HALF = BARS / 2

/** What the page can change while the orb is showing. */
export interface OrbLive {
  /** How sensitive the orb is to the voice (1 = as is). */
  gain: number
  /** How easily her voice sets off the hero's shockwave (0 = never, 1 = a clear word, 3 = almost any sound). */
  shockwave: number
  /** How far back the camera sits compared to normal (1 = normal, smaller = closer): the zoom. */
  zoom?: number
}

/** The two digits the globe is covered in, drawn once into a small picture the shader reads. */
function glyphTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.clearRect(0, 0, 128, 64)
    ctx.fillStyle = cssVar('--orb-glyph')
    ctx.font = `700 54px ${cssVar('--font-mono') || 'monospace'}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('0', 32, 34)
    ctx.fillText('1', 96, 34)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.minFilter = THREE.LinearFilter
  texture.generateMipmaps = false
  return texture
}

const color = (name: string) => new THREE.Color(cssVar(name))

/** Makes the hero's centre object: the XIAR orb. */
export function orbCentre(live: { current: OrbLive }): CentreFactory {
  return (world, host, renderer) => {
    const root = new THREE.Group()
    root.scale.setScalar(ORB_SCALE)
    world.add(root)

    const rippleSeconds = cssNumber('--orb-ripple-seconds', 1.4)
    const glyphs = glyphTexture()
    const history = new Float32Array(HISTORY)
    const barValues = new Float32Array(BARS)
    const topValues = new Float32Array(TOP_BARS)
    const uniforms = {
      uTime: { value: 0 },
      uLevel: { value: 0 },
      uHistory: { value: history },
      uBars: { value: barValues },
      uTop: { value: topValues },
      uGaze: { value: new THREE.Vector2(0, 0) },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uScanPitch: { value: cssNumber('--orb-scan-pitch', 4) },
      uScanLit: { value: cssNumber('--orb-scan-lit', 0.25) },
      uBarLit: { value: color('--orb-bar-lit') },
      uBarGlow: { value: cssNumber('--orb-bar-glow', 3.5) },
      uScanDim: { value: cssNumber('--orb-scan-dim', 0.03) },
      uDiamondMin: { value: cssNumber('--orb-diamond-min-opacity', 0.1) },
      uDiamondMax: { value: cssNumber('--orb-diamond-max-opacity', 0.9) },
      uRippleOpacity: { value: cssNumber('--orb-ripple-opacity', 0.35) },
      uColumns: { value: cssNumber('--orb-digit-columns', 26) },
      uRippleSeconds: { value: rippleSeconds },
      uRings: { value: cssNumber('--orb-ripple-rings', 5) },
      uDeep: { value: color('--orb-deep') },
      uDigits: { value: color('--orb-digits') },
      uRipple: { value: color('--orb-ripple') },
      uBarColor: { value: color('--orb-bars') },
      uCore: { value: color('--orb-core') },
      uGlass: { value: color('--orb-glass') },
      uGlyphs: { value: glyphs },
    }
    const circuit = buildCircuitTexture()
    const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({ uniforms, vertexShader: orbVertex, fragmentShader: orbFragment }))
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(SHELL_RADIUS, 64, 48),
      new THREE.ShaderMaterial({
        uniforms: { uGlass: uniforms.uGlass, uLevel: uniforms.uLevel, uTime: uniforms.uTime, uGaze: uniforms.uGaze, uCircuit: { value: circuit }, uOpacity: { value: cssNumber('--orb-circuit-opacity', 0.65) } },
        vertexShader: orbVertex,
        fragmentShader: shellFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    globe.renderOrder = 0
    shell.renderOrder = 2

    // ---- two tilted HUD ring layers, both in one rig that turns as a whole toward where the eye looks (the mouse)
    const ringRig = new THREE.Group()
    ringRig.rotation.order = 'YXZ'
    const ringTextures = [buildRingTexture(0), buildRingTexture(1)]
    const ringPlane = new THREE.PlaneGeometry(RING_EXTENT * 2, RING_EXTENT * 2)
    const ringLayers = ringTextures.map((map, i) => {
      const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
      const disc = new THREE.Mesh(ringPlane, material)
      disc.renderOrder = 3
      const tilt = new THREE.Group()
      // Both rings turn about the middle of the globe, tipped the opposite way, so seen from the side they cross like an X: the top ring
      // is high at the back and low at the front, the bottom ring is low at the back and high at the front.
      const tipped = i === 0 ? cssNumber('--orb-ring-top-tilt', 0.8) : cssNumber('--orb-ring-bottom-tilt', 0.84)
      tilt.rotation.x = i === 0 ? -tipped : tipped
      tilt.add(disc)
      ringRig.add(tilt)
      return { disc, material }
    })
    root.add(globe, shell, ringRig)

    const slices = new Float32Array(HALF)
    let level = 0
    let sinceSample = 0
    const sampleEvery = rippleSeconds / (HISTORY - 1)
    const ringTurn = cssNumber('--orb-ring-spin', 1.2) * ((Math.PI * 2) / 60)
    const gaze = watchGaze(host, cssNumber('--orb-gaze-reach', 700))
    const looking = new THREE.Vector2(0, 0)
    const lookEase = cssNumber('--orb-gaze-ease', 0.12)
    let wasLoud = false
    let lastShock = -10

    return {
      // the line from each agent gem ends on the glass shell, and the particle donut keeps clear of the ring layers
      radius: SHELL_RADIUS * ORB_SCALE,
      get cameraDistance() {
        return cssNumber('--orb-camera-distance', 7.5) * (live.current.zoom ?? 1)
      },
      clearance: RING_REACH * ORB_SCALE + BREATHING_ROOM,
      update: (dt, t, camera) => {
        // the orb always faces the camera, as it did when it was drawn on its own
        root.lookAt(camera.position)

        const g = live.current.gain
        const raw = Math.min(1, voicePlayer.levels(slices) * g * 1.4)
        level += (raw - level) * (raw > level ? ATTACK : RELEASE)

        // each slice of the voice drives two bars, mirrored round the globe; the high slices are quieter in speech, so they are lifted
        for (let i = 0; i < HALF; i += 1) {
          const target = Math.min(1, slices[i] * g * (1.2 + i * 0.16))
          const rate = target > barValues[i] ? ATTACK : RELEASE
          const value = barValues[i] + (target - barValues[i]) * rate
          barValues[i] = value
          barValues[BARS - 1 - i] = value
        }

        // the six front bars, three matching pairs (mirrored): columns 3 and 4 in the middle are the tallest, 2 and 5 reach less high, 1 and 6
        // reach the least. Each pair follows a part of the voice, and its height is held under its own ceiling, so the order always holds.
        const pair = (from: number) => Math.min(1, ((slices[from] + slices[from + 1]) / 2) * g * (1.3 + from * 0.14))
        const ceilings = [cssNumber('--orb-bar-middle-max', 1), cssNumber('--orb-bar-inner-max', 0.7), cssNumber('--orb-bar-outer-max', 0.4)]
        const groups = [pair(2), pair(4), pair(6)]
        for (let i = 0; i < 3; i += 1) {
          const target = groups[i] * ceilings[i]
          const rate = target > topValues[2 - i] ? ATTACK : RELEASE
          const value = topValues[2 - i] + (target - topValues[2 - i]) * rate
          topValues[2 - i] = value
          topValues[3 + i] = value
        }

        // the ripples: remember how loud she was, newest first, so what leaves the centre now travels out to the shell
        sinceSample += dt
        while (sinceSample >= sampleEvery) {
          sinceSample -= sampleEvery
          history.copyWithin(1, 0, HISTORY - 1)
          history[0] = level
        }

        const [lx, ly] = gaze.read()
        looking.x += (lx - looking.x) * lookEase
        looking.y += (ly - looking.y) * lookEase
        uniforms.uGaze.value.copy(looking)
        // the rings turn with the eye: the front of the rig swings to the spot the eye is looking toward
        const gx = looking.x * 0.42
        const gy = looking.y * 0.42
        ringRig.rotation.set(-Math.asin(Math.max(-1, Math.min(1, gy))), Math.atan2(gx, Math.sqrt(Math.max(0, 1 - gx * gx - gy * gy))), 0)
        uniforms.uPixelRatio.value = renderer.getPixelRatio()
        // the ring layers turn slowly in opposite directions and brighten with her voice
        ringLayers[0].disc.rotation.z += dt * ringTurn
        ringLayers[1].disc.rotation.z -= dt * ringTurn * 1.35
        for (const layer of ringLayers) layer.material.opacity = 0.5 + 0.5 * level
        uniforms.uTime.value += dt
        uniforms.uLevel.value = level

        // the hero's shockwave goes out when her voice rises past the level the slider sets (as a new wave leaves the eye), then waits a moment
        const sensitivity = live.current.shockwave
        const loud = level > (sensitivity > 0 ? 0.45 / sensitivity : Infinity)
        const fire = loud && !wasLoud && t - lastShock > SHOCK_COOLDOWN
        if (fire) lastShock = t
        wasLoud = loud
        return fire
      },
      dispose: () => {
        gaze.stop()
        glyphs.dispose()
        circuit.dispose()
        ringPlane.dispose()
        for (const layer of ringLayers) layer.material.dispose()
        for (const texture of ringTextures) texture.dispose()
        globe.geometry.dispose()
        shell.geometry.dispose()
        ;(globe.material as THREE.Material).dispose()
        ;(shell.material as THREE.Material).dispose()
      },
    }
  }
}
