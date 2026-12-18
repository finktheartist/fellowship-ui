;(() => {
  'use strict'
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
  const now = () => performance.now() * 0.001
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const root = document.documentElement
  const HOSTED = true
  const controls = new Set()
  const catalog = {
    sword: ['Reforged', 'Merge changes', 'Slide the hilt to join the blade', 'Merged · Tap to separate', 0],
    glass: [
      'Star-glass',
      'Light mode',
      'Lift the stopper to let the light out',
      'Light mode · Tap to seal the glass',
      1,
    ],
    bread: ['Waybread', 'Portion counter', 'Snap off a square', '', 2],
    pool: ['The seeing pool', 'Compare versions', 'Drag the leaf', '', 3],
    moth: [
      'A quiet summons',
      'Request help',
      'Hold until the ring fills, then release',
      'Help called · Tap to recall',
      4,
    ],
    dam: ['Break the dam', 'Clear queue', 'Pull the ring up', 'Queue cleared', 5],
  }
  let ctx,
    bank,
    bus,
    enabled = true
  const T = tuned(
    {
      volume: [0.73, 0, 1, 0.01],
      pace: [1, 0.55, 1.7, 0.01],
      hold: [0.6, 0.25, 1.6, 0.05],
      glow: [1, 0, 1.6, 0.05],
      dust: [1, 0, 1.7, 0.05],
      stereo: [1, 0, 1.5, 0.05],
      depth: [1, 0, 1.6, 0.05],
      reflections: [1, 0, 1.4, 0.05],
    },
  )
  function enableAudio() {
    if (!enabled || !window.AudioContext) return false
    if (!ctx) {
      ctx = audioContext()
      bus = ctx.createGain()
      bus.gain.value = T.volume
      const c = ctx.createDynamicsCompressor()
      c.threshold.value = -15
      bus.connect(c).connect(ctx.destination)
      bank = new KitRecordings(ctx, bus)
    }
    if (ctx.state === 'suspended') ctx.resume()
    return true
  }
  function play(name, level = 0.25, speed = 1, pan = 0, delay = 0, id = '') {
    if (enableAudio()) bank.play(name, level, speed, pan * T.stereo, delay, id)
  }
  function silence(k) {
    if (!bank) return
    for (let i = 0; i < 16; i++) bank.stop(k + i)
  }
  function score(k, from = 0, to = Infinity, amp = 1, pan = 0) {
    if (!enableAudio()) return
    silence(k)
    const notes = studies[catalog[k][4]][6]
    notes.forEach(([at, name, gain, speed, stereo], i) => {
      if (at >= from && at < to) play(name, gain * amp, speed, pan + stereo, (at - from) / T.pace, k + i)
    })
  }
  function setLight(day, save = true) {
    root.classList.toggle('day', day)
    for (const el of controls) el.wake()
  }
  const visibility =
    window.IntersectionObserver &&
    new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        target.inView = isIntersecting
        if (isIntersecting) target.wake()
      }
    })
  const activeEvents = {
    sword: ['separate', 'merge'],
    glass: ['close', 'open'],
    moth: ['recall', 'request-help'],
    dam: ['restore', 'clear-queue'],
  }
  const count = (bits) => bits.toString(2).replace(/0/g, '').length
  class KitObject extends HTMLElement {
    constructor() {
      super()
      this.tune = T
      this.bits = 0
      this.pieces = [0, 0, 0, 0]
      this.since = [5, 5, 5, 5]
      this.age = 10
      this.last = now()
      this.time = 0
      this.lightX = this.lightY = this.aimX = this.aimY = 0
      this.scheduled = 0
      this.charge = 0
      this.pulse = 0
      this.rotation = 0
      this.hover = -1
      this.hovering = 0
      this.speed = 0
      this.grip = 0
      this.rings = []
      this.lastRipple = -5
      this.inView = true
      this.lastCue = -9
    }
    connectedCallback() {
      if (this.abort) return
      const k = (this.kind = this.getAttribute('kind'))
      if (k === 'dam') this.orders = ['Sword', 'Shield', 'Helm', 'Spear', 'Axe']
      const [title, role] = catalog[k]
      this.abort = new AbortController()
      controls.add(this)
      const on = (node, event, callback) =>
        node.addEventListener(event, callback, { signal: this.abort.signal })
      this.innerHTML =
        '<div class="stage"><canvas width="768" height="512" aria-hidden="true"></canvas></div>' +
        '<div class="reading"><span role="status" aria-live="polite"></span><button type="button" class="undo" hidden>Undo</button></div>'
      on(this, 'keydown', () => delete this.dataset.hand)
      on(this, 'focusout', (e) => {
        if (!this.contains(e.relatedTarget)) delete this.dataset.hand
      })
      this.stage = this.querySelector('.stage')
      this.canvas = this.querySelector('canvas')
      this.ctx = this.canvas.getContext('2d')
      this.text = this.querySelector('.reading span')
      this.undo = this.querySelector('.undo')
      on(this.undo, 'click', () => {
        this.toggle(0)
        this.buttons[0].focus({ preventScroll: true })
      })
      this.buttons = Array.from({ length: k === 'bread' ? 4 : 1 }, (_, i) => {
        const el = document.createElement('button')
        el.type = 'button'
        el.disabled = true
        el.setAttribute('aria-label', k === 'bread' ? 'Portion ' + (i + 1) : role)
        if (k === 'bread') el.className = 'piece'
        else if (k === 'pool') {
          el.setAttribute('role', 'slider')
          el.setAttribute('aria-valuemin', '0')
          el.setAttribute('aria-valuemax', '100')
        } else if (k === 'glass') el.setAttribute('role', 'switch')
        on(el, 'pointerdown', (e) => this.start(e, i))
        on(el, 'pointermove', (e) => this.move(e))
        on(el, 'pointerup', (e) => this.end(e))
        on(el, 'pointercancel', (e) => this.cancel(e))
        on(el, 'lostpointercapture', (e) => this.cancel(e))
        on(el, 'contextmenu', (e) => e.preventDefault())
        on(el, 'pointerenter', () => {
          this.hovering = 1
          this.hover = i
          this.wake()
        })
        on(el, 'pointerleave', () => {
          this.hovering = 0
          this.aimX = this.aimY = 0
          this.hover = -1
          this.wake()
        })
        on(el, 'keydown', (e) => this.key(e, i))
        on(el, 'keyup', (e) => {
          if (this.down?.key === e.key) {
            e.preventDefault()
            this.end(e)
          }
        })
        on(el, 'blur', () => {
          if (this.down?.key) this.cancel()
        })
        on(el, 'click', (e) => {
          if (e.detail === 0 && !this.down && now() - this.lastKey > 0.2) this.activate(i)
        })
        this.stage.append(el)
        return el
      })
      on(this.stage, 'pointermove', (e) => {
        if (reduced.matches) return
        const r = this.stage.getBoundingClientRect()
        this.aimX = clamp(((e.clientX - r.x) / r.width - 0.5) * 1.84, -0.95, 0.95)
        this.aimY = clamp(((e.clientY - r.y) / r.height - 0.5) * 1.4, -0.75, 0.75)
        this.wake()
      })
      this.lastKey = -8
      this.reset(true)
      this.watcher = new ResizeObserver(() => this.size())
      this.watcher.observe(this.stage)
      visibility?.observe(this)
      this.ready = WonderArt.load(k).then(() => {
        this.loaded = true
        this.dataset.surface = 'canvas'
        try {
          this.lighting = WonderLight.create(this)
        } catch (err) {
          console.warn('Surface lighting unavailable', err)
        }
        this.setAttribute('data-ready', '')
        this.buttons.forEach((b) => (b.disabled = false))
        this.size()
        this.paint()
        this.wake()
      })
    }
    disconnectedCallback() {
      this.abort?.abort()
      this.abort = null
      this.watcher?.disconnect()
      this.lighting?.dispose()
      visibility?.unobserve(this)
      controls.delete(this)
      this.sleep()
    }
    size() {
      const width = this.stage.clientWidth
      if (!width) return
      const w = clamp(Math.ceil((width * devicePixelRatio * 1.25) / 3) * 3, 576, 1536)
      if (this.canvas.width !== w) {
        this.canvas.width = w
        this.canvas.height = (w * 2) / 3
        if (this.loaded && !this.inView) this.paint()
      }
      this.wake()
    }
    reset(initial = false) {
      this.down = null
      this.rings = []
      this.charge = 0
      this.grip = 0
      this.value =
        this.kind === 'pool' ? 50 : this.kind === 'glass' && initial && root.classList.contains('day') ? 1 : 0
    }
    get value() {
      return this.n ?? 0
    }
    set value(v) {
      const k = this.kind
      if (!k) {
        this.n = Number(v)
        return
      }
      this.n = clamp(Math.round(+v || 0), 0, k === 'pool' ? 100 : k === 'bread' ? 4 : 1)
      if (k === 'glass') setLight(!!this.n)
      if (k === 'dam') this.queue = this.n ? [] : this.orders.slice()
      if (k === 'bread') {
        this.bits = (1 << this.n) - 1
        this.pieces = this.pieces.map((_, i) => +(i < this.n))
        this.since.fill(5)
      }
      this.goal = this.pos = k === 'pool' ? this.n / 100 : this.n
      this.age = 8
      this.speed = 0
      this.sync()
      this.wake()
    }
    emit(type) {
      this.dispatchEvent(
        new CustomEvent(type, {
          bubbles: true,
          detail: {
            kind: this.kind,
            value: this.value,
            ...(this.kind === 'bread' ? { portions: this.bits } : {}),
            ...(this.kind === 'dam' ? { pending: this.queue.length, queue: this.queue.slice() } : {}),
          },
        }),
      )
    }
    commit(type) {
      this.sync()
      this.wake()
      this.emit('input')
      this.emit('change')
      if (type) this.emit(type)
    }
    sync() {
      const k = this.kind,
        b = this.buttons[0],
        v = this.n
      let text = catalog[k][v ? 3 : 2]
      if (k === 'bread') {
        this.buttons.forEach((button, i) => {
          button.setAttribute('aria-pressed', String(!!(this.bits & (1 << i))))
        })
        text =
          v === 4
            ? 'All four served · Tap a space to return one'
            : v
              ? v + ' served · ' + (4 - v) + ' left'
              : 'Snap off a square · 4 left'
      } else if (k === 'pool') {
        b.setAttribute('aria-valuenow', v)
        b.setAttribute('aria-valuetext', v + '% daylight')
        text =
          v === 0
            ? 'Midnight · Drag right for daylight'
            : v === 100
              ? 'Noon · Drag left for night'
              : 'Drag the leaf · ' + v + '% daylight'
      } else if (k === 'glass') b.setAttribute('aria-checked', String(!!v))
      else {
        b.setAttribute('aria-pressed', String(!!v))
        if (k === 'moth' && this.down && !v)
          text = this.charge >= 1 ? 'Release to send' : 'Hold until the ring fills'
        if (k === 'dam' && !v) text += ' · ' + this.queue.length + ' waiting'
        if (k === 'dam' && this.down && !v && this.grip > 0.06)
          text = this.grip > 0.7 ? 'Release to clear' : 'Keep lifting the pin'
      }
      if (this.text.textContent !== text) this.text.textContent = text
      this.undo.hidden = k !== 'dam' || !v
      if (this.undo.hidden === false) this.undo.setAttribute('aria-label', 'Undo clear queue')
      this.stage.title = text
      if (k !== 'bread') b.setAttribute('aria-description', text)
    }

    toggle(next) {
      const k = this.kind,
        v = +!!next
      if (this.n === v) {
        this.goal = v
        this.wake()
        return
      }
      this.n = this.goal = v
      this.age = 0
      if (k === 'glass') setLight(!!v)
      if (k === 'dam') {
        if (v) this.orders = this.queue.splice(0)
        else this.queue = this.orders.slice()
      }
      this.grip = 0
      if (v) score(k, { sword: 0.38, glass: 0, moth: 0.63, dam: 0.41 }[k])
      else {
        silence(k)
        play({ sword: 'iron', glass: 'knock', moth: 'leaf', dam: 'chain' }[k], 0.33, 0.89, 0, 0, k + '0')
        play({ sword: 'snap', glass: 'hasp', moth: 'harp', dam: 'damp' }[k], 0.31, 0.82, 0, 0.19, k + '1')
      }
      if (k === 'glass' && v && !reduced.matches) {
        const impact = (Math.max(0, 0.82 - this.pos) * 0.67) / T.pace
        play('knock', 0.27, 1.37, 0.43, impact, 'glass12')
        play('brass_pick', 0.11, 1.22, 0.48, impact + 0.07, 'glass13')
      }
      this.commit(activeEvents[k][v])
    }
    piece(i) {
      this.bits ^= 1 << i
      this.n = count(this.bits)
      this.since[i] = 0
      this.age = 0
      if (this.bits & (1 << i)) score('bread', 0.29, 2, 0.96, i % 2 ? 0.2 : -0.35)
      else {
        silence('bread')
        play('leaf', 0.27, 1.26)
        play('damp', 0.24, 1.31, 0, 0.12)
      }
      this.commit('portion')
    }
    compare(v, done = false) {
      v = clamp(Math.round(v), 0, 100)
      const changed = v !== this.n
      if (changed) {
        const t = now()
        this.goal = v / 100
        this.n = v
        if (t - this.lastRipple > 0.085) {
          this.rings = this.rings.filter((a) => this.time - a[1] < 1)
          this.rings.push([322 + this.pos * 883, this.time])
          this.lastRipple = t
        }
        if (t - this.lastCue > 0.2) {
          this.lastCue = t
          play('pool', 0.15 + Math.min(this.speed * 0.05, 0.12), 1.23 + v / 320, (v - 50) * 0.011, 0, 'swish')
        }
        this.sync()
        this.emit('input')
        this.wake()
      }
      if (done) {
        this.emit('change')
        if (v === 100 || v === 0) play('hall', 0.25, v === 100 ? 1.08 : 0.71, (v - 50) * 0.01, 0, 'rim')
      }
    }
    activate(i = 0) {
      const k = this.kind
      if (k === 'bread') this.piece(i)
      else if (k === 'pool') this.compare(this.n >= 50 ? 0 : 100, true)
      else this.toggle(!this.n)
    }
    start(e, i) {
      if (this.down || e.button !== 0 || !e.isPrimary) return
      e.preventDefault()
      // Focusing in code makes a browser draw the keyboard ring even for a finger or a mouse. The mark says a hand did it;
      // any key, or focus leaving the control, takes the mark off again.
      this.dataset.hand = ''
      e.currentTarget.focus({ preventScroll: true })
      e.currentTarget.setPointerCapture(e.pointerId)
      this.down = {
        id: e.pointerId,
        i,
        x: e.clientX,
        y: e.clientY,
        base: this.n,
        at: now(),
        rect: this.stage.getBoundingClientRect(),
      }
      this.press()
      if (this.kind === 'pool') this.scrub(e)
    }
    press() {
      const k = this.kind
      enableAudio()
      if (k === 'moth' && !this.n) score(k, 0, 0.6)
      if (k === 'sword' && !this.n) score(k, 0, 0.38)
      if (k === 'glass') play('brass_pick', 0.2, 0.87)
      if (k === 'bread') score(k, 0, 0.29)
      if (k === 'pool') play('row', 0.19, 0.92, 0, 0, 'swish')
      if (k === 'dam' && !this.n) score(k, 0, 0.41)
      this.wake()
      this.sync()
    }
    scrub(e) {
      const r = this.down.rect
      const x = (e.clientX - r.left) / r.width
      this.compare((100 * (x - 0.216)) / 0.568)
    }
    move(e) {
      const d = this.down
      if (!d || d.id !== e.pointerId) return
      const k = this.kind
      const dx = e.clientX - d.x,
        dy = e.clientY - d.y
      d.moved ||= Math.hypot(dx, dy) > 5
      if (!d.moved) return
      if (k === 'pool') this.scrub(e)
      if (k === 'sword' || k === 'glass') {
        const step =
          k === 'glass'
            ? (-dy + dx * 0.32) / (0.29 * d.rect.height)
            : (dx - 0.28 * dy) / (0.19 * d.rect.width)
        this.goal = clamp(d.base + step)
        d.analog = this.goal
      }
      if (k === 'dam' && !d.base) {
        this.grip = clamp(-dy / (d.rect.height * 0.23))
        this.sync()
      }
      this.wake()
    }
    end(e) {
      const d = this.down
      if (!d || (d.id !== undefined && d.id !== e.pointerId)) return
      if (d.key) this.lastKey = now()
      const k = this.kind
      if (d.id !== undefined) {
        this.move(e)
        const r = d.rect,
          margin = 22
        const outside =
          e.clientX < r.left - margin ||
          e.clientX > r.right + margin ||
          e.clientY < r.top - margin ||
          e.clientY > r.bottom + margin
        if (outside && !['pool', 'glass', 'sword', 'dam'].includes(k)) {
          this.cancel()
          return
        }
      }
      this.down = null
      if (k === 'moth' && !d.base) {
        const ok = now() - d.at >= T.hold - 0.015
        this.charge = 0
        if (ok) this.toggle(1)
        else {
          silence(k)
          play('leaf', 0.14, 0.88)
        }
      } else if (k === 'pool') {
        if (d.key) this.activate()
        else if (d.base !== this.n) this.compare(this.n, true)
      } else if (k === 'dam' && !d.base) {
        if (this.grip >= 0.7 || (d.key && now() - d.at >= T.hold - 0.015)) this.toggle(1)
        else {
          silence('dam')
          play('damp', 0.27, 1.1)
        }
        this.grip = 0
      } else if (d.analog != null) this.toggle(d.analog >= 0.5)
      else this.activate(d.i)
      this.sync()
      this.wake()
    }
    cancel(e) {
      const d = this.down
      if (!d || (e && d.id !== e.pointerId)) return
      this.down = null
      if (this.kind === 'pool') {
        this.n = d.base
        this.goal = this.n / 100
        this.emit('input')
      } else this.goal = this.n
      this.charge = this.grip = 0
      silence(this.kind)
      this.sync()
      this.wake()
    }
    key(e, i) {
      const k = this.kind,
        key = e.key
      if (key === 'Escape' && this.down) {
        this.cancel()
        e.stopPropagation()
        return
      }
      const steps = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, Home: -100, End: 100 }
      if (k === 'pool' && Object.hasOwn(steps, key)) {
        e.preventDefault()
        this.compare(this.n + steps[key] * (e.shiftKey ? 1 : 5), true)
        return
      }
      if (k === 'glass' && Object.hasOwn(steps, key)) {
        e.preventDefault()
        this.toggle(steps[key] > 0)
        return
      }
      if (![' ', 'Enter'].includes(key)) return
      e.preventDefault()
      if (this.down || e.repeat) return
      this.lastKey = now()
      this.down = { key, i, base: this.n, at: now() }
      this.press()
    }
    sleep() {
      clearTimeout(this.idle)
      cancelAnimationFrame(this.scheduled)
      this.scheduled = 0
    }
    wake() {
      if (
        !this.loaded ||
        this.scheduled ||
        !this.inView ||
        document.hidden ||
        this.hidden ||
        !this.isConnected
      )
        return
      clearTimeout(this.idle)
      this.scheduled = requestAnimationFrame((ms) => this.frame(ms * 0.001))
    }
    frame(t) {
      this.scheduled = 0
      if (!this.inView || this.hidden || document.hidden) return
      const dt = clamp(t - this.last, 0.001, 0.092) * T.pace,
        k = this.kind
      this.last = t
      this.age += dt
      this.time += dt
      const damp = 1 - Math.exp(-dt * 10)
      this.lightX += (this.aimX - this.lightX) * damp
      this.lightY += (this.aimY - this.lightY) * damp
      if (this.down && !this.down.base) {
        if (k === 'moth' || (k === 'dam' && this.down.key)) {
          const phase = clamp((t - this.down.at) / T.hold)
          if (phase === 1 && this.charge < 1) play('crystal', 0.23, 1.13)
          this.charge = phase
          if (k === 'dam') this.grip = phase
          this.sync()
        }
      }
      this.pulse += dt * (this.charge * 13 + Math.sin(this.pos * Math.PI) * 25 + this.hovering * 3)
      const old = this.pos
      if (reduced.matches) this.pos = this.goal
      else if (this.down?.analog != null || k === 'pool') {
        this.pos += (this.goal - this.pos) * (1 - Math.exp(-dt * (this.down ? 42 : 15)))
      } else {
        const span = { sword: 0.22, glass: 0.67, bread: 0.32, moth: 1.15, dam: 1.04 }[k]
        this.pos += clamp(this.goal - this.pos, -dt / span, dt / span)
      }
      if (Math.abs(this.goal - this.pos) < 0.0005) this.pos = this.goal
      this.speed = Math.abs(old - this.pos) / dt
      if (k === 'dam' && !reduced.matches) this.rotation += dt * (0.47 + 1.45 * this.pos * this.pos)
      if (k === 'bread') {
        for (let i = 0; i < 4; i++) {
          const goal = +!!(this.bits & (1 << i))
          this.pieces[i] += clamp(goal - this.pieces[i], -dt * 2.92, dt * 2.92)
          if (reduced.matches) this.pieces[i] = goal
          this.since[i] += dt
        }
      }
      this.paint()
      if (
        this.down ||
        this.pos !== this.goal ||
        this.age < 1.85 ||
        this.speed > 0.003 ||
        Math.abs(this.aimX - this.lightX) + Math.abs(this.aimY - this.lightY) > 0.005
      )
        this.wake()
      else if (!reduced.matches && k !== 'bread' && !(k === 'sword' && this.n) && !(k === 'moth' && this.n))
        this.idle = setTimeout(() => this.wake(), this.hovering ? 16 : 56)
    }
    paint() {
      const k = this.kind,
        c = this.ctx,
        w = this.canvas.width,
        h = this.canvas.height
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.clearRect(0, 0, w, h)
      const scale = (w / 1536) * (k === 'glass' ? 0.87 : 0.967)
      c.translate(w * 0.5, h * (k === 'glass' ? 0.55 : 0.5))
      c.scale(scale, scale)
      c.translate(-768, -512)
      WonderArt[k](c, this, reduced.matches ? 0 : this.time)
      this.lighting?.update(reduced.matches ? 0 : this.time, !reduced.matches)
    }
  }
  onSound((on) => {
    enabled = on
    if (!enabled) bank?.stop()
    if (bus) bus.gain.setTargetAtTime(enabled ? T.volume : 0, ctx.currentTime, 0.014)
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) bank?.stop()
    for (const el of controls) {
      if (document.hidden) {
        el.cancel()
        el.sleep()
      } else el.wake()
    }
  })
  if (!document.querySelector(`style[data-fellowship="${TAG}"]`)) {
    const sheet = document.createElement('style')
    sheet.dataset.fellowship = TAG
    sheet.textContent = `
${TAG}{position:relative;display:block;width:100%;max-width:560px;text-align:center;isolation:isolate}
${TAG}[hidden]{display:none}
${TAG} .stage{position:relative;aspect-ratio:1.5;width:100%;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
${TAG} .stage canvas{display:block;width:100%;height:100%;pointer-events:none;overflow:visible}
${TAG} [hidden]{display:none!important}
${TAG} button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
${TAG} button:disabled{cursor:default}
${TAG} .stage button{position:absolute;inset:0;border-radius:14px;touch-action:none}
${TAG} .stage button:focus-visible{outline:1px solid #dfbd84;outline-offset:2px}
${TAG}[data-hand] .stage button:focus-visible{outline:none}
${TAG}:is([kind=sword],[kind=dam],[kind=glass]) .stage button{cursor:grab}
${TAG}:is([kind=sword],[kind=dam],[kind=glass]) .stage button:active{cursor:grabbing}
${TAG}[kind=pool] .stage button{cursor:ew-resize}
${TAG}[kind=bread] .stage button{inset:18% 51% 56% 24%}
${TAG}[kind=bread] .stage button:nth-of-type(2){inset:12% 25% 55% 50%}
${TAG}[kind=bread] .stage button:nth-of-type(3){inset:45% 52% 24% 23%}
${TAG}[kind=bread] .stage button:nth-of-type(4){inset:45% 28% 23% 48%}
${TAG} .stage .piece:focus-visible{border-radius:18%}
${TAG} .reading{font-style:italic;line-height:1.28;min-height:1.28em;margin-top:5px;text-wrap:balance}
${TAG} .undo{text-decoration:underline;text-underline-offset:3px;margin-left:8px;touch-action:manipulation}
${TAG} .undo:focus-visible{outline:2px solid #dfbd84;outline-offset:3px;border-radius:.3em}`
    document.head.append(sheet)
  }
  customElements.define(
    TAG,
    class extends KitObject {
      connectedCallback() {
        if (this.getAttribute('kind') !== KIND) this.setAttribute('kind', KIND)
        const first = !this.abort && this.n === undefined
        super.connectedCallback()
        if (first && this.hasAttribute('value')) this.value = this.getAttribute('value')
      }
    },
  )
})()
