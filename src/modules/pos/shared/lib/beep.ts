let ctx: AudioContext | undefined

/** A short beep for an item added to the cart. Made with Web Audio, so there is no sound file; if the browser has not allowed sound yet, it stays silent. */
export function beep() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === "suspended") void ctx.resume().catch(() => undefined)
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const t = ctx.currentTime
    osc.type = "sine"
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.15, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.1)
  } catch {
    // No audio support: the item is still added.
  }
}
