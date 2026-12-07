# XIAR Orb

![The XIAR Orb demo: a glass orb with a red eye and gold HUD rings floating in a particle field](docs/screenshot.png)

The animated XIAR orb: a 3D glass orb with a circuit skin, streams of 0s and 1s, a glowing eye that follows your mouse, two turning HUD rings, and ripples and a shockwave that react to voice. It sits in its own particle and nebula scene. Built with three.js.

Copyright (c) 2026 Donald Nadeau Jr. (SyberShot). From the XIAR V0 project. Licensed under the [Apache License 2.0](LICENSE).

## Just look at it

Open `XIAR-Orb.html` (the same file as `html/index.html`) in Chrome, Edge or Firefox. It's one self-contained file, so you don't need an install or an internet connection.

- Move the mouse and the eye follows it.
- Scroll, or use the − and + buttons, to zoom.
- Click **Play an audio file**, or drop any audio file (a voice clip works best) onto the page, and the orb reacts to the sound.

## Use it in your own project

Copy this folder into your project (or `npm install ./xiar-orb`). It needs `react`, `react-dom` and `three`.

Without React:

```js
import { mountXiarOrb, voicePlayer } from 'xiar-orb'
import 'xiar-orb/lib/xiar-orb.css'

// the element needs a size and position: relative
const remove = mountXiarOrb(document.getElementById('orb'), { gain: 0.4, shockwave: 0.9 })
await voicePlayer.play(audioBlob)   // the orb reacts while this plays
```

With React:

```jsx
import { XiarOrbStage, voicePlayer } from 'xiar-orb'
import 'xiar-orb/lib/xiar-orb.css'

<div style={{ position: 'relative', height: 500 }}><XiarOrbStage /></div>
```

Options:

- `gain` sets how strongly it reacts to sound. 1 is full strength.
- `shockwave` sets how easily a loud sound fires the shockwave. 0 turns it off.
- `zoomButtons` shows or hides the zoom buttons.

## Restyle it

Every colour, speed and size is a CSS variable in `src/styles/orb-tokens.css`, for example `--orb-core`, `--orb-gold`, `--orb-ring-spin` and `--orb-digit-columns`. Change them and rebuild, or override them in your own CSS.

## Rebuild

```
npm install
npm run dev     # live demo
npm run build   # makes lib/ (for projects) and html/index.html (the one-file demo)
```

## What's inside

- `src/orb/` holds the orb: its shaders, the circuit and ring textures, the eye's mouse tracking, and the components.
- `src/scenes/` holds the scene around it: the particles, nebula, stars, shockwave and camera.
- `src/lib/voicePlayer.ts` plays audio and measures it so the orb can react.

## License

Apache License 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). You're free to use, change and share the orb, including in commercial projects, as long as you keep the copyright and license notices.
