// core.js: what every Fellowship control shares. tools/build.mjs stamps it into each control file,
// after that file's own ART, CUTS and FONTS tables. Edit it here, then run `node tools/build.mjs`.
//
// Several control files can sit on one page. Each carries its own copy of this code, and they meet
// through one object, window.Fellowship: one sound switch, one audio context, one lighting pass.
const G = (window.Fellowship ??= {})
const S = (G._ ??= { muted: !!G.muted, mixers: new Set(), ctx: null, quiet: false, live: new Set() })
if (!Object.getOwnPropertyDescriptor(G, 'muted')?.get) {
  Object.defineProperties(G, {
    // Fellowship.muted = true silences every control on the page. Set it back to false to restore them.
    muted: {
      enumerable: true,
      get: () => S.muted,
      set(v) {
        v = !!v
        if (S.muted === v) return
        S.muted = v
        S.mixers.forEach((f) => f(!v))
      },
    },
    toggleSound: { value: () => (G.muted = !G.muted) },
    // True while a Silent Watch on the page is switched on.
    quiet: { enumerable: true, get: () => S.quiet },
  })
}
// The art for this control, by the path it had in the working folder.
const asset = (path) => ART[path]
// One audio context for the page. Browsers only start it after a tap or a key press.
const audioContext = () => (S.ctx ??= new AudioContext())
// Tell a kit when the page-wide sound switch moves.
const onSound = (fn) => {
  S.mixers.add(fn)
  if (S.muted) fn(false)
}
// Each kit lists its tuning values as [value, min, max, step]. The shipped controls use the values.
const tuned = (schema) => Object.fromEntries(Object.entries(schema).map(([k, v]) => [k, v[0]]))
// The typefaces a control letters its canvas with, registered once per page.
for (const [family, [uri, style]] of Object.entries(FONTS)) {
  if (![...document.fonts].some((f) => f.family === family)) {
    const face = new FontFace(family, `url(${uri})`, { style })
    document.fonts.add(face)
    face.load().catch(() => {})
  }
}
// Plays the recorded effects in CUTS. A group name cuts off the last sound in that group.
class KitRecordings {
  constructor(ctx, bus) {
    this.ctx = ctx
    this.bus = bus
    this.buffers = new Map()
    this.voices = new Set()
    this.groups = new Map()
    this.epoch = 0
  }
  decode(name) {
    if (!this.buffers.has(name)) {
      const data = Uint8Array.from(atob(CUTS[name].split(',')[1]), (c) => c.charCodeAt(0))
      this.buffers.set(name, this.ctx.decodeAudioData(data.buffer))
    }
    return this.buffers.get(name)
  }
  stop(group, fade = 0.024) {
    const t = this.ctx.currentTime
    if (group) this.groups.set(group, (this.groups.get(group) || 0) + 1)
    else this.epoch++
    for (const voice of this.voices) {
      if (group && voice.group !== group) continue
      voice.g.gain.cancelScheduledValues(t)
      voice.g.gain.setTargetAtTime(0, t, fade / 4)
      voice.src.stop(t + fade)
      this.voices.delete(voice)
    }
  }
  async play(name, gain = 0.5, rate = 1, pan = 0, delay = 0, group = '', bus = this.bus) {
    if (!CUTS[name] || gain <= 0) return
    if (group) this.stop(group)
    const ctx = this.ctx,
      t = ctx.currentTime + delay,
      epoch = this.epoch,
      request = this.groups.get(group)
    const buffer = await this.decode(name)
    if (this.epoch !== epoch || request !== this.groups.get(group)) return
    const src = ctx.createBufferSource(),
      g = ctx.createGain(),
      p = ctx.createStereoPanner()
    src.buffer = buffer
    src.playbackRate.value = rate
    g.gain.value = gain
    p.pan.value = Math.max(-1, Math.min(1, pan))
    src.connect(g).connect(p).connect(bus)
    const voice = { src, g, group }
    this.voices.add(voice)
    src.onended = () => this.voices.delete(voice)
    src.cueName = name
    ;(S.played ??= []).push(name)
    src.start(Math.max(ctx.currentTime, t), 0)
  }
}
