/* Independent Fellowship controls. Parts are orthographic Cycles renders at 3x. */
;(() => {
  'use strict'
  // One file per control: KIND is the one this file was built for.
  // Every mechanism on the page shares one list, so the Silent Watch can reach the others.
  const HOSTED = true,
    images = new Map(),
    live = S.live
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const litCases = new Set(['ward', 'gallop', 'furnace', 'rally'])
  const finishes = typeof KitSurface === 'undefined' ? null : KitSurface.pass
  const movingAtRest = new Set([...litCases, 'bell', 'rain', 'archive', 'focus'])
  const visible =
    window.IntersectionObserver &&
    new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        target.inView = isIntersecting
        if (isIntersecting) target.wake()
      }
    })
  const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v)),
    pi = Math.PI,
    tau = 2 * pi,
    { sin, cos } = Math
  const clock = () => performance.now() * 0.001
  const timecode = (n) => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0')
  const T = tuned(
    {
      gain: [0.62, 0, 1, 0.01],
      spring: [21, 12, 35, 0.5],
      damping: [0.76, 0.55, 1.2, 0.01],
      glow: [1, 0, 2, 0.05],
      depth: [1, 0, 2, 0.05],
      reflections: [1, 0, 2, 0.05],
      particles: [1, 0, 2, 0.05],
    },
  )
  const tune = [
    247, 330, 370, 415, 494, 415, 370, 330, 277, 247, 330, 370, 494, 554, 659, 554, 494, 415, 370, 330, 415,
    494, 554, 494, 415, 370, 330, 277, 247, 330, 247,
  ]
  function load(name, useMaps) {
    if (!images.has(name)) {
      const img = new Image()
      const ready = new Promise((yes, no) => {
        img.onload = yes
        img.onerror = no
      })
      // Each vertical strip has three moving-light passes plus any local light sources.
      const strip = new Image()
      const stripless = ['charger', 'ingot'].includes(name)
      const lit =
        stripless ||
        new Promise((yes) => {
          strip.onload = () => yes(true)
          strip.onerror = () => yes(false)
        })
      const map = useMaps && finishes ? new Image() : null
      if (map) map.src = asset('surface/' + name + '.webp')
      images.set(name, {
        img,
        strip,
        map,
        ready: Promise.all([ready, lit, map?.decode().catch(() => false)]),
      })
      img.src = asset('parts/' + name + '.webp')
      if (!stripless) strip.src = asset('light/' + name + '.webp') || 'data:,'
    }
    return images.get(name).ready
  }
  const sound = (() => {
    let ctx,
      bank,
      master,
      mix,
      wind,
      enabled = true
    // In the collection the Watch controls background activity. Its
    // standalone demo retains the original set-wide silence switch.
    const blocked = () => !enabled || (S.quiet && !HOSTED)
    const begin = () => {
      if (blocked() || !window.AudioContext) return false
      if (!ctx) {
        ctx = audioContext()
        mix = ctx.createGain()
        const comp = (master = ctx.createDynamicsCompressor())
        if (typeof KitRecordings !== 'undefined') bank = new KitRecordings(ctx, mix)
        comp.threshold.value = -15
        mix.gain.value = T.gain
        mix.connect(comp).connect(ctx.destination)
        if (!HOSTED) {
          wind = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
          const samples = wind.getChannelData(0)
          for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
        }
      }
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume()
      return true
    }
    const level = () => {
      if (blocked()) bank?.stop()
      if (ctx) mix.gain.setTargetAtTime(blocked() ? 0 : T.gain, ctx.currentTime, 0.015)
    }
    const mute = () => {
      enabled = !enabled
      if (enabled) begin()
      level()
    }
    function envelope(src, dt, len, amp, pan, attack) {
      const g = ctx.createGain(),
        t = ctx.currentTime + dt,
        p = ctx.createStereoPanner()
      p.pan.value = pan
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(Math.max(0.0001, amp), t + Math.min(len * 0.6, attack))
      g.gain.exponentialRampToValueAtTime(0.0001, t + len)
      src.connect(g).connect(p).connect(mix)
      return t
    }
    function note(f, vol = 0.1, len = 0.7, dt = 0, pan = 0, bend = 1, attack = 0.008) {
      if (HOSTED || !begin()) return
      const o = ctx.createOscillator(),
        t = envelope(o, dt, len, vol, pan, attack)
      o.frequency.setValueAtTime(f, t)
      o.frequency.exponentialRampToValueAtTime(f * bend, t + len * 0.64)
      o.start(t)
      o.stop(t + len + 0.02)
    }
    function rush(hz, vol, len, dt = 0, pan = 0, attack = 0.025) {
      if (HOSTED || !begin()) return
      const src = ctx.createBufferSource(),
        b = ctx.createBiquadFilter()
      src.buffer = wind
      b.type = 'bandpass'
      b.frequency.value = hz
      b.Q.value = 0.94
      src.connect(b)
      const t = envelope(b, dt, len, vol, pan, attack)
      src.start(t, Math.max(0, 4 - len) * Math.random(), len)
    }
    function harp(f, dt = 0, v = 1, pan = 0) {
      if (HOSTED) return fx('harp', 0.21 * v, f / 414, pan, dt)
      for (let [r, k, l] of [
        [1, 0.14, 1.45],
        [2.004, 0.046, 0.94],
        [3.02, 0.023, 0.48],
        [4.01, 0.01, 0.37],
      ])
        note(f * r, v * k, l, dt, pan)
    }
    function bells(up) {
      stopGroup('bell')
      stopGroup('bellLight')
      if (up) {
        fx('belfry', 0.53, 1.49, -0.06, 0, 'bell')
        fx('crystal', 0.32, 0.91, 0.12, 0.008, 'strike')
        fx('mist', 0.104, 1.12, 0.19, 0.101, 'bellLight')
      } else fx('damp', 0.46, 1.45, -0.08, 0, 'strike')
      if (!bank) note(494, 0.12, up ? 1.7 : 0.13)
    }
    function hoof(u) {
      const pan = u * 2 - 1
      for (const [i, t] of [0, 0.094, 0.226, 0.307].entries()) {
        fx('hoof' + (1 + (i % 3)), i % 2 ? 0.36 : 0.5, 0.91 + 0.047 * i, pan, t, 'pan-' + i)
        if (!bank) note(123, 0.21, 0.15, t, pan, 0.51)
      }
    }
    function rain(u) {
      stopGroup('rain')
      stopGroup('rainHigh')
      stopGroup('rainLow')
      if (u <= 0) return
      fx('rainfall', 0.33 * u, 0.95, -0.31, 0, 'rainHigh')
      fx('torrent', 0.6 * u, 0.88 + 0.16 * u, 0.28, 0, 'rain')
      if (u > 0.94) fx('drum', 0.32, 0.48, 0.07, 0.18, 'rainLow')
      if (!bank) rush(1440, 0.32 * u, 1.1)
    }
    function horn() {
      fx('horn', 0.64, 1.03, -0.19, 0, 'horn')
      fx('distant', 0.36, 0.94, 0.38, 0.31, 'echo')
      if (!bank) note(148, 0.17, 1.5, 0, 0, 1.12, 0.07)
    }
    // Route the switch's click past the local fader. The master still gates it.
    function felt() {
      if (enabled && bank && T.gain > 0) bank.play('knock', 0.31 * T.gain, 0.87, 0, 0, 'felt', master)
    }
    function fx(name, gain = 0.5, rate = 1, pan = 0, delay = 0, group = '') {
      if (begin()) return bank?.play(name, gain, rate, pan, delay, group)
    }
    const stopGroup = (name) => bank?.stop(name)
    return {
      begin,
      level,
      stopGroup,
      mute,
      fx,
      note,
      rush,
      harp,
      bells,
      felt,
      hoof,
      rain,
      horn,
      get on() {
        return enabled
      },
    }
  })()
  function hush() {
    const silent = [...live].some((el) => el.kind === 'focus' && el.value)
    if (S.quiet !== silent) {
      S.quiet = silent
      if (S.quiet && HOSTED) {
        for (const item of live) {
          if (item.kind === 'music' && item.running) item.play()
        }
      }
      sound.level()
      document.dispatchEvent(new CustomEvent('fellowship-silence', { detail: silent }))
    }
  }
  // Label, moving parts, starting value, last index, hit width, hit height, gesture.
  const types = {
    ward: [
      'Bar the crossing',
      'west east staff',
      0,
      1,
      328,
      200,
      'Press the staff to block passage. Press again to restore the bridge.',
    ],
    gallop: [
      'Riding speed',
      'league spur charger',
      2,
      6,
      366,
      172,
      'Drag along the rail to set the pace. Tap the horse to run it again.',
    ],
    furnace: [
      'Cast into fire',
      'forgewell lip ingot',
      0,
      1,
      322,
      202,
      'Hold the ring to confirm. Release early to cancel.',
    ],
    rally: [
      'Rally the guard',
      'standard shield oliphant',
      0,
      1,
      352,
      194,
      'Sound the horn to raise five shields. Tap again to stand down.',
    ],
    bell: ['Notifications', 'yoke bell hush', 1, 1, 206, 178, 'Tap the bell to ring or damp it.'],
    reveal: ['Reveal message', 'wicket shutter', 0, 1, 305, 144, 'Hold the brass ring to lift the shutter.'],
    type: ['Text size', 'crown small medium large', 1, 2, 252, 162, 'Press a key to choose a type size.'],
    refresh: ['Refresh', 'mine links pull', 0, 1, 168, 206, 'Pull the ring down and release.'],
    timer: [
      'Timer',
      'stair tip',
      5,
      12,
      208,
      208,
      'Turn the leaf to set minutes. Tap the center to start or pause.',
    ],
    music: [
      'Playhead',
      'bough grain',
      12,
      30,
      341,
      98,
      'Slide to seek. Tap the amber disc to play or pause.',
    ],
    stereo: ['Stereo balance', 'bridle rosette', 20, 40, 334, 102, 'Move the clasp to pan the hoofbeats.'],
    rain: ['Rain volume', 'wallworks sluice dam', 38, 100, 226, 199, 'Raise the gate to hear more rain.'],
    send: ['Send signal', 'pyres strike', 0, 1, 347, 118, 'Press the arrow to light the four beacons.'],
    focus: [
      'The Silent Watch',
      'lit keep mail quiet',
      0,
      1,
      312,
      138,
      HOSTED
        ? 'Slide right to pause the harp and silence the timer. Taps still play.'
        : 'Slide the moon right to quiet the set.',
    ],
    lock: ['Gate lock', 'seam fang claw key', 0, 1, 315, 146, 'Turn the key or pull the gates apart.'],
    archive: ['Archive', 'tide sail', 0, 1, 358, 130, 'Drag the boat right to archive. Tap again to undo.'],
  }
  const switches = ['bell', 'focus', 'lock', 'archive', 'ward', 'rally'],
    ranges = ['timer', 'music', 'stereo', 'rain', 'gallop']
  const styles = `
 :host{display:inline-block;vertical-align:middle;width:min(100%,340px);aspect-ratio:420/228;position:relative;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
 :host([hidden]){display:none}
 :host([disabled]){opacity:.46}
 canvas{display:block;width:100%;height:auto;pointer-events:none}
 button{border:0;padding:0;margin:0;background:none;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);touch-action:manipulation;cursor:pointer;color:transparent;border-radius:16px}
 button:focus-visible{outline:2px solid #eed6a2;outline-offset:4px}
 button:disabled{cursor:default}
 :host([kind=timer]) button,:host([kind=bell]) button{border-radius:50%}
 :host([kind=focus]) button{border-radius:100vw}
`

  class KitControl extends HTMLElement {
    static formAssociated = true
    static get observedAttributes() {
      return ['disabled', 'value']
    }
    constructor() {
      super()
      this.form = this.attachInternals?.()
      this.attachShadow({ mode: 'open' }).innerHTML =
        `<style>${styles}</style><canvas width="1260" height="684" aria-hidden="true"></canvas>`
      this.cv = this.shadowRoot.querySelector('canvas')
      this.ctx = this.cv.getContext('2d')
      this.vel = 0
      this.count = 0
      this.lastSound = -5
      this.stamp = -1e5
      this.impact = this.stroke = this.pointerTime = -1e5
      this.lamp = this.wantLamp = -0.56
      this.tilt = this.wantTilt = 0
      this.dust = []
      this.lastTrail = -1e5
      this.stride = 0.645
      this.runUntil = -1e5
      this.press = 0
    }
    connectedCallback() {
      live.add(this)
      visible?.observe(this)
      if (this.kind) {
        if (this.kind === 'focus') this.focusClock()
        hush()
        this.update()
        this.wake()
        return
      }
      this.kind = this.getAttribute('kind')
      const [label, parts, initial, max, w, h, help] = types[this.kind]
      this.label = label
      this.help = help
      this.initial = initial
      this.max = max
      this.range = ranges.includes(this.kind)
      this.buttons = []
      const keys = this.kind === 'type'
      for (let i = 0; i < (keys ? 3 : 1); i++) {
        const b = document.createElement('button')
        b.type = 'button'
        b.disabled = this.disabled
        b.setAttribute('aria-label', keys ? `Text size ${[85, 100, 125][i]}%` : label)
        b.title = help
        b.setAttribute('aria-description', help)
        b.style.width = (keys ? 84 : w) / 4.2 + '%'
        b.style.height = h / 2.28 + '%'
        if (keys) b.style.left = 50 + ((i - 1) * 83) / 4.2 + '%'
        if (['refresh', 'rain', 'timer'].includes(this.kind)) {
          b.style.touchAction = 'none'
          b.style.cursor = this.kind === 'timer' ? 'grab' : 'ns-resize'
        } else if (this.range || ['focus', 'lock', 'archive'].includes(this.kind)) {
          b.style.touchAction = 'pan-y'
          b.style.cursor = 'ew-resize'
        }
        if (switches.includes(this.kind)) b.setAttribute('role', 'switch')
        if (this.range) {
          b.setAttribute('role', 'slider')
          b.setAttribute('aria-valuemin', '0')
          b.setAttribute('aria-valuemax', max)
          if (this.kind === 'rain') b.setAttribute('aria-orientation', 'vertical')
          b.setAttribute('aria-keyshortcuts', 'Enter Space')
        }
        b.onpointerdown = (e) => this.start(e, i)
        b.onpointermove = (e) => {
          this.aim(e)
          this.move(e)
        }
        b.onpointerenter = (e) => this.aim(e)
        b.onpointerup = (e) => this.end(e)
        b.onlostpointercapture = b.onpointercancel = (e) => this.end(e, true)
        b.onkeydown = (e) => this.key(e, i)
        b.onkeyup = (e) => {
          if (this.kind === 'furnace' && [' ', 'Enter'].includes(e.key)) this.cancelCharge()
          if (this.kind === 'reveal' && [' ', 'Enter'].includes(e.key)) this.lift(false)
        }
        b.onblur = () => {
          if (this.kind === 'furnace') this.cancelCharge()
          if (this.kind === 'reveal' && this.value) this.lift(false)
        }
        b.onclick = (e) => {
          if (!e.detail && !this.down) {
            if (this.kind === 'reveal') {
              this.lift(true)
              this.after(1700, () => this.lift(false))
            } else this.activate(i)
          }
        }
        this.shadowRoot.append(b)
        this.buttons.push(b)
      }
      this.value = this._pre ?? this.getAttribute('value') ?? initial
      this.pos = this.goal
      this.ready = Promise.all(parts.split(' ').map((name) => load(name, !litCases.has(this.kind)))).then(
        () => {
          this.loaded = true
          this.dataset.finish =
            finishes &&
            !litCases.has(this.kind) &&
            parts.split(' ').every((name) => images.get(name).map?.naturalWidth)
              ? 'surface'
              : 'cycles'
          this.paint(clock())
          this.wake()
        },
      )
      document.fonts?.ready.then(() => this.wake())
    }
    disconnectedCallback() {
      live.delete(this)
      visible?.unobserve(this)
      clearTimeout(this.idle)
      this.down = null
      this.stop()
      hush()
      cancelAnimationFrame(this.raf)
      this.raf = 0
      if (this.kind === 'reveal') this.n = 0
      this.goal = this.n / this.max
    }
    get value() {
      return this.n ?? this._pre ?? 0
    }
    set value(n) {
      if (!this.kind) {
        this._pre = n
        return
      }
      this.stop()
      this.n = clamp(Math.round(Number(n) || 0), 0, this.max)
      this.goal = this.n / this.max
      if (this.kind === 'timer') this.seconds = this.n * 300
      if (this.kind === 'focus') {
        this.focusClock()
        hush()
      }
      this.update()
      this.wake()
    }
    get disabled() {
      return this.hasAttribute('disabled') || !!this.formDisabled
    }
    set disabled(v) {
      this.toggleAttribute('disabled', v)
    }
    attributeChangedCallback(name, old, v) {
      if (!this.kind) return
      if (name === 'value') this.value = v ?? this.initial
      else this.setDisabled()
    }
    formDisabledCallback(v) {
      this.formDisabled = v
      this.setDisabled()
    }
    setDisabled() {
      this.buttons?.forEach((b) => (b.disabled = this.disabled))
      if (this.disabled && this.down) this.end({ pointerId: this.down.id }, true)
    }
    formResetCallback() {
      this.value = this.getAttribute('value') ?? this.initial
    }
    formStateRestoreCallback(v) {
      this.value = v
    }
    stop() {
      this.charging = false
      clearTimeout(this.delay)
      clearInterval(this.pulse)
      this.running = false
      this.busy = false
      this.undo = false
    }
    focusClock() {
      this.since = Date.now()
      clearInterval(this.pulse)
      if (this.n && this.isConnected) this.pulse = setInterval(() => this.update(), 1000)
    }
    after(ms, fn) {
      clearTimeout(this.delay)
      this.delay = setTimeout(fn, ms)
    }
    get status() {
      const n = this.n
      switch (this.kind) {
        case 'ward':
          return n ? 'Blocked' : 'Passage open'
        case 'gallop':
          return (0.5 + n * 0.25).toFixed(2).replace(/0$/, '') + '×'
        case 'rally':
          return n ? 'Shields up' : 'At rest'
        case 'furnace':
          return this.busy
            ? 'Falling…'
            : n
              ? 'Tap to reset'
              : this.charging
                ? 'Keep holding'
                : 'Hold to confirm'
        case 'bell':
          return n ? 'On' : 'Muted'
        case 'reveal':
          return n ? this.getAttribute('message') || 'Northmere' : 'Hold to read'
        case 'type':
          return [85, 100, 125][n] + '%'
        case 'refresh':
          return this.busy
            ? 'Refreshing…'
            : this.goal > 0.71
              ? 'Release'
              : this.count
                ? `Refreshed ×${this.count}`
                : 'Pull down'
        case 'timer':
          return this.running || this.seconds !== n * 300
            ? timecode(this.seconds)
            : n
              ? `${n * 5} min`
              : 'Off'
        case 'music':
          return (this.running ? 'Ⅱ  ' : '▶  ') + timecode(n)
        case 'stereo':
          return n === 20 ? 'Center' : `${n < 20 ? 'L' : 'R'} ${Math.abs(n - 20) * 5}%`
        case 'rain':
          return n ? n + '%' : 'Off'
        case 'send':
          return this.busy ? 'Sending…' : n ? 'Sent' : 'Ready'
        case 'focus':
          return n ? 'Quiet  ' + timecode((Date.now() - this.since) / 1000) : 'Focus off'
        case 'lock':
          return n ? 'Unlocked' : 'Locked'
        case 'archive':
          return this.undo ? 'Undo' : n ? 'Archived' : 'Slide right'
      }
    }
    update() {
      this.form?.setFormValue(String(this.n))
      const b = this.buttons[0]
      if (this.range) {
        b.setAttribute('aria-valuenow', this.n)
        b.setAttribute('aria-valuetext', this.status)
      }
      if (this.kind === 'furnace') {
        b.setAttribute('aria-busy', String(this.busy))
        b.setAttribute('aria-label', this.n ? 'Reset the ring' : this.label)
      }
      if (switches.includes(this.kind))
        b.setAttribute('aria-checked', String(!!(this.kind === 'lock' ? !this.n : this.n)))
      if (this.kind === 'type')
        this.buttons.forEach((el, i) => el.setAttribute('aria-pressed', String(this.n === i)))
      if (this.kind === 'reveal') {
        b.setAttribute('aria-pressed', String(!!this.n))
        b.setAttribute('aria-label', this.n ? this.status : this.label)
      }
      if (this.kind === 'archive') b.setAttribute('aria-label', this.n ? 'Restore from archive' : this.label)
      if (this.kind === 'refresh' || this.kind === 'send') b.setAttribute('aria-busy', String(!!this.busy))
      this.emit('readout')
    }
    emit(name) {
      this.dispatchEvent(
        new CustomEvent(name, {
          bubbles: true,
          composed: true,
          detail: { kind: this.kind, value: this.n, status: this.status },
        }),
      )
    }
    set(n, commit = false) {
      const prev = this.n
      this.n = clamp(Math.round(n), 0, this.max)
      this.goal = this.n / this.max
      if (this.kind === 'timer') this.seconds = this.n * 300
      if (prev !== this.n) {
        this.update()
        this.emit('input')
      }
      if (commit) this.emit('change')
      this.wake()
    }
    point(e) {
      const b = this.cv.getBoundingClientRect()
      return {
        x: ((e.clientX - b.left) * 420) / b.width - 210,
        y: ((e.clientY - b.top) * 228) / b.height - 114,
      }
    }
    aim(e) {
      if (this.disabled || reduced.matches) return
      const point = this.point(e)
      this.wantLamp = clamp(point.x / 128, -1, 1)
      this.wantTilt = clamp(point.y / 91, -1, 1)
      this.pointerTime = clock()
      this.wake()
    }
    spark(x, y, style, count, strength = 1) {
      if (reduced.matches || !T.particles || this.dust.length > 95) return
      const r = Math.random
      const now = clock()
      for (let i = 0; i < Math.round(count * T.particles); i++) {
        const a = r() * tau,
          v = (0.3 + r() * 0.7) * strength
        let vx = cos(a) * v * 42,
          vy = -v * (18 + r() * 50),
          g = 70,
          life = 0.46 + r() * 0.7,
          col = '#ffda92',
          size = 0.44 + r() * 1.12
        if (style === 'iron') {
          vx *= 2.3
          vy = sin(a) * v * 82 - 28
          g = 241
          life = 0.24 + r() * 0.54
          col = r() < 0.3 ? '#fff2b2' : '#ff762c'
        } else if (style === 'water') {
          vx *= 1.73
          vy = -v * (60 + r() * 109)
          g = 412
          size *= 0.95
          life = 0.21 + r() * 0.46
          col = r() > 0.5 ? '#94deff' : '#e6feff'
        } else if (style === 'frost') {
          col = '#a2edff'
          vy = -v * (33 + r() * 53)
          g = 33
          life = 0.48 + r() * 0.86
        } else if (style === 'spores' || style === 'glass') {
          col = style === 'glass' ? '#88ffbf' : '#ffed90'
          vy = -v * (17 + r() * 42)
          g = 6
          life = 0.76 + r() * 0.85
        } else if (style === 'silt') {
          col = '#d3ad7e'
          vy *= 0.36
          g = 65
          life = 0.45 + r() * 0.81
          size *= 1.3
        }
        this.dust.push({
          style,
          x: x + cos(a) * r() * 6,
          y: y + sin(a) * r() * 3,
          vx,
          vy,
          g,
          col,
          life,
          size,
          a,
          born: now,
        })
      }
      this.wake()
    }
    trail(t) {
      if (reduced.matches || t - this.lastTrail < 0.024 || Math.abs(this.pos - this.prior) < 0.004) return
      this.lastTrail = t
      const p = clamp(this.pos),
        d = Math.sign(this.pos - this.prior)
      this.prior = this.pos
      switch (this.kind) {
        case 'focus':
          this.spark(-74 + 148 * p + 39 * d, 14 + sin(24 * p) * 29, 'glass', 3)
          break
        case 'lock': {
          const s = Math.random() > 0.5 ? 1 : -1
          this.spark(s * (8 + 54 * p), s * (38 + Math.random() * 12), 'iron', 3, 0.83)
          break
        }
        case 'music':
          this.spark(264 * (p - 0.5) - 27 * d, -8, 'spores', 3)
          break
        case 'stereo':
          this.spark(208 * (p - 0.5) - 25 * d, 17, 'silt', 2)
          break
        case 'rain':
          this.spark((Math.random() - 0.5) * 103, 73, 'water', 5, p + 0.36)
          break
        case 'archive':
          this.spark(214 * (p - 0.5) - 31 * d, 22, 'water', 5, 0.68)
          break
        case 'timer':
          this.spark(84 * sin(p * tau), -84 * cos(p * tau), 'gold', 2, 0.69)
          break
        case 'refresh':
          this.spark(0, -26, 'frost', 2, 0.82)
          break
      }
    }
    charge() {
      if (this.busy || this.charging) return
      if (this.n) {
        this.stamp = -1e5
        this.set(0, true)
        sound.fx('crystal', 0.45, 1.32, 0, 0, 'ringmetal')
        this.emit('reset-ring')
        return
      }
      this.charging = true
      this.stroke = clock()
      this.update()
      this.wake()
      sound.fx('scratch', 0.34, 0.79)
      sound.fx('crystal', 0.35, 0.81, 0, 0, 'ringmetal')
      sound.fx('mist', 0.22, 0.63, 0, 0, 'charge')
      sound.note(82, 0.13, 0.96, 0, 0, 2.1, 0.38)
      this.after(920, () => {
        if (!this.charging || this.disabled) return this.cancelCharge()
        this.charging = false
        this.busy = true
        this.stamp = clock()
        this.update()
        this.wake()
        sound.stopGroup('charge')
        sound.fx('iron', 0.175, 1.39, 0, 0, 'ringmetal')
        sound.fx('washi_glide', 0.36, 0.77)
        sound.note(660, 0.084, 0.48, 0, 0, 0.28)
        this.after(480, () => {
          this.busy = false
          this.set(1, true)
          this.emit('confirm')
          this.spark(0, 40, 'iron', 56, 1.8)
          this.spark(0, 40, 'gold', 17, 2.06)
          sound.fx('flame_ignite', 0.69, 0.72)
          sound.fx('pool', 0.28, 0.68, 0, 0, 'eruption')
          sound.fx('drum', 0.3, 0.57, 0, 0.045, 'lava')
          sound.rush(140, 0.83, 1.86)
          sound.note(79, 0.29, 1.75, 0, 0, 0.49)
        })
      })
    }
    cancelCharge() {
      if (!this.charging) return
      clearTimeout(this.delay)
      this.charging = false
      this.impact = clock()
      this.update()
      this.wake()
      sound.stopGroup('charge')
      sound.fx('tap', 0.29, 0.81)
      sound.fx('knock', 0.19, 1.32, 0, 0, 'ringmetal')
    }
    start(e, i) {
      if (this.disabled || this.busy || this.down || e.button !== 0) return
      sound.begin()
      const { x, y } = this.point(e)
      this.stroke = clock()
      this.aim(e)
      this.down = { id: e.pointerId, x, y, i, old: this.n, moved: false, was: this.running }
      e.currentTarget.setPointerCapture(e.pointerId)
      if (this.kind === 'furnace') this.charge()
      if (this.kind === 'reveal') this.lift(true)
      if (this.range) {
        this.down.center =
          this.kind === 'timer'
            ? Math.hypot(x, y) < 46
            : this.kind === 'gallop'
              ? y < 21 && Math.abs(x - (this.pos - 0.5) * 196) < 80
              : this.kind === 'music' && Math.abs(x - (this.pos - 0.5) * 264) < 35
        if (!this.down.center) this.adjust(x, y)
      }
      if (this.kind === 'refresh' || this.kind === 'lock') sound.fx('brass_pick', 0.31, 0.91)
      this.wake()
    }
    move(e) {
      const d = this.down
      if (!d || d.id !== e.pointerId) return
      const { x, y } = this.point(e),
        dx = x - d.x,
        dy = y - d.y
      if (!d.moved && Math.hypot(dx, dy) < 7) return
      d.moved = true
      if (this.kind === 'furnace' && (Math.abs(x) > 160 || Math.abs(y) > 98)) this.cancelCharge()
      if (this.range) this.adjust(x, y)
      else {
        if (this.kind === 'refresh') this.goal = clamp(dy / 58)
        if (this.kind === 'archive') this.goal = clamp(d.old + dx / 214)
        if (this.kind === 'focus') this.goal = clamp(d.old + dx / 148)
        if (this.kind === 'lock')
          this.goal = clamp(d.old + (d.old ? Math.abs(x) - Math.abs(d.x) : Math.abs(dx)) / 80)
        if (this.kind === 'refresh' && Math.abs(this.goal - (d.tick || 0)) > 0.22) {
          d.tick = this.goal
          sound.fx('dial_detent', 0.43, 0.8 + this.goal * 0.6)
          this.update()
        }
        this.wake()
      }
    }
    end(e, cancel = false) {
      const d = this.down
      if (!d || d.id !== e.pointerId) return
      // Touch browsers may grant an audio context only on the first release.
      if (!cancel && e.pointerType !== 'mouse') sound.begin()
      this.down = null
      this.wake()
      if (this.kind === 'furnace') {
        this.cancelCharge()
        return
      }
      if (this.kind === 'reveal') {
        this.lift(false)
        return
      }
      if (cancel) {
        this.goal = this.n / this.max
        if (this.range) this.set(d.old)
        return
      }
      if (this.range) {
        if (d.center && !d.moved) this.activate()
        else {
          this.emit('change')
          if (d.was && this.n && this.kind === 'timer') this.play()
        }
        return
      }
      if (d.moved) {
        if (this.kind === 'refresh' && this.goal < 0.72) {
          this.goal = 0
          this.update()
          return
        }
        if (['focus', 'archive', 'lock'].includes(this.kind)) {
          const next = +(this.goal >= (this.kind === 'archive' ? 0.76 : 0.5))
          this.goal = next
          if (next === this.n) return
        } else if (this.kind !== 'refresh' && !(this.kind === 'ward' && Math.abs(this.point(e).y - d.y) > 18))
          return
      }
      this.activate(d.i)
    }
    key(e, i) {
      if (e.key === 'Escape' && this.charging) {
        e.preventDefault()
        e.stopPropagation()
        this.cancelCharge()
        return
      }
      if (this.busy || this.down || this.disabled) return
      if ([' ', 'Enter'].includes(e.key)) {
        e.preventDefault()
        if (e.repeat) return
        if (this.kind === 'reveal') this.lift(true)
        else this.activate(i)
        return
      }
      const k = e.key,
        dir = ['ArrowLeft', 'ArrowDown'].includes(k) ? -1 : ['ArrowRight', 'ArrowUp'].includes(k) ? 1 : 0
      if ((!this.range && this.kind !== 'type') || (!dir && k !== 'Home' && k !== 'End')) return
      e.preventDefault()
      const n = clamp(k === 'Home' ? 0 : k === 'End' ? this.max : this.n + dir, 0, this.max)
      if (this.kind === 'type') {
        this.buttons[n].focus()
        this.activate(n)
      } else {
        this.stop()
        this.set(n, true)
        this.listen()
      }
    }
    adjust(x, y) {
      const k = this.kind
      if (k === 'timer' && Math.hypot(x, y) < 33) return
      this.stop()
      const a = ((Math.atan2(x, -y) + tau) % tau) / tau
      const f =
        k === 'timer'
          ? a < 1 / 24 && this.n > 6
            ? 1
            : a
          : k === 'gallop'
            ? 0.5 + x / 219
            : k === 'music'
              ? 0.5 + x / 264
              : k === 'stereo'
                ? 0.5 + x / 208
                : (52 - y) / 96
      this.set(f * this.max)
      this.update()
      if (clock() - this.lastSound > (k === 'stereo' ? 0.26 : k === 'rain' ? 0.2 : 0.082)) this.listen()
    }
    listen() {
      this.lastSound = clock()
      if (this.kind === 'gallop') {
        if (this.runUntil < clock() && !reduced.matches) {
          sound.fx('hoof1', 0.53, 0.92 + this.pos * 0.2, (this.pos - 0.5) * 1.58, 0, 'hoofStart')
        }
        this.runUntil = clock() + 2.55
        this.finishing = false
        this.wake()
        if (reduced.matches) sound.hoof(this.n / this.max)
      }
      const u = this.n / this.max
      if (this.kind === 'music') {
        const pan = u * 1.36 - 0.68
        sound.fx('harp', 0.46, tune[this.n] / 414, pan, 0, 'pluck')
        if (!HOSTED) sound.harp(tune[this.n], 0, 0.38, pan)
      }
      if (this.kind === 'stereo') sound.hoof(u)
      if (this.kind === 'rain') {
        sound.rain(u)
        sound.fx('dial_detent', 0.25, 1.1)
      }
      if (this.kind === 'timer') {
        sound.fx('dial_detent', 0.31, 0.85 + u * 0.31, 0, 0, 'timerTooth')
        sound.fx('crystal', 0.21, 0.8 + u * 0.63, 0, 0.021, 'timerNote')
      }
    }
    play() {
      sound.fx('hasp', 0.25, this.running ? 0.93 : 1.28, 0, 0, 'lever')
      if (this.running) {
        this.stop()
        if (this.kind === 'music') sound.stopGroup('pluck')
        this.update()
        this.wake()
        return
      }
      if (this.kind === 'music') {
        if (this.n === 30) this.set(0)
        this.listen()
      } else if (!this.seconds) {
        this.set(this.n || 1, true)
      }
      const start = Date.now(),
        n = this.n,
        remaining = this.seconds
      this.running = true
      this.update()
      this.wake()
      this.pulse = setInterval(() => {
        const elapsed = Math.floor((Date.now() - start) / 1000)
        if (this.kind === 'music') {
          const next = Math.min(30, n + elapsed)
          if (this.n !== next) {
            this.set(next)
            this.listen()
          }
          if (next === 30) {
            this.stop()
            this.emit('ended')
            this.update()
          }
        } else {
          const s = Math.max(0, remaining - elapsed)
          if (s === this.seconds) return
          this.seconds = s
          if (!s) {
            this.stop()
            if (!S.quiet) sound.bells(true)
            this.emit('elapsed')
          }
          this.update()
          this.wake()
        }
      }, 125)
    }
    lift(on) {
      if (!!this.n === on) return
      clearTimeout(this.delay)
      this.impact = clock()
      for (let s of [-1, 1]) this.spark(8 + s * 98, on ? -22 : 29, on ? 'gold' : 'silt', 9, 0.72)
      this.set(+on, true)
      sound.fx(on ? 'hinges' : 'damp', on ? 0.31 : 0.43, on ? 1.12 : 1.31, 0, 0, 'door')
      sound.fx(on ? 'shine' : 'hasp', on ? 0.125 : 0.22, on ? 1.28 : 0.82, 0, on ? 0.115 : 0.046, 'shutter')
    }
    activate(i = 0) {
      if (this.disabled || this.busy) return
      sound.begin()
      const k = this.kind,
        next = 1 - this.n
      if (k === 'furnace') {
        this.charge()
        return
      }
      if (this.range) {
        if (k === 'music' || k === 'timer') this.play()
        else this.listen()
        return
      }
      this.stamp = clock()
      this.impact = this.stamp
      if (k === 'ward') {
        this.set(next, true)
        this.emit(next ? 'block' : 'allow')
        sound.fx('stone-b', 0.64, next ? 0.94 : 0.78)
        sound.fx(next ? 'drum' : 'damp', 0.48, next ? 0.74 : 1.09, 0, 0, 'brace')
        sound.fx(next ? 'snap' : 'chain', next ? 0.55 : 0.25, next ? 0.83 : 0.77, 0, 0.132, 'shatter')
        sound.fx(next ? 'shine' : 'crystal', 0.19, next ? 0.88 : 1.22, 0.26, 0.19, 'ice')
        sound.note(128, 0.38, 0.76, 0.11, 0, 0.29)
        if (next) {
          sound.rush(607, 0.65, 1.46, 0.12)
          sound.harp(494, 0.17, 0.94)
          sound.harp(740, 0.27, 0.62)
          this.after(141, () => {
            this.spark(0, 30, 'frost', 51, 2.15)
            this.spark(0, 30, 'silt', 26, 1.69)
            sound.fx('key_latch', 0.48, 0.67)
          })
        } else {
          clearTimeout(this.delay)
          this.spark(0, 36, 'silt', 17, 1.3)
        }
        return
      }
      if (k === 'rally') {
        this.set(next, true)
        this.emit(next ? 'rally' : 'stand-down')
        if (next) {
          sound.horn()
          sound.note(74, 0.14, 1.55, 0.28)
        } else {
          sound.stopGroup('horn')
          sound.stopGroup('echo')
          sound.fx('slide', 0.47, 0.75)
          sound.fx('chain', 0.27, 0.89, 0, 0, 'fall')
        }
        let j = 0
        const strike = () => {
          const x = (j - 2) * 57
          this.spark(x, next ? 14 : 50, next ? 'iron' : 'silt', 8, 0.66)
          sound.fx(next ? 'iron' : 'hasp', next ? 0.21 : 0.24, 0.78 + 0.068 * j, x / 143, 0, 'shield' + j)
          sound.note(102, 0.16, 0.21, 0, x / 136, 0.43)
          if (++j < 5) this.after(90, strike)
        }
        this.after(181, strike)
        return
      }
      if (k === 'bell') for (let s of [-1, 1]) this.spark(49 * s, 42, next ? 'gold' : 'silt', 9, 0.86)
      if (k === 'type') this.spark((i - 1) * 83, 64, 'gold', 12, 1.02)
      if (k === 'refresh') this.spark(0, -26, 'frost', 19, 1.19)
      if (k === 'send') this.spark(-81, -18, 'iron', 14, 0.76)
      if (k === 'lock') for (let j = -1; j <= 1; j++) this.spark(0, 43 * j, 'iron', 10, 1.31)
      if (k === 'archive') this.spark(this.pos * 214 - 107, 26, 'water', 14, 0.68)
      if (k === 'focus') this.spark(-74 + 148 * this.pos, 3, 'glass', 16, 1.18)
      if (k === 'refresh') {
        this.busy = true
        this.goal = 1
        this.update()
        this.wake()
        sound.fx('slide', 0.36, 0.8)
        sound.fx('chain', 0.2, 1.28, 0, 0, 'pull')
        this.after(130, () => {
          this.goal = 0
          this.wake()
          this.emit('refresh')
          this.after(715, () => {
            this.count++
            this.busy = false
            this.update()
            this.wake()
            sound.fx('frost', 0.26, 0.9, 0, 0, 'refresh')
            sound.harp(587, 0, 0.36)
          })
        })
      } else if (k === 'send') {
        this.busy = true
        this.set(0)
        this.update()
        this.emit('send')
        sound.fx('flint_spark', 0.55)
        let j = 0
        const answer = () => {
          sound.fx('flame_ignite', 0.29, 1.05 + j * 0.09, -0.65 + j * 0.4)
          sound.fx('crystal', 0.18, [0.64, 0.96, 1.2, 1.61][j], -0.65 + j * 0.4, 0.018, 'beacon' + j)
          if (j === 3) sound.fx('shine', 0.152, 1.06, 0.5, 0.096, 'signal')
          sound.note([196, 294, 370, 494][j], 0.083, 0.84)
          if (++j < 4) this.after(260, answer)
          else
            this.after(190, () => {
              this.busy = false
              this.set(1, true)
              this.update()
              this.wake()
            })
        }
        this.after(128, answer)
      } else if (k === 'type') {
        this.set(i, true)
        sound.fx('knock', 0.39, 0.89 + 0.14 * i, (i - 1) * 0.32, 0, 'key')
        sound.fx('harp', 0.32, [294, 370, 440][i] / 414, (i - 1) * 0.32, 0.024, 'type')
      } else {
        if (k === 'archive') {
          clearTimeout(this.delay)
          this.undo = !!next
          if (next)
            this.after(5000, () => {
              this.undo = false
              this.update()
            })
        }
        if (k === 'focus') this.since = Date.now()
        this.set(next, true)
        if (k === 'bell') {
          sound.bells(!!next)
          sound.fx('washi_glide', 0.39)
        }
        if (k === 'archive') {
          sound.fx(next ? 'paddle' : 'row', 0.44, next ? 1.14 : 0.98, next ? 0.29 : -0.26, 0, 'float')
          sound.fx(next ? 'pool' : 'crystal', 0.21, next ? 0.86 : 1.05, 0, 0.145, 'berth')
          sound.harp(next ? 294 : 440, 0.14, 0.63)
          this.emit(next ? 'archive' : 'restore')
        }
        if (k === 'lock') {
          sound.fx('stone', 0.36, next ? 1.14 : 0.9)
          sound.fx(next ? 'tumblers' : 'hasp', next ? 0.41 : 0.49, next ? 1.15 : 0.8, 0, 0, 'bolt')
          sound.fx(next ? 'iron' : 'damp', next ? 0.16 : 0.36, next ? 1.16 : 0.83, 0, 0.114, 'bar')
        }
        if (k === 'focus') {
          this.focusClock()
          hush()
          if (next) sound.felt()
          else {
            sound.fx('hasp', 0.39, 0.91, 0, 0, 'return')
            sound.fx('frost', 0.21, 0.82, 0.16, 0.034, 'daylight')
          }
        }
      }
    }
    wake() {
      if (this.raf || !this.isConnected || !this.loaded) return
      clearTimeout(this.idle)
      this.raf = requestAnimationFrame((ms) => {
        this.raf = 0
        const t = ms * 0.001,
          age = t - this.stamp
        let dt = clamp(t - this.last || 0.016, 0.001, 0.05)
        this.last = t
        const w = this.down?.moved ? 40 : T.spring
        if (this.kind === 'gallop' && this.runUntil > 0 && !reduced.matches) {
          const before = this.stride
          if (t > this.runUntil && !this.finishing) {
            this.lastPose = Math.ceil(before - 0.625) + 0.625
            this.finishing = true
          }
          this.stride += dt * 1.56 * (0.5 + clamp(this.pos) * 1.5)
          if (this.finishing && this.stride >= this.lastPose) {
            this.stride = this.lastPose
            this.runUntil = -1e5
            this.finishing = false
          }
          for (const beat of [0.32, 0.405, 0.69, 0.78]) {
            if (Math.floor(before - beat) === Math.floor(this.stride - beat)) continue
            const pan = (this.pos - 0.5) * 1.58
            sound.fx(
              beat === 0.32 ? 'hoof1' : beat === 0.69 ? 'hoof3' : 'hoof2',
              beat === 0.405 || beat === 0.78 ? 0.31 : 0.44,
              (beat > 0.5 ? 1.13 : 0.94) + 0.12 * this.pos,
              pan,
              0,
              'hoof' + beat,
            )
            sound.note(beat > 0.5 ? 144 : 115, 0.127, 0.13, 0, pan, 0.52)
            this.spark(pan * 122 + (beat > 0.5 ? 23 : -36), 24, 'silt', 7, 1.42)
          }
        }
        this.lamp += (this.wantLamp - this.lamp) * (1 - Math.exp(-dt * 15))
        this.tilt += (this.wantTilt - this.tilt) * (1 - Math.exp(-dt * 15))
        this.prior ??= this.pos
        for (; dt > 0; dt -= 0.006) {
          const d = Math.min(0.006, dt)
          this.vel += ((this.goal - this.pos) * w * w - 2 * T.damping * w * this.vel) * d
          this.pos += this.vel * d
          this.press += ((this.down ? 1 : 0) - this.press) * d * 22
        }
        const settling =
          Math.abs(this.pos - this.goal) > 0.0003 ||
          Math.abs(this.vel) > 0.01 ||
          Math.abs(this.press - (this.down ? 1 : 0)) > 0.001
        if (!settling || reduced.matches) {
          this.pos = this.goal
          this.vel = 0
          this.press = this.down ? 1 : 0
        }
        if (!reduced.matches) this.trail(t)
        this.paint(t)
        const duration =
          {
            ward: 2.64,
            rally: 2.46,
            furnace: 3.42,
            bell: 2,
            send: 3.4,
            refresh: 1,
            focus: 4.35,
            archive: 1.4,
            lock: 0.67,
          }[this.kind] || 0
        if (
          !reduced.matches &&
          (settling ||
            this.dust.length ||
            t < this.runUntil ||
            this.finishing ||
            t - this.pointerTime < 1.4 ||
            t - this.stroke < 2 ||
            t - this.impact < 2 ||
            age < duration ||
            (this.kind === 'music' && this.running) ||
            (this.kind === 'rain' && this.down))
        )
          this.wake()
        else if (!reduced.matches && this.inView && movingAtRest.has(this.kind) && !document.hidden) {
          // Let the embers drift at rest. The spring returns to full rate on the first input.
          this.idle = setTimeout(() => this.wake(), this.kind === 'furnace' || this.kind === 'rain' ? 52 : 94)
        }
      })
    }
    paint(t) {
      paint(this, t)
    }
  }
  // Small periodic noise field. The two counter-flowing scales give the crust
  // fine cracks while the hot metal is still moving underneath it.
  let crust
  function lavaCrust() {
    if (crust) return crust
    crust = document.createElement('canvas')
    crust.width = 672
    crust.height = 158
    const ctx = crust.getContext('2d'),
      pixels = ctx.createImageData(crust.width, crust.height)
    let seed = 913
    const table = Float32Array.from(
      { length: 65536 },
      () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    )
    function noise(x, y) {
      const X = Math.floor(x),
        Y = Math.floor(y)
      const i = (X + 256 * Y) & 65535
      const a = x - X,
        b = y - Y,
        u = a * a * (3 - 2 * a),
        v = b * b * (3 - 2 * b)
      return (
        (1 - v) * (table[i] * (1 - u) + table[(i + 1) & 65535] * u) +
        v * (table[(i + 256) & 65535] * (1 - u) + table[(i + 257) & 65535] * u)
      )
    }
    for (let y = 0; y < 158; y++)
      for (let x = 0; x < 672; x++) {
        const i = (y * 672 + x) * 4
        const f = x * 0.036,
          g = y * 0.145
        const u = f + noise(f * 0.45, g * 0.55) * 3 + noise(f * 2, g * 2) * 0.25
        const v = g + noise(f * 0.37 + 40, g * 0.51) * 4 + noise(f * 3, g * 2) * 0.39
        const a =
          0.55 * noise(u, v) +
          0.22 * noise(u * 2.21, v * 2.12) +
          0.16 * noise(u * 4, v * 5) +
          0.07 * noise(u * 9, v * 10)
        const z = clamp((a - 0.42) * 4.7)
        pixels.data[i] = 255 - 210 * z
        pixels.data[i + 1] = 12 + 210 * clamp(1.1 - 2 * z)
        pixels.data[i + 2] = 9 + 112 * clamp(1 - 2 * z)
        pixels.data[i + 3] = 255 * clamp(0.3 + z * 0.59 + Math.abs(0.39 - a))
      }
    ctx.putImageData(pixels, 0, 0)
    return crust
  }

  function paint(el, t) {
    const c = el.ctx,
      p = clamp(el.pos),
      n = el.n,
      press = el.press,
      age = reduced.matches ? 10 : Math.max(0, t - el.stamp)
    const elapsed = reduced.matches ? 10 : Math.max(0, t - Math.max(el.impact, el.stroke))
    const now = reduced.matches ? 0 : t
    const cinematic = litCases.has(el.kind)
    const finish = el.dataset.finish === 'surface' && T.reflections > 0 && finishes?.begin() ? finishes : null
    const flicker = 0.56 + 0.18 * sin(now * 4.01) + 0.105 * cos(now * 9.48) + 0.085 * sin(now * 21.38)
    const follow = reduced.matches ? 0 : clamp((1.33 - (t - el.pointerTime)) / 0.72)
    const response = Math.max(
      press * 0.88,
      follow * 0.84,
      clamp(1 - elapsed * 0.76),
      clamp(Math.abs(el.vel) * 0.29),
    )
    const running = el.running && !reduced.matches
    const sweep = clamp((1.35 - elapsed) / 0.3)
    const sun = finish ? -0.31 + (movingAtRest.has(el.kind) ? 0.16 * sin(now * 0.91) : 0) : -0.56
    const lamp = follow * el.lamp + (1 - follow) * (sweep * sin(elapsed * 4.8 - 1.4) + (1 - sweep) * sun)
    const firepower = (j) => {
      if (!el.busy && !n) return 0
      const a = age - 0.13 - j * 0.26
      return clamp(a * 9) * clamp((2.54 - a) * 1.9) * (0.86 + 0.085 * cos(a * 31) + 0.05 * sin(a * 61))
    }
    c.setTransform(3, 0, 0, 3, 630, 342)
    c.clearRect(-210, -114, 420, 228)
    c.save()
    function pic(name, x = 0, y = 0, depth = 0, rotation = 0, scale = 1) {
      const { img, strip, map } = images.get(name),
        w = img.naturalWidth / 3,
        h = img.naturalHeight / 3
      c.save()
      c.translate(x, y)
      c.rotate(rotation)
      c.scale(scale, scale)
      finish?.part(name, map, c.getTransform(), w, h)
      if (depth && T.depth) {
        c.shadowColor = 'rgba(0,0,0,.94)'
        c.shadowOffsetY = depth * 2.8 * T.depth
        c.shadowOffsetX = -depth * (0.45 + (finish ? lamp * 1.21 : 0)) * T.depth
        c.shadowBlur = depth * 3.9 * T.depth
      }
      c.drawImage(img, -w / 2, -h / 2, w, h)
      if (strip.naturalWidth && T.reflections) {
        c.shadowColor = 'transparent'
        const sh = 2 * h
        function bounce(index, value, mode = 'screen') {
          if (value <= 0.004 || strip.naturalHeight < sh * (index + 1)) return
          c.globalCompositeOperation = mode
          c.globalAlpha = clamp(value * T.reflections)
          c.drawImage(strip, 0, index * sh, strip.naturalWidth, sh, -w / 2, -h / 2, w, h)
        }
        const intensity = (cinematic ? 0.24 : finish ? 0.18 : 0.11) + 0.53 * response
        const direction = clamp(lamp - 0.0035 * x, -1, 1)
        bounce(1, intensity * (1 - Math.abs(direction)))
        bounce(direction < 0 ? 0 : 2, intensity * Math.abs(direction))
        const vibration = reduced.matches ? 0 : 0.045 * sin(t * 29) + 0.024 * cos(t * 42)
        if (name === 'pyres') {
          for (let j = 0; j < 4; j++) bounce(3 + j, 0.69 * firepower(j), 'lighter')
        } else if (el.kind === 'ward') {
          bounce(3, 0.19 + p * (0.37 + clamp(1 - age) * 0.41) + vibration * 0.63, 'lighter')
        } else if (el.kind === 'furnace') {
          bounce(
            3,
            0.55 + 0.42 * flicker + (el.charging ? 0.2 : 0) + 0.44 * clamp(1 - 1.5 * Math.abs(age - 0.52)),
            'lighter',
          )
        } else if (el.kind === 'rally') {
          bounce(3, 0.105 + flicker * 0.12 + p * (0.18 + clamp(1 - age * 0.69) * 0.27), 'lighter')
        } else if (el.kind === 'gallop') {
          bounce(0, 0.18 + 0.13 * sin(now * 0.91), 'screen')
          bounce(2, 0.14 - 0.12 * sin(now * 0.91), 'screen')
        } else if (el.kind === 'focus') {
          bounce(3, (1 - p) * (0.51 + response * 0.25 + vibration), 'lighter')
        } else if (el.kind === 'lock') {
          bounce(3, p * (0.57 + response * 0.24 + vibration), 'lighter')
        } else if (el.kind === 'rain') {
          bounce(3, p * (0.58 + response * 0.33 + vibration), 'lighter')
        } else if (el.kind === 'reveal') {
          bounce(3, p * (0.65 + vibration), 'lighter')
        }
      }
      c.restore()
    }
    function glow(x, y, r, color = '#ffbc49', opacity = 0.8, ratio = 1) {
      if (opacity <= 0 || !T.glow) return
      c.save()
      c.globalCompositeOperation = 'lighter'
      c.translate(x, y)
      c.scale(1, ratio)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
      g.addColorStop(0, color)
      g.addColorStop(1, color + '00')
      c.globalAlpha *= clamp(opacity * T.glow)
      c.fillStyle = g
      c.fillRect(-r, -r, 2 * r, 2 * r)
      c.restore()
    }
    function clip(x, y, w, h, r = 0) {
      c.save()
      c.beginPath()
      c.roundRect(x, y, w, h, r)
      c.clip()
    }
    function ink(word, x, y, size, width, face = 'Cinzel') {
      c.save()
      c.fillStyle = '#f8e7c5'
      c.font = `${size}px ${face},serif`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.shadowColor = '#100701'
      c.shadowOffsetY = 4
      c.shadowBlur = 4
      c.fillText(word, x, y, width)
      c.restore()
    }
    function line(x, y, X, Y, style, w = 1) {
      c.beginPath()
      c.lineCap = 'round'
      c.moveTo(x, y)
      c.lineTo(X, Y)
      c.strokeStyle = style
      c.lineWidth = w
      c.stroke()
    }
    function glint(x, y, color, power, angle = -0.21) {
      if (power < 0.02) return
      c.save()
      c.translate(x, y)
      c.rotate(angle)
      glow(0, 0, 20, color, power * 0.48)
      glow(0, 0, 8, color, power * 0.79)
      glow(0, 0, 12 + 14 * power, color, power * 0.8, 0.052)
      glow(0, 0, 1.1, '#fffff9', power, 8.1)
      glow(0, 0, 2.8, '#ffffff', power)
      c.restore()
    }
    // One-shot grit, pollen, droplets and sparks move in the space of the component.
    function particles() {
      if (reduced.matches || !T.particles) {
        el.dust.length = 0
        return
      }
      c.save()
      c.globalCompositeOperation = 'lighter'
      el.dust = el.dust.filter((q) => {
        const dt = Math.max(0, t - q.born),
          life = dt / q.life
        if (life >= 1) return false
        const hot = q.style === 'iron',
          wet = q.style === 'water',
          blur = q.style === 'silt'
        const x = q.x + q.vx * dt + (hot || wet ? 0 : 8 * sin(q.a + 5 * dt) * dt)
        const y = q.y + (q.vy + 0.5 * q.g * dt) * dt
        const edge = clamp((110 - Math.abs(y)) / 19) * clamp((207 - Math.abs(x)) / 17)
        c.globalAlpha = clamp((1 - life) * 1.55) * edge
        if (blur) {
          glow(x, y, 3.8 * q.size, q.col, 0.28)
        } else if (hot || wet) {
          const exposure = hot ? 0.035 : 0.012
          glow(x, y, q.size * (hot ? 6 : 2.66), q.col, hot ? 0.54 : 0.34)
          line(x, y, x - q.vx * exposure, y - (q.vy + q.g * dt) * exposure, q.col, q.size * (1 - life * 0.55))
          if (q.size > 0.8) glow(x, y, 1.38, '#fff9ee', 0.85)
        } else {
          c.globalAlpha *= 0.68 + 0.31 * sin(q.a + dt * 12)
          glow(x, y, 5.4 * q.size, q.col, 0.36)
          glow(x, y, 1.36 * q.size, q.col, 0.96)
          if (q.size > 1.4) glow(x, y, 1.2, '#ffffff', 0.76)
        }
        return Math.abs(x) < 210 && y < 114
      })
      c.restore()
    }
    const flash = response * (0.35 + 0.65 * (0.5 + 0.5 * cos(Math.min(elapsed, 1.8) * 9)) ** 2)
    const gold = '#ffda83',
      ice = '#a8eaff'
    // A low resolution optical bloom derived from the brightest reflected pixels.
    function halation() {
      if (!T.glow || !cinematic || !('filter' in c)) return
      if (!el.flare) {
        const tmp = document.createElement('canvas')
        tmp.width = 210
        tmp.height = 114
        el.flare = tmp.getContext('2d')
      }
      const gl = el.flare
      gl.clearRect(0, 0, 210, 114)
      gl.filter = 'contrast(270%) brightness(83%) saturate(163%)'
      gl.drawImage(el.cv, 0, 0, 210, 114)
      c.save()
      c.globalCompositeOperation = 'screen'
      for (const [radius, weight] of [
        [8, 0.24],
        [34, 0.22],
      ]) {
        c.filter = 'blur(' + radius + 'px)'
        c.globalAlpha = clamp(T.glow * weight)
        c.drawImage(gl.canvas, -210, -114, 420, 228)
      }
      c.restore()
    }
    function contact(x, y, w, h, k = 0.87) {
      c.save()
      c.translate(x, y)
      c.scale(w, h)
      const ink = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      ink.addColorStop(0, 'rgba(0,0,0,' + k + ')')
      ink.addColorStop(1, '#0000')
      c.fillStyle = ink
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    // Light passing through a thin veil of dust. The shaft fades at both ends.
    function shaft(x, y, dx, dy, w, col, a) {
      c.save()
      c.translate(x, y)
      c.rotate(Math.atan2(dy, dx))
      const d = Math.hypot(dx, dy)
      for (let i = 0; i < 19; i++) {
        const u = (i + 0.5) / 19
        glow(d * u, 0, d * 0.24, col, a * 0.29 * sin(u * pi), (w * (0.18 + 0.9 * u)) / (d * 0.24))
      }
      c.restore()
    }
    function dustlight(x, y, w, h, col, n, direction = 1, strength = 1) {
      if (!T.particles) return
      for (let i = 0; i < Math.floor(n * T.particles); i++) {
        const u = (0.618 * i + now * (0.13 + 0.04 * sin(2 * i))) % 1
        const dx = sin(16.7 * i) * w * 0.72 + sin(now * 1.7 + i * 4) * w * 0.23
        const dy = h * (0.5 - u) * direction
        const blink = sin(pi * u) * (0.65 + 0.35 * cos(2.2 * now + i * 4.2))
        const k =
          strength * blink * clamp((110 - Math.abs(y + dy)) * 0.073) * clamp((203 - Math.abs(x + dx)) * 0.061)
        glow(
          x + dx,
          y + dy,
          (i % 9 === 0 ? 2.5 : 0.52) + 0.76 * sin(i * 4.86) ** 2,
          col,
          k,
          i % 3 === 0 ? 1.78 : 1,
        )
        if (i % 6 === 0) glow(x + dx, y + dy, 5.25, col, k * 0.24)
      }
    }
    function pose(name, frame, rows, w, h, x, y, scale, shadow = 0) {
      const img = images.get(name).img,
        sw = img.naturalWidth / 4,
        sh = img.naturalHeight / rows
      c.save()
      c.translate(x, y)
      c.scale(scale, scale)
      if (shadow) {
        c.shadowColor = '#000b'
        c.shadowOffsetY = shadow * 2.3
        c.shadowBlur = shadow * 4.3
      }
      c.drawImage(img, (frame % 4) * sw, Math.floor(frame / 4) * sh, sw, sh, -w / 2, -h / 2, w, h)
      c.restore()
    }
    if (!cinematic && T.depth) {
      const [y, w] = {
        bell: [89, 110],
        reveal: [70, 162],
        type: [88, 152],
        refresh: [68 + 26 * p, 71],
        timer: [95, 79],
        music: [59, 148],
        stereo: [54, 174],
        rain: [89, 119],
        send: [67, 165],
        focus: [81, 137],
        lock: [65, 144],
        archive: [54, 174],
      }[el.kind]
      contact(-lamp * 7, y, w, 12, 0.88 * T.depth)
      contact(-lamp * 15, y, w * 1.15, 22, 0.46 * T.depth)
    }
    switch (el.kind) {
      case 'ward': {
        const gap = n ? clamp((age - 0.12) * 5.7) : p
        const strike = n ? Math.exp(-Math.abs(age - 0.15) * 6) : 0
        const crack = gap * gap * (3 - 2 * gap)
        const shift = 27 * crack
        const tremble = strike * sin(age * 123) * 3
        const foot = 32 + 10 * p - 10 * sin(pi * p) + (n ? 5 * strike : 0)
        const angle = -0.7 * (1 - p) + 0.015 * strike * sin(age * 80)
        const jewelX = 102 * sin(angle),
          jewelY = foot - 102 * cos(angle)
        glow(jewelX, jewelY, 87, '#40afff', 0.21 + 0.15 * flicker, 0.72)
        shaft(jewelX, jewelY, 70 - 70 * p, 89, 38, ice, 0.16 + 0.28 * p)
        glow(0, 48, 119, '#f35b0e', 0.13 + 0.19 * flicker, 0.39)
        for (const s of [-1, 1]) {
          contact(s * (121 + shift), 91, 55, 9)
          glow(s * (121 + shift), 9, 53, '#289cec', 0.18, 0.93)
        }
        // A vein across the break stays visible even after the impact fades.
        glow(0, 34, 138, n ? '#86cdff' : '#fa6713', 0.16 + 0.14 * strike, 0.4)
        for (const side of [-1, 1]) {
          pic(side < 0 ? 'west' : 'east', side * (shift + 4 * strike), 18 + tremble, 7, side * 0.064 * crack)
          glow(side * (125 + shift), 7, 8, '#3dbeff', 0.38 + 0.19 * p, 3.17)
          glint(side * (125 + shift), 9 + 7 * crack, ice, 0.39 + 0.41 * p + 0.18 * flash)
        }
        if (crack > 0.01) {
          const blue = '#9fdfff'
          glow(0, 3, 52, blue, crack * 0.23, 1.68)
          for (const side of [-1, 1]) {
            for (let i = 0; i < 12; i++) {
              const a = (i + 0.39 * sin(i + now * 0.9)) * 0.084
              c.save()
              c.lineWidth = 0.66 + 0.24 * cos(i * 7)
              c.globalCompositeOperation = 'lighter'
              c.globalAlpha = crack * (0.58 - 0.42 * a)
              c.strokeStyle = blue
              c.beginPath()
              c.moveTo(0, -62)
              c.bezierCurveTo(
                side * (28 + 78 * a),
                -55,
                side * (68 + 30 * a),
                -11,
                side * (25 + 67 * a),
                58 - 30 * a,
              )
              c.stroke()
              c.restore()
            }
            if (strike > 0.035) {
              for (let j = 0; j < 3; j++) {
                const h = 40 - 5 * j
                let lx = 0,
                  ly = h
                for (let i = 1; i <= 14; i++) {
                  const xx = side * i * (10 + j * 0.6),
                    yy = 32 - 1.6 * i + sin(i * 89 + j * 17 + t * 17) * 11
                  line(lx, ly, xx, yy, '#cbfaff', strike * (1.8 - j * 0.38))
                  lx = xx
                  ly = yy
                }
              }
            }
          }
        }
        dustlight(jewelX, jewelY + 1, 57, 104, '#96e8ff', 33, -1, 0.78)
        dustlight(0, 46, 84, 81, '#ff872f', 24, 1, 0.51)
        c.save()
        c.translate(0, foot)
        c.rotate(angle)
        pic('staff', 0, -65.8 + 4 * press, 7, 0, 0.7)
        glow(0, -102, 40, '#54caff', 0.33 + flicker * 0.17 + 0.24 * p)
        glint(0, -102, ice, 0.56 + strike * 0.54)
        c.restore()
        glow(0, foot, 90, '#97dbff', strike * 0.89)
        glow(0, foot, 163, '#e3faff', strike, 0.045)
        glint(0, foot, ice, 0.25 + 0.62 * strike)
        break
      }
      case 'gallop': {
        const x = 196 * (p - 0.5)
        const galloping = el.runUntil > 0 && !reduced.matches
        const rate = 0.5 + 1.5 * p
        contact(0, 81, 178, 14, 0.88)
        glow(x - 17, 5, 127, '#ffa540', 0.21, 0.61)
        shaft(x - 104, -71, 109, 104, 48, '#ffbe67', 0.13)
        dustlight(x - 25, -17, 102, 128, '#ffdd82', 45, 1, 0.71)
        pic('league')
        for (const s of [-1, 1]) {
          glint(152 * s, 50, ice, 0.31 + 0.23 * response)
          glow(149 * s, 37, 43, '#a3dcff', 0.18, 0.8)
        }
        contact(x, 26, 74, 8, 0.83)
        contact(x - 42, 25, 17, 4, 0.87)
        contact(x + 19, 25, 18, 4, 0.87)
        for (let j = -20; j <= 20; j++) {
          const xx = j * 6.5
          glow(xx, 49, 6, gold, clamp((x - xx + 2) * 0.21) * 0.65, 1.24)
        }
        if (galloping) {
          for (let i = 0; i < 24; i++) {
            const u = (el.stride * (1.06 + (i % 3) * 0.34) + i * 0.266) % 1
            const xx = x + 75 - u * 235,
              yy = 21 - 3 * (i % 6)
            if (xx < -166) continue
            glow(xx, yy, 14 + (i % 9) * 2, i % 3 ? '#d4c69b' : ice, 0.29 * sin(pi * u), 0.035)
          }
          glow(x, 23, 89, '#f8ba50', 0.28, 0.122)
        }
        pic('spur', x, 49 + press * 2, 5)
        const frame = galloping ? Math.floor(el.stride * 32) % 32 : 20
        pose('charger', frame, 8, 202, 132, x, -18, 0.87, 6)
        glint(x, 49, gold, 0.37 + 0.51 * response)
        glint(x + 18, -26, '#fff8cd', galloping ? 0.42 + 0.25 * sin(el.stride * tau) : 0.39)
        glow(x - 24, -35, 25, '#febd67', 0.26 + 0.06 * cos(now * 2.74))
        if (galloping) glow(x - 39, 24, 18, gold, 0.18 * rate, 0.23)
        break
      }
      case 'furnace': {
        const charge = el.charging ? clamp((t - el.stroke) / 0.92) : 0
        const release = el.busy || n
        const drop = release ? clamp(age / 0.49) : 0
        const blast = release ? clamp((age - 0.37) * 9) * Math.exp(-Math.max(0, age - 0.55) * 2.6) : 0
        const phase = reduced.matches
          ? 0
          : now * 2.36 + charge * 4 + (release ? Math.min(age, 2.3) * 3.81 : 0)
        c.translate(0, 36)
        contact(0, 61, 142, 16)
        glow(0, -15, 199, '#e12a03', 0.19 + 0.08 * flicker, 0.63)
        glow(0, -4, 181, '#fa4806', 0.24 + 0.13 * charge + 0.27 * blast, 0.46)
        pic('forgewell', 0, 0, 6)
        shaft(-59, -5, 36, -100, 62, '#fd4c0b', 0.22)
        shaft(67, -8, -40, -92, 43, '#ff982e', 0.19)
        dustlight(0, -63, 155, 110, '#ff7137', 79, 1, 0.84)
        c.save()
        c.beginPath()
        c.ellipse(0, 0, 112.6, 23.5, 0, 0, tau)
        c.clip()
        const magma = c.createRadialGradient(0, -2, 4, 0, 0, 103)
        magma.addColorStop(0, '#fff7af')
        magma.addColorStop(0.22, '#ffc33b')
        magma.addColorStop(0.66, '#fb4e03')
        magma.addColorStop(1, '#a21f0b')
        c.fillStyle = magma
        c.fillRect(-124, -30, 249, 60)
        c.globalAlpha = 0.94
        c.drawImage(lavaCrust(), -131 + 10 * sin(phase * 0.15), -30 + 3 * cos(phase * 0.21), 262, 60)
        c.globalCompositeOperation = 'lighter'
        c.globalAlpha = 0.23
        c.scale(-1, 1)
        c.drawImage(lavaCrust(), -141 + 18 * cos(phase * 0.21), -35 + 5 * sin(phase * 0.13), 286, 71)
        c.scale(-1, 1)
        c.globalAlpha = 1
        glow(0, -5, 93, '#ffba26', 0.38 + blast, 0.32)
        c.restore()
        for (let j = 0; j < 29; j++) {
          const u = (j * 0.321 + phase * (0.038 + 0.012 * (j % 4))) % 1
          const x = sin(61 * j) * 111 + 18 * u * sin(j * 2.16),
            y = -12 - u * (34 + (j % 8) * 9)
          glow(x, y, 4.5, '#ff430e', sin(pi * u) * 0.56)
          glow(x, y, 1 + (j % 4) * 0.25, '#ffc771', sin(pi * u) * 0.91, 1.38)
        }
        if (!release || drop < 1) {
          const x = sin(drop * pi) * 6
          const y = -88 + (release ? 12 : charge * 12) + drop * drop * 98
          const r = 0.9 - 0.44 * drop
          const roll = Math.floor(drop * 21 + charge * 1.4) % 24
          glow(x, y + 19, 81, '#ff5c08', 0.29 + 0.29 * charge, 0.53)
          pose('ingot', roll, 6, 150, 144, x, y, r, 5)
          glow(x - 8, y + 25 * r, 56 * r, '#ff710b', 0.21 + 0.28 * flicker + 0.21 * charge, 0.23)
          glow(x + 38 * r, y - 9 * r, 21 * r, gold, 0.16 + flicker * 0.21, 0.51)
          glint(x + 36 * r, y - 22 * r, gold, (1 - drop) * (0.6 + 0.39 * response))
          if (charge > 0) {
            c.save()
            c.strokeStyle = '#ffe7a2'
            c.lineWidth = 2.7
            c.lineCap = 'round'
            c.shadowColor = '#ff5509'
            c.shadowBlur = 13
            c.beginPath()
            c.ellipse(0, y, 65, 41, -0.11, -pi / 2, tau * charge - pi / 2)
            c.stroke()
            c.restore()
          }
        }
        if (blast > 0.01) {
          for (let i = 0; i < 43; i++) {
            const a = (age - 0.36) * 1.7 + i * 0.044
            const x = sin(17 * i) * a * 25
            const y = 2 - a * (52 + cos(45 * i) * 39) + a * a * 35
            if (y > 13 || y < -116) continue
            glow(x, y, 3 + (i % 7), '#ff4704', blast, 1.92)
            glow(x, y, 2, '#ffdd5f', blast, 1.27)
          }
        }
        pic('lip')
        for (const s of [-1, 1]) {
          glow(111 * s, 1, 58, '#fc5816', 0.14 + flicker * 0.12, 0.63)
          glow(141 * s, -12, 32, '#a4b9ff', 0.088, 0.76)
        }
        glow(0, -6, 110, '#ff5e07', 0.2 + 0.6 * blast, 0.43)
        glow(0, -4, 107, '#ffd124', blast, 0.2)
        for (let k = -4; k <= 4; k++)
          glow(25 * k, 51 - 0.00155 * (25 * k) ** 2, 9, '#ff621b', 0.15 + 0.7 * charge + 0.69 * blast)
        break
      }
      case 'rally': {
        const shout = n ? clamp(1 - age * 0.65) : 0
        glow(-64, 7, 128, '#f87e22', 0.17 + 0.14 * flicker, 0.75)
        glow(95, -22, 99, '#579ae4', 0.17, 0.79)
        contact(0, 88, 172, 14, 0.84)
        pic('standard', 0, -8, 6)
        dustlight(-47, -18, 128, 171, '#ff9e44', 41, 1, 0.79)
        if (shout > 0.04) {
          c.save()
          c.globalCompositeOperation = 'lighter'
          for (let i = 0; i < 3; i++) {
            const u = (age * 1.44 + i / 3) % 1
            c.globalAlpha = 0.74 * sin(pi * u) * shout
            c.beginPath()
            c.ellipse(70, -47, 49 + u * 46, 38 + u * 31, -0.53, -0.77, 0.95)
            c.lineWidth = 2 * (1 - u) + 0.36
            c.strokeStyle = gold
            c.stroke()
          }
          c.restore()
        }
        function warHorn() {
          pic(
            'oliphant',
            0,
            -18 - 16 * p + 4 * press,
            7,
            -0.05 - 0.058 * p + 0.034 * shout * sin(24 * age),
            0.96 - 0.05 * press,
          )
          glint(82, -82 - 16 * p, gold, 0.31 + shout * 0.58)
          glow(54, -22 - 16 * p, 52, '#ff951c', 0.14 + 0.1 * flicker, 0.49)
        }
        if (n) warHorn()
        for (const i of [-2, 2, -1, 1, 0]) {
          const u = clamp((age - (i + 2) * 0.09) * 4.8)
          const eased = 1 - (1 - u) ** 3
          const raised = n ? eased : 1 - eased
          const x = i * (62 - 8 * raised)
          const y = 58 - 35 * raised + Math.abs(i) * (2 - 4 * raised) - 7 * sin(pi * u)
          const tilt = i * 0.093 * (1 - raised) + 0.073 * sin(u * pi * 2)
          contact(x + 3, y + 32, 38, 10, 0.82)
          pic('shield', x, y, 5, tilt, 0.83 + 0.13 * raised)
          glint(x - 15, y - 29, gold, 0.14 + 0.23 * clamp(cos(now * 0.97 + i * 1.64)))
          glow(x, y - 1, 13, '#ff6335', raised * (0.48 + 0.48 * shout))
          glint(x - 5, y - 7, gold, raised * (0.22 + 0.64 * sin(u * pi)))
        }
        if (!n) warHorn()
        break
      }

      case 'bell': {
        c.translate(0, 7)
        pic('yoke', 0, 0, 6)
        const swing = p * 0.38 * sin(age * 12.8) * Math.exp(-age * 2.25)
        contact(sin(-swing) * 103, 59, 69, 9, 0.91)
        glow(39 * lamp, 57, 53, '#e99231', 0.16 + 0.3 * response, 0.16)
        c.save()
        c.translate(0, -66)
        c.rotate(swing)
        pic('bell', 0, 66 + 3 * press, 6 - press * 3)
        glint(46 * lamp, 100 + 3 * press, gold, 0.16 + 0.69 * response)
        glow(19 * lamp, 57, 15, gold, 0.26 * response, 1.73)
        c.restore()
        clip(-73, 32, 146, 31)
        pic('hush', 0, 50 + 25 * p, 3)
        c.restore()
        glow(0, -77, 13, '#ffbb56', p * 0.57)
        break
      }
      case 'reveal': {
        pic('wicket', 0, 0, 7)
        if (p > 0.004) {
          clip(-105, -25, 227, 50, 3)
          c.fillStyle = '#27120f'
          c.fillRect(-105, -25, 227, 50)
          glow(7, 1, 136, '#a85e30', 0.4, 0.36)
          ink(el.getAttribute('message') || 'Northmere', 8, 2, 32, 205, 'Fell')
          c.restore()
        }
        contact(8, 30 - 68 * p, 137, 10 + 8 * p, 0.82)
        pic('shutter', 8, 5 - 68 * p, 6 + 3 * sin(pi * p))
        glow(8, -24, 131, '#ff8e35', p * 0.31, 0.095)
        glint(8 + 20 * lamp, 43 - 68 * p - 4 * lamp * lamp, gold, 0.14 + flash * 0.7)
        break
      }
      case 'type': {
        pic('crown', 0, 0, 5)
        for (let i = 0; i < 3; i++) {
          const x = (i - 1) * 83,
            u = clamp(1 - Math.abs(2 * p - i)),
            push = el.down?.i === i ? press : 0
          pic(['small', 'medium', 'large'][i], x, -4 + 7 * u + 1.6 * push, 7 - 5 * u)
          glow(x, 66, 14, '#ffaf32', u * 0.85)
          glow(x, 66, 5, '#fff3a6', u)
          glow(x, 50, 29, gold, u * (0.11 + response * 0.28), 1.52)
          glint(x, 66, gold, u * (0.36 + flash * 0.52))
        }
        break
      }
      case 'refresh': {
        c.translate(0, -23)
        pic('mine', 0, 0, 6)
        for (let i = 0; i < 8; i++) {
          const a = (i * pi) / 4,
            x = sin(a) * 61.5,
            y = -cos(a) * 61.5
          const light = el.busy
            ? reduced.matches
              ? 0.9
              : clamp(1 - Math.abs(age * 12 - i) * 0.52)
            : clamp(p * 9 - i)
          glow(x, y, 18, '#4cd3ff', light)
          glow(x, y, 4, '#def6ff', light)
        }
        const y = 43 + 54 * el.pos
        glow(0, 0, 48, '#58b8ff', el.busy ? 0.78 * clamp(1.3 - age) : 0.51 * p)
        clip(-14, -3, 28, y - 21)
        pic('links', 0, y - 96, 2)
        c.restore()
        const sway = el.down || reduced.matches ? 0 : 0.105 * sin(age * 19) * Math.exp(-age * 3.8)
        pic('pull', -sway * 31, y, 7, sway + Math.min(1, Math.abs(el.vel)) * 0.036 * sin(age * 12))
        glint(-20, y + 19, ice, 0.19 + response * 0.76)
        break
      }
      case 'timer': {
        pic('stair', 0, 0, 5)
        const a = p * tau
        for (let j = 1; j <= 12; j++) {
          const x = sin((j * pi) / 6) * 66,
            y = -cos((j * pi) / 6) * 66
          glow(x, y, 10, '#ffd056', 0.7 * clamp(p * 12 - j + 1))
          glow(x, y, 4, '#fff3bd', 0.88 * clamp(p * 12 - j + 1))
        }
        c.save()
        c.rotate(a)
        pic('tip', 0, -80, 4, 0, 0.76)
        glint(0, -69, gold, 0.2 + response * 0.65)
        c.restore()
        ink(
          el.running || el.seconds !== n * 300 ? timecode(el.seconds) : String(n * 5),
          0,
          0,
          el.running ? 23 : 33,
          78,
        )
        ink(el.running ? 'Ⅱ' : 'MIN', 0, 21, 11, 35)
        if (el.running) {
          // A short gilt needle advances one notch with each tick.
          const turn = ((60 - (el.seconds % 60)) * tau) / 60
          c.save()
          c.rotate(turn)
          line(0, -35, 0, -44, '#32200e', 2.7)
          line(-0.4, -35, -0.4, -44, '#ffd488', 1.36)
          glow(0, -40, 4, '#ffc564', 0.7)
          c.restore()
        }
        break
      }
      case 'music': {
        const x = (p - 0.5) * 264
        pic('bough', 0, 0, 7)
        for (let j = -131; j <= x; j += 7) glow(j, 0, 7, '#ffbc4f', 0.43, 1.3)
        pic('grain', x, press * 2, 7 - press * 3, x / 53, 1 - 0.04 * press)
        glow(x, 0, 15, '#ffb339', el.running ? 0.72 + 0.23 * cos(6 * t) : 0.16)
        glint(x, 0, gold, 0.27 + flash * 0.69)
        if (running) {
          for (let j = 0; j < 18; j++) {
            const u = (t * (0.36 + (j % 4) * 0.044) + j * 0.39) % 1
            const px = (clamp(p - u * 0.061) - 0.5) * 264 + u * 33 * sin(7 * j + t)
            glow(px, -6 - u * (46 + 9 * (j % 5)), 1.1 + (j % 4) * 0.63, '#d9ff88', 0.9 * sin(pi * u))
          }
        }
        break
      }
      case 'stereo': {
        const x = 208 * (p - 0.5)
        pic('bridle', 0, 0, 7)
        pic('rosette', x, press * 2, 6 - press * 3, 0, 1 - 0.048 * press)
        glow(x, 0, 15, '#ff8764', 0.24 + 0.41 * press)
        for (let s of [-1, 1]) {
          const power = clamp((p - 0.5) * 2 * s)
          glint(164 * s, -31, gold, 0.14 + power * (0.37 + 0.45 * response))
          glow(149 * s, -7, 52, gold, 0.2 * power * response)
        }
        glint(x - 3, -3, '#ffd3ad', 0.22 + 0.71 * flash)
        break
      }
      case 'rain': {
        pic('wallworks', 0, 0, 6)
        clip(-61, -42, 122, 120)
        const flow = c.createLinearGradient(0, -42, 0, 78)
        flow.addColorStop(0, '#06171c')
        flow.addColorStop(0.72, '#326076')
        flow.addColorStop(1, '#9cb0b3')
        c.fillStyle = flow
        c.fillRect(-61, -42, 122, 120)
        const phase = reduced.matches ? 0 : t * 160
        // Varying widths and speeds break up the sheet under each bar of the sluice.
        for (let i = -6; i <= 6; i++) {
          const x = i * 10.8 + 1.33 * sin(phase * 0.047 + i)
          const shimmer = sin(phase * 0.068 + i * 4.14)
          glow(x, 39 + shimmer * 9, 5.25 + 1.6 * shimmer, '#a3e6ff', 0.14 + 0.08 * shimmer, 16)
          line(x - 4, -42, x - 3.9 + shimmer * 1.4, 78, '#08192949', 1.5)
        }
        for (let i = 0; i < 184; i++) {
          const x = ((i * 47.346) % 122) - 61,
            y = ((i * 32.21 + phase * (1 + 0.28 * sin(i))) % 155) - 72
          line(
            x,
            y,
            x + 0.54 * sin(i),
            y + 4 + 19 * (1 + sin(i * 19)),
            i % 3 ? '#d9fcff42' : '#08232e77',
            0.5 + (i % 5) * 0.31,
          )
          if (i < 55) glow(x, 79 + sin(i * 56 + phase * 0.019) * 3, 4 + (i % 6), '#d4faff', 0.31)
        }
        pic('sluice', 0, 23 - 111 * p, 7)
        c.restore()
        pic('dam', 0, 52 - 96 * p, 6 - press * 3)
        glint(-17, 36 - 96 * p, ice, 0.19 + flash * 0.5)
        glow(0, 74, 89, '#78cfff', 0.35 * p, 0.3)
        if (p > 0.04) {
          for (let i = 0; i < 54; i++) {
            const u = ((reduced.matches ? 0 : t) * (1.77 + 0.14 * (i % 5)) + i * 0.678) % 1
            const x = 54 * sin(i * 7.717) + u * 24 * cos(i * 3.85)
            const y = 77 + (u * u - u) * (27 + 101 * p * (0.52 + 0.48 * sin(i * 11)))
            glow(
              x,
              y,
              0.56 + (i % 6) * 0.22,
              ice,
              clamp(p * 2.4) * sin(pi * u),
              1 + 0.8 * Math.abs(2 * u - 1),
            )
          }
        }
        break
      }
      case 'send': {
        c.translate(0, 15)
        pic('pyres', 0, 0, 7)
        const depress = Math.max(press, clamp(1 - age * 4))
        pic('strike', -121, 3 * depress, 7 - 4 * depress, 0, 1 - 0.072 * depress)
        for (let j = 0; j < 4; j++) {
          const a = age - 0.13 - j * 0.26,
            x = -54 + 56 * j,
            y = [-43, -56, -41, -49][j]
          if (a < 0 || (!el.busy && !n)) continue
          const power = clamp(a * 9) * clamp((2.54 - a) * 1.9)
          glow(x, 14, 10, '#ffac39', clamp(8 * a))
          glow(x, 14, 4, '#fffaba', clamp(8 * a))
          if (power <= 0) {
            glow(x, y, 14, '#ff6119', 0.52)
            continue
          }
          const heat = firepower(j)
          glow(x, y - 4, 54, '#ff5112', heat * 0.54)
          glow(x, y + 18, 32, '#ff8623', heat * 0.31, 1.46)
          // Hot tongues at the base feed progressively cooler, wind-bent tips.
          c.save()
          c.globalCompositeOperation = 'lighter'
          for (let q = 0; q < 8; q++) {
            const cycle = a * (12 + q * 0.49) + q * 6.97 + j * 2.1
            const root = x + 7 * sin(q * 7.52)
            const height = power * (21 + 10 * sin(cycle) + 7 * cos(0.52 * cycle + q))
            const tip = root + 2 + sin(0.76 * cycle) * 7
            const w = 2.3 + 1.55 * cos(q)
            const g = c.createLinearGradient(0, y, 0, y - height)
            g.addColorStop(0, '#ffec97')
            g.addColorStop(0.44, '#ff9419')
            g.addColorStop(0.81, '#ff5007b0')
            g.addColorStop(1, '#ff400000')
            c.beginPath()
            c.moveTo(root - w, y + 2)
            c.bezierCurveTo(root - w * 2, y - height * 0.47, tip + 6, y - height * 0.62, tip, y - height)
            c.bezierCurveTo(tip + 10, y - height * 0.65, root + w * 1.3, y - height * 0.34, root + w, y + 2)
            c.fillStyle = g
            c.globalAlpha = power * 0.7
            c.fill()
          }
          c.restore()
          for (let i = 0; i < 18; i++) {
            const u = (a * (0.85 + 0.237 * (i % 4)) + 0.619 * i) % 1
            const xx = x + u * u * 17 + sin(11 * i) * 9 + sin(i * 7 + a * 6) * u * 9
            const yy = y - u * (45 + 5 * (i % 7))
            const alpha = heat * clamp((yy + 121) / 9) * sin(pi * u)
            if (alpha < 0.01) continue
            glow(xx, yy, 3.5, '#ff721f', 0.62 * alpha)
            glow(xx, yy, 1.06, '#ffe5a6', alpha, 1.55 + 1.45 * sin(i * 2) ** 2)
          }
          for (let m = 0; m < 26; m++) {
            const u = (a * (2 + (m % 3) * 0.26) + m * 0.383) % 1
            const xx = x + sin(m * 19.72) * 7 * (1 - u) + sin(u * 6 + m + a * 10) * 5 * u,
              yy = y - u * power * (24 + (m % 7) * 3)
            glow(xx, yy, (1 - u) * 6.3 + 1.1, u > 0.4 ? '#ff5310' : '#ffb237', power * 0.46, 1.96)
            if (m % 6 === 0) glow(xx + sin(m) * 8, yy - 12, 1.52, '#ffe470', power)
          }
        }
        break
      }
      case 'focus': {
        const x = -74 + 148 * p
        c.translate(0, 12)
        glow(4 + 44 * p, -8, 187, '#0bad71', 0.15 * (1 - p), 0.57)
        pic(p === 1 ? 'keep' : 'lit', 0, 0, 7)
        clip(-120, -45, 240, 90, 45)
        if (p < 1) {
          glow((x + 120) / 2, 0, 100, '#81ffbb', 0.13, 0.55)
          const shade = c.createLinearGradient(0, -45, 0, 45)
          shade.addColorStop(0, '#031015d9')
          shade.addColorStop(0.27, '#041c1c24')
          shade.addColorStop(0.65, '#02061411')
          shade.addColorStop(1, '#031015de')
          c.fillStyle = shade
          c.fillRect(-120, -45, 240, 90)
          for (let j = 0; j < 19; j++) {
            const a = sin(j * 11 + (response + 1) * 4 + p * 7 + now * 0.42)
            const xx = 15 * ((j % 15) - 7) + 3
            glow(xx, 21 * a, 1.1 + (j % 4) * 0.4, '#beffcc', 0.24 + 0.45 * a * a, 1.56)
          }
        }
        pic('mail', x - 90, 0, 3)
        if (p > 0.69) glow(x - 36, 0, 12, '#bceeff', 0.23 * (1 - p), 3.8)
        c.restore()
        glow(0, -69, 18, '#53f8bd', 0.59 * (1 - p))
        for (let s of [-128, 128]) glow(s, 0, 24, '#50f3a8', 0.5 * (1 - p))
        pic('quiet', x, 0, 6 - 2.6 * press, -0.14 * sin(pi * p), 1 - 0.05 * press)
        glow(x + 40, 0, 18, '#36ff9a', 0.42 * (1 - p), 2.14)
        const theta = lamp * 1.07
        glint(x + 42 * sin(theta), -42 * cos(theta), ice, 0.28 + 0.61 * response, theta)
        glint(0, -71, '#88ffce', (1 - p) * (0.28 + 0.5 * flash))
        if (p > 0.97 && n && age < 2.4) {
          const u = clamp((age - 0.36) / 1.81)
          glint(-49 + 54 * u, 8 + 2 * sin(7 * u), '#ff976e', 0.75 * sin(pi * u))
        }
        // The pale moth comes to rest on a single sliver of light in the iron.
        if (n && age > 2.65) {
          const u = clamp((age - 2.65) / 1.45),
            a = (1 - u) ** 2
          c.save()
          c.globalAlpha = clamp(6 * u)
          c.translate(-49 - 65 * a + 10 * sin(12 * u) * a, 8 - 86 * a)
          c.rotate(-0.31 + a * sin(11 * u))
          glow(0, 0, 26, '#dae9f3', 0.35 * u)
          c.scale(0.94 + 0.53 * cos(56 * u) * (1 - u), 1)
          for (let s of [-1, 1]) {
            c.save()
            c.scale(s, 1)
            c.fillStyle = '#ffedc9'
            c.beginPath()
            c.moveTo(0, -2)
            c.quadraticCurveTo(4, -8, 12, -7)
            c.quadraticCurveTo(10, -1, 6, 1)
            c.quadraticCurveTo(9, 5, 3, 7)
            c.closePath()
            c.fill()
            line(1, -3, 3, -7, '#ffebbf', 0.63)
            line(1, -1, 8, -4, '#b69862', 0.6)
            c.restore()
          }
          line(0, -3, 0, 5, '#c5a66e', 1.63)
          c.restore()
        }
        break
      }
      case 'lock': {
        const x = 62 + 54 * p
        pic('seam', 0, 0, 5)
        glow(0, 0, 98, '#fc4816', 0.44 * p, 0.32)
        pic('claw', -x, 0, 5)
        pic('fang', x, 0, 5)
        pic('key', 0, press * 2, 8 - press * 3, (pi / 2) * p, 0.98 - 0.07 * press)
        for (let s of [-1, 1]) glow((x - 56) * s, 0, 16, '#ff5017', p * 0.36, 3.22)
        glint(-27, -27, '#ffe3ae', 0.18 + 0.53 * flash)
        break
      }
      case 'archive': {
        c.translate(0, 6)
        pic('tide', 0, 0, 6)
        const x = 214 * (p - 0.5)
        for (let i = 0; i < 23; i++) {
          const xx = -133 + i * 12,
            yy = 19 * sin(i * 82)
          glow(
            xx,
            yy,
            6 + (i % 6),
            '#ffeed3',
            0.18 + 0.38 * sin(i * 7.34 + 4 * Math.min(age, 1.4)) ** 4,
            0.14,
          )
        }
        const v = clamp(el.vel, -3, 3)
        const wake = clamp(0.92 - Math.min(age, 1.48) * 0.6) + clamp(Math.abs(v) * 0.47)
        if (wake > 0.01)
          for (let i = 0; i < 30; i++) {
            const u = i / 30,
              px = x + (n ? -1 : 1) * (23 + u * 93)
            if (Math.abs(px) > 143) continue
            const py = 16 + sin(u * 25) * 3 + u * (i % 2 ? 15 : -13)
            glow(px, py, 5 + (i % 6), ice, 0.73 * (1 - u) * wake, 0.18)
          }
        const bob = sin(now * 2.28 + x * 0.026)
        contact(x - 2, 29, 49, 6, 0.82)
        pic(
          'sail',
          x,
          3 + 1.5 * bob + press * 2,
          6 - press * 2,
          0.018 * bob + 0.029 * v + 0.084 * sin(age * 13) * Math.exp(-age * 3),
        )
        glint(x - 5, -62, gold, 0.22 + response * 0.64)
        glint(x + 27, 21, ice, 0.24 + flash * 0.67)
        break
      }
    }
    c.restore()
    particles()
    finish?.apply(el, now, lamp, el.tilt * follow, response, T.reflections, p)
    halation()
    if (cinematic) {
      // Feather scattered light at the edge of each transparent control.
      c.save()
      c.globalCompositeOperation = 'destination-in'
      const fade = c.createLinearGradient(0, -114, 0, 114)
      fade.addColorStop(0, '#0000')
      fade.addColorStop(0.064, '#000')
      fade.addColorStop(0.961, '#000')
      fade.addColorStop(1, '#0000')
      c.fillStyle = fade
      c.fillRect(-210, -114, 420, 228)
      c.restore()
    }
  }
  onSound((on) => {
    if (sound.on !== on) sound.mute()
  })
  document.addEventListener('fellowship-silence', () => sound.level())
  customElements.define(
    TAG,
    class extends KitControl {
      connectedCallback() {
        if (this.getAttribute('kind') !== KIND) this.setAttribute('kind', KIND)
        super.connectedCallback()
      }
    },
  )
})()
