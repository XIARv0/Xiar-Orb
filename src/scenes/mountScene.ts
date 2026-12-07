import * as THREE from 'three'
import { cssNumber } from '../styles/cssVar'
import { motionFrame, cancelMotionFrame, motionNow } from '../lib/desktopState'

/*
  Shared plumbing for every decorative 3D scene (Mission Control hero, backdrop, panels).

  A scene gets its own fully transparent WebGL canvas filling a host element, so whatever is
  behind it (page background, light or dark) shows through. The helper owns the renderer,
  sizing, the animation loop and full disposal. Robustness rules:
    - the loop only runs while the host is on screen (IntersectionObserver) and the tab is visible;
    - pixel ratio and frame rate are capped by the `--scene-dpr-max` / `--scene-fps-max` tokens;
    - with "reduce motion" on, a single still frame is drawn instead of animating;
    - if WebGL is unavailable or the context is lost, the scene simply stops (callers may react).
*/

/**
 * What a scene builds: add objects to the scene, return the per-frame update. `redraw` renders one
 * frame immediately, for scenes that finish loading after the first frame (and for "reduce motion",
 * where nothing animates).
 */
export type SceneBuilder = (
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  renderer: THREE.WebGLRenderer,
  redraw: () => void,
) => FrameUpdate
/** Per-frame update. A scene that owns extra resources (textures, listeners) can attach a `dispose` callback. */
export type FrameUpdate = ((dt: number, time: number) => void) & { dispose?: () => void }

export interface MountOptions {
  fov?: number
  /** Called when WebGL cannot start or the context is lost. */
  onUnavailable?: () => void
  /** draw one still picture and do not animate (the person turned motion off) */
  still?: boolean
}

const MAX_FRAME_SECONDS = 0.05

/** Frees a texture's GPU copy and, when its picture is a decoded image (the textures of a loaded model), the decoded picture itself. */
function releaseTexture(texture: THREE.Texture) {
  const image = texture.image as { close?: () => void } | null
  texture.dispose()
  if (image && typeof image.close === 'function') image.close()
}

function disposeScene(scene: THREE.Scene) {
  scene.traverse((node) => {
    const object = node as THREE.Mesh
    object.geometry?.dispose()
    const materials = Array.isArray(object.material) ? object.material : object.material ? [object.material] : []
    for (const material of materials) {
      // every texture of the material, not only its colour map: a loaded character has normal, roughness and other maps, and their
      // pictures stay in memory until released
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) releaseTexture(value)
      }
      material.dispose()
    }
  })
}

/** Mounts a scene into `host`. Returns the disposer. */
export type SceneHandle = (() => void) & { setPaused: (paused: boolean) => void }

export function mountScene(host: HTMLElement, build: SceneBuilder, options: MountOptions = {}): SceneHandle {
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  } catch {
    host.dataset.rendererUnavailable = 'true'
    options.onUnavailable?.()
    return Object.assign(() => {}, { setPaused: () => {} })
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cssNumber('--scene-dpr-max', 1.5)))
  renderer.setClearColor(0x000000, 0)
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'
  host.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(options.fov ?? 60, 1, 0.1, 400)
  const redraw = () => renderer.render(scene, camera)
  const update = build(scene, camera, renderer, redraw)

  const reducedMotion = options.still === true || window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const minFrameMs = 1000 / Math.max(1, cssNumber('--scene-fps-max', 60))
  let raf = 0
  let lastTick = motionNow()
  let lastDraw = 0
  let onScreen = true
  let lost = false
  let paused = false   // XIAR: held still on its last frame (the pop-up is open) to save CPU

  const tick = (now: number) => {
    raf = motionFrame(tick)
    if (now - lastDraw < minFrameMs - 1) return
    lastDraw = now
    const clock = motionNow()   // stands still while the Animation switch is off: the scene keeps drawing, nothing moves
    const dt = Math.min(MAX_FRAME_SECONDS, Math.max(0, (clock - lastTick) / 1000))
    lastTick = clock
    update(dt, clock / 1000)
    renderer.render(scene, camera)
  }

  const start = () => {
    if (raf || reducedMotion || lost || !onScreen || paused) return
    lastTick = motionNow()
    raf = motionFrame(tick)
  }
  const stop = () => {
    cancelMotionFrame(raf)
    raf = 0
  }

  const resize = () => {
    const width = Math.max(1, host.clientWidth)
    const height = Math.max(1, host.clientHeight)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    if (reducedMotion) {
      update(0, 0)
      renderer.render(scene, camera)
    } else if (paused) {
      renderer.render(scene, camera)   // resizing clears the canvas; redraw the held frame
    }
  }
  resize()
  const sizeObserver = new ResizeObserver(resize)
  sizeObserver.observe(host)

  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    if (onScreen) start()
    else stop()
  })
  visibility.observe(host)

  const onContextLost = (event: Event) => {
    event.preventDefault()
    lost = true
    stop()
    host.dataset.rendererUnavailable = 'true'
    options.onUnavailable?.()
  }
  renderer.domElement.addEventListener('webglcontextlost', onContextLost)

  start()

  const dispose = () => {
    stop()
    sizeObserver.disconnect()
    visibility.disconnect()
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
    update.dispose?.()
    disposeScene(scene)
    renderer.dispose()
    renderer.forceContextLoss()
    renderer.domElement.remove()
  }
  return Object.assign(dispose, {
    setPaused: (value: boolean) => {
      paused = value
      if (value) {
        stop()
        renderer.render(scene, camera)
      } else start()
    },
  })
}
