import { useEffect, useMemo, useRef } from 'react'
import NeuralCore, { type CoreAgent } from '../scenes/NeuralCore'
import { orbCentre, type OrbLive } from './orbCentre'

/*
  The XIAR orb, shown the way the Mission Control hero shows its core: the hero's own scene (NeuralCore) with the orb as its centre object.
  The nebula, stars, particle donut, shockwave, agent gems with their lines and pulses, headlines and camera are all the hero's code; only the
  centre differs (see orbCentre.ts).

  `zoom` is how far back the camera sits (1 = normal, smaller = closer).
  `gain` makes the orb more or less sensitive to the voice (1 = as is). `shockwave` is how easily her voice sets off the hero's shockwave
  (0 = never, 1 = a clear word, 3 = almost any sound): there it goes out when you click; here it goes out when she speaks.
*/
export default function XiarOrb({ gain = 1, shockwave = 1, zoom = 1, agents = [], headlines = [] }: { gain?: number; shockwave?: number; zoom?: number; agents?: CoreAgent[]; headlines?: string[] }) {
  const live = useRef<OrbLive>({ gain, shockwave, zoom })
  useEffect(() => {
    live.current = { gain, shockwave, zoom }
  })
  const centre = useMemo(() => orbCentre(live), [])
  return <NeuralCore agents={agents} headlines={headlines} pulse={0} centre={centre} />
}
