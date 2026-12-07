import { cursorPosition, getCurrentWindow } from '@tauri-apps/api/window'
import { inDesktop } from '../lib/invoke'

/*
  Where the orb is looking: the direction from the orb to the mouse pointer, so its red core can turn toward it.
  In the desktop app this follows the pointer anywhere on the screen, even outside the XIAR window; in a plain browser it follows the pointer
  over the page. `reach` is how far away (in screen pixels) the pointer has to be for the orb to look all the way toward it.
*/

export interface Gaze {
  /** The direction to look in: x to the right and y up, no longer than 1 in all. */
  read: () => [number, number]
  stop: () => void
}

const POLL_MS = 33
const WINDOW_REFRESH_MS = 400

export function watchGaze(element: HTMLElement, reach: number): Gaze {
  let x = 0
  let y = 0
  const set = (dx: number, dy: number) => {
    const length = Math.hypot(dx, dy) / reach
    const scale = length > 1 ? 1 / length : 1
    x = (dx / reach) * scale
    y = (-dy / reach) * scale
  }

  if (!inDesktop()) {
    const move = (event: PointerEvent) => {
      const box = element.getBoundingClientRect()
      set(event.clientX - (box.left + box.width / 2), event.clientY - (box.top + box.height / 2))
    }
    window.addEventListener('pointermove', move)
    return { read: () => [x, y], stop: () => window.removeEventListener('pointermove', move) }
  }

  const win = getCurrentWindow()
  let stopped = false
  // if the pointer can not be read from the whole screen, the orb still follows it over this window
  let screenWide = true
  const move = (event: PointerEvent) => {
    if (screenWide) return
    const box = element.getBoundingClientRect()
    set(event.clientX - (box.left + box.width / 2), event.clientY - (box.top + box.height / 2))
  }
  window.addEventListener('pointermove', move)
  let origin = { x: 0, y: 0, scale: 1 }
  let originAt = 0
  const poll = async () => {
    if (stopped) return
    try {
      const now = performance.now()
      if (now - originAt > WINDOW_REFRESH_MS) {
        const [inner, scale] = await Promise.all([win.innerPosition(), win.scaleFactor()])
        origin = { x: inner.x, y: inner.y, scale }
        originAt = now
      }
      const cursor = await cursorPosition()
      const box = element.getBoundingClientRect()
      // the cursor and the window are in physical pixels; the page is in CSS pixels
      const centreX = origin.x + (box.left + box.width / 2) * origin.scale
      const centreY = origin.y + (box.top + box.height / 2) * origin.scale
      set((cursor.x - centreX) / origin.scale, (cursor.y - centreY) / origin.scale)
      screenWide = true
    } catch {
      /* the window is closing, or the pointer can not be read from the screen: follow it over this window instead */
      screenWide = false
    }
    if (!stopped) window.setTimeout(() => void poll(), POLL_MS)
  }
  void poll()
  return {
    read: () => [x, y],
    stop: () => {
      stopped = true
      window.removeEventListener('pointermove', move)
    },
  }
}
