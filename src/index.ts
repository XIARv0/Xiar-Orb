import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import XiarOrbStage from './orb/XiarOrbStage'
import './styles/orb-tokens.css'

export { default as XiarOrb } from './orb/XiarOrb'
export { default as XiarOrbStage } from './orb/XiarOrbStage'
export { voicePlayer } from './lib/voicePlayer'

/**
  Puts the XIAR orb inside any element (give it a size and `position: relative`), without needing React in your page.
  Returns a function that removes it again. Make it talk with `voicePlayer.play(audioBlob)`.
*/
export function mountXiarOrb(element: HTMLElement, options: { gain?: number; shockwave?: number; zoomButtons?: boolean } = {}): () => void {
  const root = createRoot(element)
  root.render(createElement(XiarOrbStage, options))
  return () => root.unmount()
}
