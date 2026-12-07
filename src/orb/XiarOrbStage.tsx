import { useEffect, useRef, useState } from 'react'
import XiarOrb from './XiarOrb'
import { cssNumber } from '../styles/cssVar'
import './XiarOrbStage.css'

/*
  The XIAR orb on its own stage, the way the XIAR pop-up shows it: the mouse wheel over it, and the two small buttons at the bottom,
  zoom in and out. The orb reacts to any sound played through `voicePlayer` (see src/index.ts).
*/
export default function XiarOrbStage({ gain = cssNumber('--orb-popup-gain', 0.4), shockwave = cssNumber('--orb-popup-shockwave', 0.9), zoomButtons = true }: { gain?: number; shockwave?: number; zoomButtons?: boolean }) {
  const [zoom, setZoom] = useState(1)
  const box = useRef<HTMLDivElement>(null)
  const nearest = cssNumber('--orb-zoom-min', 0.4)
  const farthest = cssNumber('--orb-zoom-max', 2.2)
  const step = cssNumber('--orb-zoom-step', 1.15)
  const clamp = (value: number) => Math.min(farthest, Math.max(nearest, value))

  useEffect(() => {
    const element = box.current
    if (!element) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      setZoom((z) => clamp(event.deltaY > 0 ? z * step : z / step))
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div ref={box} className="xiar-scene">
      <XiarOrb gain={gain} shockwave={shockwave} zoom={zoom} />
      {zoomButtons && (
        <div className="xiar-zoom">
          <button type="button" className="xiar-zoom-button" aria-label="Zoom out" onClick={() => setZoom((z) => clamp(z * step))}>−</button>
          <button type="button" className="xiar-zoom-button" aria-label="Zoom in" onClick={() => setZoom((z) => clamp(z / step))}>+</button>
        </div>
      )}
    </div>
  )
}
