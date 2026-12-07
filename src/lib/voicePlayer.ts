import { Lipsync } from 'wawa-lipsync'

/*
  Plays speech and, while it plays, reports the mouth shape for it. One audio element is used for everything: Wawa Lipsync listens
  to the element it is first connected to, and an element can only be connected once.
*/
class VoicePlayer {
  private audio: HTMLAudioElement | null = null
  private lipsync: Lipsync | null = null
  private speaking = false
  private finishCurrent: (() => void) | null = null

  /** Plays the clip and resolves when it ends, fails or is stopped. */
  async play(clip: Blob): Promise<void> {
    this.stop()
    const audio = this.audio ?? (this.audio = new Audio())
    const url = URL.createObjectURL(clip)
    audio.src = url
    if (!this.lipsync) {
      this.lipsync = new Lipsync()
      this.lipsync.connectAudio(audio)
    }
    // Wawa Lipsync routes the sound through its own audio context, and the browser starts a context paused until it is resumed.
    // The library keeps it private, so it is reached here; without this the clip would play silently.
    await (this.lipsync as unknown as { audioContext: AudioContext }).audioContext.resume()

    await new Promise<void>((resolve) => {
      const done = () => {
        audio.removeEventListener('ended', done)
        audio.removeEventListener('error', done)
        URL.revokeObjectURL(url)
        this.speaking = false
        this.finishCurrent = null
        resolve()
      }
      this.finishCurrent = done
      audio.addEventListener('ended', done)
      audio.addEventListener('error', done)
      this.speaking = true
      audio.play().catch(done)
    })
  }

  /** Whether a clip is being said right now (dictation stops listening while XIAR speaks, so it does not write down her voice). */
  get isSpeaking(): boolean {
    return this.speaking
  }

  /**
    How loud the voice is right now (0 to 1) and, in `bars`, how much sound there is in each slice of the voice from low to high (each 0 to 1).
    Everything is 0 when nothing is being said. Call once per frame; it only reads the sound and changes nothing (the XIAR orb uses it).
  */
  levels(bars: Float32Array): number {
    const analyser = this.speaking ? (this.lipsync as unknown as { analyser?: AnalyserNode } | null)?.analyser : undefined
    if (!analyser) {
      bars.fill(0)
      return 0
    }
    if (this.spectrum.length !== analyser.frequencyBinCount) this.spectrum = new Uint8Array(analyser.frequencyBinCount)
    analyser.getByteFrequencyData(this.spectrum)
    const hertzPerBin = (analyser.context.sampleRate / 2) / this.spectrum.length
    // slices spaced like hearing is (low voices get narrow slices, high ones wide), from 80 Hz to 7 kHz
    const low = Math.log(80)
    const high = Math.log(7000)
    let total = 0
    for (let i = 0; i < bars.length; i += 1) {
      const from = Math.max(1, Math.floor(Math.exp(low + ((high - low) * i) / bars.length) / hertzPerBin))
      const to = Math.max(from + 1, Math.ceil(Math.exp(low + ((high - low) * (i + 1)) / bars.length) / hertzPerBin))
      let sum = 0
      for (let b = from; b < to && b < this.spectrum.length; b += 1) sum += this.spectrum[b]
      bars[i] = sum / (to - from) / 255
      total += bars[i]
    }
    return Math.min(1, (total / bars.length) * 2.2)
  }

  private spectrum = new Uint8Array(0)

  /** Stops whatever is playing. */
  stop(): void {
    if (!this.finishCurrent) return
    this.audio?.pause()
    this.finishCurrent()
  }

  /**
    What the mouth should do for this moment, or null when nothing is being said. `viseme` is the mouth shape (`viseme_aa`,
    `viseme_PP`, ...) and `volume` how loud the sound is, which drives a model that only has an open-mouth shape. Call once per frame.
  */
  mouth(): { viseme: string; volume: number } | null {
    if (!this.speaking || !this.lipsync) return null
    this.lipsync.processAudio()
    return { viseme: this.lipsync.viseme, volume: this.lipsync.features?.volume ?? 0 }
  }
}

export const voicePlayer = new VoicePlayer()
