// Independent, gesture-driven Fellowship components. Sprites are rendered at 3×.
;(() => {
  'use strict'
  const clock = () => performance.now() / 1000,
    { sin, cos, atan2, exp, hypot, round, PI: pi } = Math,
    tau = pi * 2,
    step = tau / 9,
    clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
    smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x)),
    mix = (a, b, k) => a + (b - a) * k,
    fract = (x) => x - Math.floor(x),
    rand = (i) => fract(sin(i * 443.624 + 31) * 722.12),
    reduced = matchMedia('(prefers-reduced-motion: reduce)'),
    HOSTED = true,
    imgs = new Map(),
    live = new Set()
  const T = tuned(
    {
      gain: [0.85, 0, 1, 0.01],
      glow: [1, 0, 2, 0.05],
      particles: [1, 0, 2, 0.1],
      pace: [1, 0.55, 1.45, 0.05],
      hold: [0.93, 0.42, 1.8, 0.01],
      depth: [1, 0, 1.5, 0.05],
    },
  )
  const gifts = ['sword', 'bow', 'axe', 'rod', 'buckler', 'dagger', 'sling', 'spear', 'vowring']
  const specs = {
    council: [620, 620, 9, ['wood', 'gloves', 'atlas', 'oathknob', ...gifts]],
    bridge: [550, 408, 1, ['span', 'keeper', 'brow']],
    river: [500, 490, 100, ['valley', 'longboat', 'ash-oar']],
  }
  const duration = !pledges.length ? [] : pledges.map((line) => line[3])
  const quiet = false
  const sound = (() => {
    let ctx,
      bank,
      master,
      mix,
      wind,
      enabled = true
    const begin = () => {
      if (!enabled || quiet || !window.AudioContext) return false
      if (!ctx) {
        ctx = audioContext()
        mix = ctx.createGain()
        const comp = (master = ctx.createDynamicsCompressor())
        if (typeof KitRecordings !== 'undefined') bank = new KitRecordings(ctx, mix)
        comp.threshold.value = -15
        mix.gain.value = quiet ? 0 : T.gain
        mix.connect(comp).connect(ctx.destination)
        if (!HOSTED) {
          wind = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
          const samples = wind.getChannelData(0)
          for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
        }
      }
      if (ctx.state === 'suspended') ctx.resume()
      return true
    }
    const level = () => {
      if (!enabled || quiet) bank?.stop()
      if (ctx) mix.gain.setTargetAtTime(enabled && !quiet ? T.gain : 0, ctx.currentTime, 0.015)
    }
    const mute = () => {
      enabled = !enabled
      if (!enabled) silence()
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
    function fx(name, gain = 0.5, rate = 1, pan = 0, delay = 0, group = '') {
      if (begin()) return bank?.play(name, gain, rate, pan, delay, group)
    }
    const stopGroup = (name) => bank?.stop(name)
    const samples = {}
    let talker,
      token = 0
    const silence = () => {
      token++
      if (talker) {
        talker.stop()
        talker = null
      }
    }
    async function speak(index) {
      silence()
      if (!begin() || !pledges.length) return
      const ticket = token
      const data = await (samples['voice' + index] ??= ctx.decodeAudioData(
        Uint8Array.from(atob(VOICES[pledges[index][0]].split(',')[1]), (c) => c.charCodeAt(0)).buffer,
      ))
      if (ticket !== token || !enabled) return
      const p = ctx.createStereoPanner()
      p.pan.value = sin(index * step) * 0.36
      talker = ctx.createBufferSource()
      talker.buffer = data
      const room = ctx.createGain()
      room.gain.value = 1.06
      talker.connect(room).connect(p).connect(mix)
      talker.start(ctx.currentTime + 0.035)
    }
    return {
      begin,
      level,
      stopGroup,
      mute,
      fx,
      note,
      rush,
      harp,
      speak,
      silence,
      get on() {
        return enabled
      },
    }
  })()
  function layer(w, h) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c.getContext('2d')
  }
  async function load(name) {
    if (imgs.has(name)) return imgs.get(name).done
    const img = new Image()
    const data = { img }
    // Keep the first paint on the initial image load event, including headless canvas captures.
    data.done = new Promise((resolve, reject) => {
      img.onload = resolve
      img.onerror = reject
      img.src = asset(name + '.webp')
    }).then(() => {
      unpack(data, name)
    })
    imgs.set(name, data)
    return data.done
  }
  const glowCache = new Map()
  function glow(c, x, y, r, color, amp = 1, k = 1) {
    if (amp * T.glow < 0.004 || r <= 0) return
    if (!glowCache.has(color)) {
      const l = layer(240, 240),
        g = l.createRadialGradient(120, 120, 0, 120, 120, 120)
      for (let [f, v] of [
        [0, 'ff'],
        [0.17, 'c1'],
        [0.43, '60'],
        [0.75, '16'],
        [1, '00'],
      ])
        g.addColorStop(f, color + v)
      l.fillStyle = g
      l.fillRect(0, 0, 240, 240)
      glowCache.set(color, l.canvas)
    }
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha *= clamp(amp * T.glow)
    c.drawImage(glowCache.get(color), x - r, y - r * k, 2 * r, 2 * r * k)
    c.restore()
  }
  function pic(c, name, x = 0, y = 0, s = 1, a = 0, shadow = 0) {
    const { img, w, h, shadow: shade } = imgs.get(name)
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.scale(s, s)
    if (shadow) {
      c.save()
      c.globalAlpha *= clamp(0.88 * T.depth)
      c.drawImage(shade, -w / 2 - 24 + shadow * 0.27, -h / 2 - 24 + shadow, w + 48, h + 48)
      c.restore()
    }
    c.drawImage(img, -w / 2, -h / 2, w, h)
    c.restore()
  }
  function flare(c, x, y, r, color, p) {
    if (p <= 0) return
    glow(c, x, y, r, color, p * 0.72)
    glow(c, x, y, r * 0.29, '#fff4d8', p)
    glow(c, x, y, r * 1.35, color, p * 0.78, 0.036)
    glow(c, x, y, r * 0.038, color, p * 0.73, 24)
  }
  function stroke(c, path, color, w = 1) {
    c.beginPath()
    for (const [x, y] of path) c.lineTo(x, y)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke()
  }
  function ring(c, x, y, r, color, w = 1, h = 1, end = tau) {
    c.beginPath()
    c.ellipse(x, y, r, r * h, 0, -pi / 2, end - pi / 2)
    c.strokeStyle = color
    c.lineWidth = w
    c.stroke()
  }
  function flecks(c, t, x, y, count, w, h, color, speed = 1) {
    if (reduced.matches) return
    for (let j = 0; j < count * T.particles; j++) {
      const u = fract(t * speed * (0.14 + 0.34 * rand(j + 13)) + rand(j)),
        p = sin(pi * u)
      const X = x + (rand(11 * j) - 0.5) * w + sin(6 * u + j) * 6,
        Y = y - h * u
      glow(c, X, Y, 1.5 + rand(j - 1) * 3.8, color, p * 0.54, 1.24)
      glow(c, X, Y, 0.76 + rand(j) * 1.17, '#ffe1a0', p * 0.91, 1.6)
    }
  }
  function burst(c, t, x, y, color, count = 41, scale = 1) {
    if (t < 0 || t > 0.98 || reduced.matches) return
    for (let i = 0; i < count * T.particles; i++) {
      const a = rand(i) * tau,
        d = scale * (25 + rand(i + 7) * 108),
        b = t * (1.06 + rand(i + 4) * 0.65)
      if (b > 1) continue
      const X = x + cos(a) * d * b,
        Y = y + sin(a) * d * b + 43 * scale * b * b,
        q = 1 - b
      glow(c, X, Y, 3.25 * q, color, q, 1.28)
      glow(c, X, Y, 1.32 * q, '#ffedb6', q)
    }
  }
  function cacheShade(data, width, height) {
    const w = (data.w = width / 3),
      h = (data.h = height / 3)
    const b = layer((w + 48) * 2, (h + 48) * 2)
    b.filter = 'brightness(0) blur(' + (w > 320 ? 17 : w > 110 ? 9 : 4.2) + 'px)'
    b.drawImage(data.img, 48, 48, w * 2, h * 2)
    data.shadow = b.canvas
  }
  function unpack(data, name) {
    const img = data.img
    if (name !== 'atlas' && name !== 'gloves') {
      cacheShade(data, img.naturalWidth, img.naturalHeight)
      return
    }
    const piece = (key, left, top, w, h) => {
      const cell = layer(w, h)
      cell.drawImage(img, left, top, w, h, 0, 0, w, h)
      const item = { img: cell.canvas }
      cacheShade(item, w, h)
      imgs.set(key, item)
    }
    if (name === 'atlas') {
      for (let j = 0; j < 9; j++) piece('guest' + j, (j % 3) * 512, Math.floor(j / 3) * 341, 512, 341)
    } else {
      // A shared knuckle origin lets the hand open without the cuff jumping.
      for (let j = 0; j < 4; j++) {
        const x = [225, 581, 947, 1321][j],
          X = [221, 580, 946, 1313][j]
        piece('glove' + j, x - 134, 0, 268, 484)
        piece('open' + j, X - 134, 492, 268, 532)
        piece('sleeve' + j, x - 134, 0, 268, 151)
      }
    }
  }
  const build = [0.996, 0.934, 1, 0.96, 0.985, 0.821, 0.802, 0.83, 0.86],
    glove = [0, 1, 2, 3, 2, 3, 1, 0, 0],
    palm = [0.462, 0.428, 0.516, 0.425, 0.486, 0.352, 0.365, 0.355, 0.366]
  function placeArm(c, i, gx, gy, lean, open, extension) {
    const hand = glove[i],
      s = palm[i],
      sz = build[i]
    const sx = -52 * sz,
      sy = -231 + lean - 2 * (i % 3)
    const dx = gx - sx,
      dy = gy - sy,
      d = hypot(dx, dy)
    // Two-link shoulder and elbow. A bent elbow can drop below the plane of the table.
    const forearm = 116 * s,
      upper = 68 * sz
    const flex = clamp((d * d + upper * upper - forearm * forearm) / (2 * Math.max(d, 0.01)), 0, d)
    const elbowX = sx + (dx * flex) / d - (dy / d) * Math.sqrt(Math.max(0, upper * upper - flex * flex))
    const ax = clamp(elbowX, -70 * sz, -28)
    const ay = gy - Math.sqrt(Math.max(50, forearm * forearm - (gx - ax) ** 2))
    const angle = -atan2(gx - ax, gy - ay)
    const topAngle = -atan2(ax - sx, ay - sy)
    const distance = hypot(ax - sx, ay - sy)
    if (distance > 1) {
      c.save()
      c.translate(sx, sy)
      c.rotate(topAngle)
      const width = 73 * s,
        r = width * 0.49
      c.beginPath()
      c.roundRect(-r, -0.68 * r, width, distance + 1.35 * r, r)
      c.clip()
      c.drawImage(imgs.get('sleeve' + hand).img, 55, 17, 158, 121, -r, -0.71 * r, width, distance + 1.51 * r)
      const light = c.createLinearGradient(-r, 0, r, 0)
      light.addColorStop(0, '#080400b0')
      light.addColorStop(0.59, '#693b0f06')
      light.addColorStop(1, '#10070093')
      c.fillStyle = light
      c.fillRect(-r, -r, width, distance + r * 2)
      c.restore()
    }
    c.save()
    c.translate(gx, gy)
    c.rotate(angle)
    const draw = (key, w, a) => {
      if (!a) return
      c.save()
      c.globalAlpha *= a
      pic(c, key + hand, 0, w * s, s, 0, 5 + extension * 8)
      c.restore()
    }
    draw('glove', -46, 1 - open)
    draw('open', -39, open)
    c.restore()
  }
  function drawCouncil(o, c, t) {
    const n = o.value,
      b = o.turn,
      k = o.position,
      up = o.active >= 0,
      now = up ? o.active : n - 1,
      age = up ? o.age : 100,
      u = age * T.pace,
      home = n === 9 && !up
    glow(c, -15, -32, 295, '#d28536', 0.095)
    for (let i = 0; i < 9; i++) {
      const phase = up && now === i ? u : 9
      const reach = smooth(phase / 0.65) * (1 - smooth((phase - 0.83) / 0.56))
      c.save()
      c.rotate(i * step)
      const y = -239 - (build[i] - 0.9) * 29 + reach * 11
      pic(c, 'guest' + i, reach * -4, y, build[i], reach * 0.078 + 0.018 * sin(i * 43), 10)
      c.restore()
    }
    pic(c, 'wood', 0, 0, 0.972, 0, 12)
    // Contact darkening follows the outer edge and projected shadows from the upper seats.
    const edge = c.createRadialGradient(0, 0, 49, 0, 0, 201)
    edge.addColorStop(0, '#0f050111')
    edge.addColorStop(0.63, '#0d04010a')
    edge.addColorStop(0.856, '#13060158')
    edge.addColorStop(0.98, '#0a050216')
    edge.addColorStop(1, '#13060110')
    c.fillStyle = edge
    c.beginPath()
    c.arc(0, 0, 201, 0, tau)
    c.fill()
    glow(c, -94, -111, 130, '#eda248', 0.073 + 0.011 * sin(t))
    for (let i = 0; i < 9; i++) {
      const moving = up && i === now,
        set = i < n,
        phase = moving ? u : set ? 10 : -10,
        p = moving ? smooth((phase - 0.018) / 0.72) : Number(set),
        reach = moving ? smooth(phase / 0.65) * (1 - smooth((phase - 0.83) / 0.56)) : 0,
        raise = sin(pi * p),
        item = gifts[i],
        lean = reach * 11,
        ex = mix(-7, 0, p) - raise * 10,
        ey = mix(-181, -109, p) + raise * 4,
        rot = mix(-1.33, 0, p),
        scale =
          (item === 'axe' ? 0.865 : item === 'bow' ? 0.913 : item === 'vowring' ? 1.08 : 0.946) *
          (1 + raise * 0.11)
      c.save()
      c.rotate(i * step)
      const next = !up && i === n,
        lit = set || moving
      if (lit || next) {
        const a = lit ? 0.89 : 0.54 + 0.28 * sin(3 * t)
        glow(c, 0, -157, 58, '#e58a25', a * 0.18)
        glow(c, 0, -166, 21, '#e6a848', a * 0.55)
        flare(c, 0, -166, 8, '#ffdc83', a)
      }
      if (moving && u > 0.72) glow(c, 0, -108, 56, '#ffab42', 0.28 * exp(-5 * (u - 0.72)))
      pic(c, item, ex, ey, scale, rot, 3.4 + raise * 12)
      if (i === now && n && (!moving || phase > 0.7)) {
        glow(c, 0, -108, 49, '#f59835', 0.074)
        if (i === 8) flare(c, 14, -120, 19, '#ffc63c', 0.61 + 0.19 * sin(t * 3))
      }
      if (moving) burst(c, u - 0.72, 0, -102, '#ffb438', 17, 0.5)
      const grip = [36, 5, 29, 21, 10, 26, 21, 30, 15][i] * scale
      const release = smooth((phase - 0.83) / 0.56)
      const gx = mix(ex + sin(rot) * grip, -47 * build[i], release) - sin(pi * release) * 9,
        gy = mix(ey - cos(rot) * grip, -193, release)
      const open = smooth((phase - 0.71) / 0.128) * (1 - smooth((phase - 1.07) / 0.28))
      placeArm(c, i, gx, gy, lean, open, raise)
      if (lit && (!up || i < now || phase > 0.72)) {
        const wink = Math.pow(Math.max(0, cos(t * 1.47 - i * step * 2)), 28)
        flare(c, 4, -91, 14, '#ffd773', wink * 0.74)
      }
      if (home) glow(c, 0, -155, 78, '#ffc854', 0.064 + 0.036 * sin(t * 1.9 - i * 0.63))
      c.restore()
    }
    if (Math.abs(b - n) > 0.01 || up) {
      c.save()
      c.rotate((b - 1) * step)
      flare(c, 0, -166, 16, '#fff2b0', 0.84)
      c.restore()
    }
    pic(c, 'oathknob', 0, 0, 0.92, (k - 1) * step, 6)
    c.save()
    c.rotate((k - 1) * step)
    flare(c, 0, -45, 14, '#ffb139', 0.82)
    c.restore()
    glow(c, 0, 0, 36, home ? '#ffaf33' : '#3adaba', home ? 0.37 : 0.135 + 0.031 * sin(t * 2))
    if (home) flare(c, 0, 0, 26, '#ffc869', 0.84)
    flecks(c, t, -2, 161, 32, 345, 363, '#ffb843', 0.42)
  }

  // A compact animated heat field for the crown, also used for the ripples in the casting.
  const noiseTable = Float32Array.from({ length: 65536 }, (_, i) => rand(i))
  function noise(x, y) {
    const a = Math.floor(x),
      b = Math.floor(y),
      u = smooth(x - a),
      v = smooth(y - b),
      i = a + 256 * b
    return mix(
      mix(noiseTable[i & 65535], noiseTable[(i + 1) & 65535], u),
      mix(noiseTable[(i + 256) & 65535], noiseTable[(i + 257) & 65535], u),
      v,
    )
  }
  function fire(o, c, t) {
    const f = (o.heat ??= layer(210, 120))
    if (o.fireFrame !== Math.floor(t * 28)) {
      o.fireFrame = Math.floor(t * 28)
      const im = f.createImageData(210, 120),
        d = im.data
      for (let j = 0; j < 120; j++) {
        const y = j / 120
        for (let i = 0; i < 210; i++) {
          const k = 4 * (j * 210 + i),
            x = (i - 105) / 105,
            q = x * x
          const edge = 1 - 1.04 * q - 4.12 * (y - 0.55 - 0.12 * q) ** 2
          if (edge <= 0) continue
          const v = j * 0.043 + t * 3.57,
            u = i * 0.062 - 0.8 * t + 1.96 * noise(i * 0.028, v * 0.71)
          const a =
            noise(u, v) * 0.53 +
            noise(2.3 * u, v * 1.97) * 0.29 +
            noise(i * 0.42, v * 3.2) * 0.13 +
            rand(i + j * 9) * 0.05
          const p = clamp(2.18 * edge + 1.96 * a - 1.51)
          d[k] = 255 * clamp(p * 2.7)
          d[k + 1] = 255 * p * p * 0.8
          d[k + 2] = 110 * p ** 6
          d[k + 3] = 255 * clamp(2.1 * p) * smooth(edge * 3)
        }
      }
      f.putImageData(im, 0, 0)
    }
    c.drawImage(f.canvas, -199, -144, 398, 221)
  }
  function drawBridge(o, c, t) {
    const on = o.value,
      press = o.press,
      a = o.age,
      charge = o.power
    const banish = on ? smooth((a - 0.045) / 0.88) : 0,
      flareAge = on ? a : 100,
      glare = exp(-flareAge * 3.4)
    const force = charge * (1 - banish),
      sway = sin(t * 1.75)
    const x = 62 - 19 * force,
      y = -42 + 12 * force + 4 * sway
    const staffX = -92 + charge * 4,
      staffY = 43 - 12 * force
    const sx = staffX + 28,
      sy = staffY - 37
    const path = [
      [sx, sy],
      [-47 + sin(t * 33) * 4, sy - 10],
      [-31, sy - 6],
      [-17, -9],
      [-8, -5],
      [x, y + 25],
    ]
    glow(c, 0, 25, 248, '#134fa0', 0.31, 0.94)
    glow(c, 0, 112, 169, '#1464ba', 0.39, 0.46)
    for (let s of [-1, 1]) glow(c, s * 196, 5, 75, '#248de1', 0.18, 1.69)
    if (banish < 1) {
      c.save()
      c.translate(x, y + banish * 244)
      c.rotate(banish * 0.57 - 0.04 + sway * 0.02)
      c.scale(1 - banish * 0.54, 1 - banish * 0.54)
      c.globalAlpha = 1 - smooth((banish - 0.49) / 0.51)
      glow(c, 0, 15, 206, '#ff3604', 0.47 + 0.04 * sin(t * 6), 0.84)
      fire(o, c, t)
      flecks(c, t, 0, 39, 109, 277, 180, '#fa5606', 1.8)
      pic(c, 'brow', 0, 0, 0.99 + force * 0.075, 0, 7)
      glow(c, 0, 34, 78, '#ff3503', 0.59 + 0.06 * sin(t * 12))
      glow(c, 0, 32, 28, '#ffac17', 0.82, 0.69)
      for (const s of [-1, 1]) {
        glow(c, s * 20, -7, 23, '#ff3901', 0.72, 0.74)
        glow(c, s * 20, -7, 11, '#ffbf37', 0.74, 0.51)
        glow(c, s * 70, 26, 64, '#ff3507', 0.18 + 0.07 * sin(t * 5.2 + s))
      }
      flecks(c, t, 0, 63, 56, 285, 81, '#ff5e04', 1.13)
      c.restore()
    }
    pic(c, 'span', 0, 0, 1, 0, 12)
    for (let s of [-1, 1]) {
      const cold = s < 0 || on
      glow(c, s * 193, 33, 66, cold ? '#42bdff' : '#ff7617', 0.55, 1.25)
      flare(c, s * 193, 35, 19, cold ? '#8be8ff' : '#ff8b32', 0.75)
      flecks(c, t, s * 192, 80, 18, 49, 117, cold ? '#4ec5ff' : '#ff6904', 0.64)
    }
    glow(c, 84, 77, 125, '#ff4702', 0.39 * (1 - banish), 0.46)
    glow(c, -83, 69, 81, '#57afff', 0.42 + 0.24 * force, 0.65)
    pic(c, 'keeper', staffX, staffY, 1, 0, 6)
    glow(c, staffX, staffY + 6, 49, '#bfe6ff', 0.18)
    if (!on && press && !press.finished) {
      ring(c, sx, sy, 32, '#8ecfff4c', 1.7)
      ring(c, sx, sy, 32, '#f7feff', 2.2, 1, charge * tau)
      glow(c, sx, sy, 103, '#4baaff', charge * 0.86)
      for (let i = 0; i < 45 * T.particles; i++) {
        const r = (1 - fract(rand(i) + t * 1.8)) * 94,
          ang = t * 3.8 + i * 2.4
        glow(c, sx + r * cos(ang), sy + r * sin(ang), 2, '#ccefff', charge)
      }
    }
    if (on) {
      glow(c, 0, 44, 163, '#6ecaff', 0.41 + 0.3 * glare, 0.77)
      glow(c, -15, 63, 76, '#67d9ff', 0.39, 1.43)
      if (a < 0.49) {
        c.save()
        c.globalAlpha = 1 - smooth(a / 0.49)
        stroke(c, path, '#3f9eff97', 15)
        stroke(c, path, '#dafeff', 3.6)
        c.restore()
        glow(c, 42, -9, 191, '#daefff', glare)
      }
      burst(c, a, 47, -33, '#ff9751', 123, 1.72)
      burst(c, a - 0.11, -31, 50, '#96e5ff', 58, 1.42)
      c.save()
      c.globalAlpha = smooth(a / 0.41)
      const v = -15
      for (let i = -2; i <= 2; i++) {
        const w = 1 - Math.abs(i) * 0.21,
          xx = v + 16 * i
        stroke(
          c,
          [
            [xx, 71],
            [xx, 68 - w * 93],
            [v, 68 - w * 101],
          ],
          '#80dfff48',
          1.4,
        )
        glow(c, xx, 53 - w * 28, 12, '#7ecfff', 0.38, 4 * w)
      }
      glow(c, v, 18, 34, '#c5f8ff', 0.65, 2.21)
      flare(c, v, -31, 22, '#bce7ff', 0.96)
      flecks(c, t, v, 78, 46, 79, 114, '#84d9ff', 1.45)
      c.restore()
    }
    flare(c, sx, sy, 36 + force * 31, '#99eaff', 0.94 + 0.06 * sin(t * 3.1))
    glow(c, sx, sy, 83 + force * 60, '#4395ff', 0.34 + 0.16 * force)
  }
  // All moving elements share the physical waterline in the reference terrain.
  const terrainSize = 452,
    unitScale = terrainSize / 1254
  const channel = new Path2D()
  for (const [u, v] of [
    [499, 879],
    [572, 879],
    [587, 887],
    [659, 901],
    [707, 919],
    [744, 927],
    [824, 941],
    [880, 962],
    [981, 989],
    [1070, 1009],
    [1116, 1025],
    [1180, 1043],
    [1202, 1075],
    [1091, 1094],
    [1032, 1124],
    [929, 1147],
    [826, 1162],
    [722, 1184],
    [657, 1214],
    [578, 1212],
    [508, 1184],
    [369, 1165],
    [287, 1128],
    [205, 1101],
    [139, 1091],
    [113, 1051],
    [201, 1018],
    [291, 999],
    [389, 960],
    [378, 941],
    [479, 936],
    [506, 929],
  ])
    channel.lineTo((u - 627) * unitScale, (v - 627) * unitScale)
  channel.closePath()
  const riverNear = 173,
    riverRun = 77
  function sunlight(c, t, v) {
    // Short capillary waves in the specular reflection. Frequency rises toward the vanishing line.
    c.save()
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 515 * T.particles; i++) {
      const f = rand(i + 198),
        z = 0.24 + 0.76 * f,
        y = 90 + f * 126
      const x = (rand(i + 1) - 0.5) * 422 * z - 23 * (1 - f)
      const n = sin(t * (1.21 + rand(i + 218) * 1.76) + y * 9.2 + x * 0.086) * 0.5 + 0.5
      const warm =
        exp(-((x - 20 + 14 * sin(0.16 * y)) ** 2) / 784) +
        exp(-((x - 86) ** 2) / 512) +
        exp(-((x + 74) ** 2) / 551)
      const shine = clamp(n ** 5 * (0.16 + warm * 0.74))
      if (shine < 0.02) continue
      const w = (0.7 + rand(i + 32) * 7.2) * z
      c.fillStyle = warm > 0.25 ? '#ffc179' : '#8ed8db'
      c.globalAlpha = clamp(shine * 0.65 * T.glow)
      c.fillRect(x + z * 1.4 * sin(t + i), y + cos(t * 1.6 + i) * z * 0.57, w, 0.18 + z * 0.68)
    }
    c.restore()
    glow(c, -26, 92, 86, '#ffdfa4', v * 0.31, 0.22)
  }
  function waterfall(c, t) {
    c.save()
    c.translate((1076 - 627) * unitScale, (625 - 627) * unitScale)
    const track = [
      [6, -2],
      [1, 6],
      [-1, 18],
      [-4, 26],
      [-4, 33],
      [-8, 40],
      [-9, 49],
      [-11, 55],
      [-13, 61],
    ]
    for (let j = 0; j < 37 * T.particles; j++) {
      const r = fract(rand(j) + t * (0.38 + rand(j + 8) * 0.26)),
        h = 7.99 * r * r,
        k = Math.floor(h),
        u = h - k
      const [x, y] = track[k],
        [X, Y] = track[k + 1],
        xx = mix(x, X, u) + 2 * (rand(j + 1) - 0.5),
        yy = mix(y, Y, u)
      stroke(
        c,
        [
          [xx, yy],
          [xx - 0.39 * r, yy + 2.2 * r],
        ],
        'rgba(231,252,255,' + (0.09 + 0.39 * r) + ')',
        0.58,
      )
    }
    glow(c, -13, 61, 11, '#a1dfff', 0.16, 0.58)
    c.restore()
  }
  function drawRiver(o, c, t) {
    const v = o.position,
      lift = smooth((v - 0.81) / 0.19),
      a = o.age,
      sail = clamp(o.speed * 2.2),
      wake = (o.wake ??= [])
    const x = -27 * v ** 2.85 + 6 * sin(v * 4.31) + 0.54 * sin(t * 1.89),
      y = riverNear - riverRun * v + 0.41 * sin(t * 2.74),
      k = 0.98 - 0.68 * v,
      roll = 0.024 * sin(t * 2.72) - 0.067 * v * v
    const then = o.tideTime ?? t,
      dt = clamp(t - then, 0, 0.066)
    o.tideTime = t
    const beat = (o.strokeAngle = (o.strokeAngle ?? 0) + dt * (1.26 + 3.8 * sail))
    const action = 0.15 + 0.85 * o.speed,
      thrust = sin(beat),
      reach = cos(beat),
      oarSlope = 0.258 + 0.12 * thrust - 0.13 * smooth((reach + 0.3) / 0.9),
      immersed = reach < 0.18
    glow(c, -3, 26, 201, '#568c9f', 0.22, 1.02)
    glow(c, -9, 78, 99, '#ffcb95', 0.14 + 0.16 * v, 0.66)
    pic(c, 'valley', 0, 0, terrainSize / 418, 0, 10)
    waterfall(c, t)
    glow(c, -29, 92, 52, '#a0dceb', 0.135, 0.86)
    for (const [X, Y] of [
      [-59, -189],
      [108, -189],
    ]) {
      glow(c, X, Y, 71, '#ffc578', 0.065 + 0.16 * v, 0.98)
      glow(c, X + 2, Y + 1, 20, '#ffb660', 0.09 * v + 0.21 * lift)
      flare(c, X - 2, Y - 3, 18, '#ffc281', 0.69 * lift)
      if (lift > 0) burst(c, a, X, Y, '#fbe9a4', 18, 0.47)
    }
    c.save()
    c.clip(channel)
    sunlight(c, t, v)
    // Pond reflection, cast shadow and reflected lamplight are projected onto water,
    // independently of the boat's roll. Oar ripples remain where the blades dipped.
    c.save()
    c.translate(x, y + 18 * k)
    c.scale(k, -0.63 * k)
    c.globalAlpha = 0.29
    pic(c, 'longboat', 0, 16, 1, -roll)
    c.restore()
    glow(c, x, y + 22 * k, 15 * k, '#ffac47', 0.26, 0.78)
    if (!reduced.matches) {
      if (o.lastBlade == null || t - o.lastBlade > 0.085) {
        if (immersed) {
          for (const s of [-1, 1])
            wake.push({
              x: x + s * 49 * k,
              y: y + (5 + 37 * sin(oarSlope)) * k,
              t,
              k,
              side: s,
              p: 0.43 + action,
            })
        }
        if (sail > 0.03 || t - (o.lastFloat ?? 0) > 0.41) {
          for (const s of [-1, 1])
            wake.push({ x: x + s * 10 * k, y: y + 12 * k, t, k, side: s, p: 0.28 + sail * 0.72, hull: true })
          o.lastFloat = t
        }
        o.lastBlade = t
      }
      if (o.lastWet === false && immersed && o.press && sail > 0.09)
        sound.fx('paddle', 0.28 + 0.28 * sail, 0.94 + v * 0.21, x / 120, 0, 'blade')
      o.lastWet = immersed
    }
    while (wake.length && t - wake[0].t > 2.34) wake.shift()
    for (const w of wake) {
      const f = clamp((t - w.t) / 2.34),
        q = (1 - f) ** 2 * w.p,
        r = (1.1 + 35 * f) * w.k
      const px = w.x + w.side * f * (w.hull ? 31 : 9) * w.k,
        py = w.y + f * 10 * w.k
      ring(c, px, py, r, 'rgba(4,33,32,' + q * 0.39 + ')', 0.68, 0.29)
      ring(c, px, py - 0.5, r + 0.29, 'rgba(201,242,224,' + q * 0.44 + ')', 0.58, 0.29)
      if (!w.hull) glow(c, px, py, 4.4 * w.k, '#afdfdd', q * 0.43, 0.43)
    }
    if (sail > 0.02) {
      for (const s of [-1, 1]) {
        for (let j = 0; j < 51 * T.particles; j++) {
          const h = fract(t * 1.26 + rand(j)),
            z = 9 + 11 * h + 18 * h * h + rand(j + 2) * 6
          glow(
            c,
            x + s * z * k,
            y + (5 + 37 * h + rand(j) * 4) * k,
            (0.68 + rand(j + 6) * 1.62) * k,
            '#d5eced',
            sail * (1 - h) ** 0.63,
            0.76,
          )
        }
      }
    }
    c.restore()
    c.save()
    c.translate(x, y)
    c.rotate(roll)
    c.scale(k, k)
    pic(c, 'longboat', 0, 0, 1, 0, 3.68)
    for (const s of [-1, 1]) {
      c.save()
      c.scale(s, 1)
      c.translate(13, 4)
      const len = 50 - 6 * thrust ** 2
      c.rotate(oarSlope)
      c.scale(len / 54, 1)
      pic(c, 'ash-oar', 13, 0, 0.955)
      if (immersed) glow(c, 36.5, 1.3, 6.4, '#87c6d1', 0.41, 0.48)
      c.restore()
    }
    flare(c, 0, 8.12, 8.7, '#ffaf33', 0.84 + 0.11 * sin(t * 7.2))
    c.restore()
    flecks(c, t, -4, 78, 18, 102, 145, '#fee0a9', 0.35)
  }

  class OathControl extends HTMLElement {
    connectedCallback() {
      if (this.running) return
      this.running = true
      this.abort = new AbortController()
      const listen = (name, f) =>
        this.addEventListener(name, (e) => f.call(this, e), { signal: this.abort.signal })
      this.kind = this.getAttribute('kind') || 'council'
      const [w, h, max, which] = specs[this.kind]
      this.w = w
      this.h = h
      this.max = max
      this._value = 0
      this.turn = 0
      this.position = 0
      this.power = 0
      this.age = 100
      this.active = -1
      this.speed = 0
      this.auto = false
      this.press = null
      this.ready = false
      this.tabIndex = 0
      if (this.kind === 'bridge') this.setAttribute('role', 'button')
      else {
        this.setAttribute('role', 'slider')
        this.setAttribute('aria-valuemin', 0)
        this.setAttribute('aria-valuemax', max)
        this.setAttribute('aria-orientation', this.kind === 'river' ? 'vertical' : 'horizontal')
      }
      const cv = document.createElement('canvas')
      cv.width = 2 * w
      cv.height = 2 * h
      cv.setAttribute('aria-hidden', 'true')
      this.c = cv.getContext('2d')
      this.c.setTransform(2, 0, 0, 2, w, h)
      this.replaceChildren(cv)
      this.sync()
      listen('pointerdown', this.down)
      listen('pointermove', this.move)
      listen('pointerup', this.up)
      listen('pointercancel', this.cancel)
      listen('lostpointercapture', this.cancel)
      listen('keydown', this.key)
      listen('keyup', function (e) {
        if (this.press?.id === 'key' && [' ', 'Enter'].includes(e.key)) this.cancel()
      })
      listen('blur', this.cancel)
      listen('contextmenu', (e) => e.preventDefault())
      listen('click', function (e) {
        if (e.detail !== 0 || this.kind === 'river') return
        if (this.kind === 'bridge') this.change(1 - this.value)
        else this.choose(this.turn === 9 ? 0 : this.turn + 1)
      })
      document.addEventListener(
        'visibilitychange',
        () => {
          if (document.hidden) {
            this.cancel()
            if (this.kind === 'council') {
              this.auto = false
              this.turn = Math.max(this.value, this.active + 1)
              this.sync()
            }
          }
          this.last = clock()
        },
        { signal: this.abort.signal },
      )
      this.visible = true
      if (window.IntersectionObserver) {
        this.observer = new IntersectionObserver(([entry]) => {
          this.visible = entry.isIntersecting
          this.last = clock()
        })
        this.observer.observe(this)
      }
      live.add(this)
      Promise.all(which.map(load))
        .then(() => {
          if (!this.isConnected || this.ready) return
          this.ready = true
          this.last = clock()
          this.paint(this.last)
          this.raf = requestAnimationFrame(() => this.frame())
          this.setAttribute('data-ready', '')
        })
        .catch((err) => {
          console.error(err)
          this.dispatchEvent(new Event('loaderror'))
        })
    }
    disconnectedCallback() {
      this.running = false
      live.delete(this)
      this.abort.abort()
      this.observer?.disconnect()
      cancelAnimationFrame(this.raf)
      if (this.active >= 0) sound.silence()
    }
    get value() {
      return this._value
    }
    set value(n) {
      this.cancel()
      if (this.kind === 'council') sound.silence()
      this._value = this.turn = clamp(round(Number(n) || 0), 0, this.max)
      this.position = this.kind === 'river' ? this.value / 100 : this.value
      if (this.kind === 'river') {
        this.wake = []
        this.speed = 0
      }
      this.idle = false
      this.age = 100
      this.active = -1
      this.power = this.kind === 'bridge' ? this.value : 0
      this.auto = false
      this.sync()
    }
    sync() {
      if (this.kind === 'bridge') this.setAttribute('aria-pressed', !!this.value)
      else {
        const n = this.kind === 'council' ? this.turn : this.value
        this.setAttribute('aria-valuenow', n)
        const phrase =
          this.kind === 'council'
            ? n + ' of 9 pledges' + (n ? ' · ' + pledges[n - 1][1] : '')
            : n + ' percent upstream'
        this.setAttribute('aria-valuetext', phrase)
      }
      this.dispatchEvent(new Event('statechange'))
    }
    emit(name) {
      this.dispatchEvent(new Event(name, { bubbles: true, composed: true }))
    }
    change(v, commit = true) {
      this.idle = false
      const last = this.value
      if (last === v) return
      this._value = v
      if (this.kind === 'bridge') {
        this.age = 0
        if (v) {
          this.power = 1
          sound.fx('stone', 0.69, 0.71)
          sound.fx('flame_ignite', 0.29, 0.81)
          sound.rush(95, 0.61, 1.71)
          sound.rush(1760, 0.22, 1.27)
          sound.note(83, 0.3, 2.1, 0, 0, 0.45)
          sound.harp(494, 0.14, 0.71)
          sound.harp(742, 0.36, 0.44)
        } else {
          sound.fx('stone-b', 0.42, 0.89)
          sound.note(131, 0.19, 1.12, 0, 0, 1.5)
        }
      } else if (this.kind === 'river') {
        if (round(v / 10) !== round(last / 10)) {
          if (!this.lastRipple || clock() - this.lastRipple > 0.22) {
            sound.fx(v > last ? 'paddle' : 'row', 0.28, 0.94 + v * 0.002, (v - 50) / 170, 0, 'wash')
            this.lastRipple = clock()
          }
        }
        if (v === 100) {
          this.age = 0
          sound.fx('pool', 0.2, 1.06, 0, 0, 'wash')
          sound.fx('hall', 0.22, 0.953, -0.44, 0.06, 'shore')
          sound.fx('shine', 0.18, 0.83, 0.47, 0.24, 'sun')
          sound.harp(392, 0, 0.36, -0.38)
          sound.harp(587, 0.18, 0.32, 0.4)
          sound.harp(784, 0.43, 0.21)
        }
      }
      this.sync()
      this.emit('input')
      if (commit) this.emit('change')
    }
    reset() {
      for (const key of [
        'cuff',
        'wool',
        'glow',
        'offering',
        'walnut',
        'seated',
        'resolve',
        'shore',
        'wash',
        'blade',
        'riverbed',
        'hull',
        'sun',
      ])
        sound.stopGroup(key)
      const prev = this.value
      this.value = 0
      sound.fx('dial_detent', 0.4, 0.88)
      if (prev) {
        this.emit('input')
        this.emit('change')
      }
    }
    play() {
      sound.begin()
      if (this.auto) {
        this.auto = false
        this.turn = Math.max(this.active + 1, this.value)
        this.sync()
        return
      }
      if (this.value === 9) this.value = 0
      this.auto = true
      this.choose(9, true)
    }
    choose(n, all = false) {
      this.auto = all
      n = clamp(round(n), 0, 9)
      this.turn = n
      if (n < this.value || this.active >= n) {
        this.active = -1
        this.age = 100
        sound.silence()
        this.change(Math.min(this.value, n))
        sound.fx('dial_detent', 0.48, 0.78, 0, 0, 'wheel')
        sound.fx('leaf', 0.14, 1.26, 0, 0, 'wool')
      }
      if (this.active === -1 && this.value < n) this.reach()
      this.sync()
    }
    reach() {
      this.active = this.value
      this.age = 0
      sound.speak(this.active)
      sound.fx('dial_detent', 0.33, 1.1)
      sound.fx('leaf', 0.155, 0.72 + this.active * 0.045, sin(this.active * step) * 0.45, 0, 'wool')
      if ([0, 2, 4, 5].includes(this.active))
        sound.fx('chain', 0.061, 1.34, sin(this.active * step) * 0.4, 0.065, 'cuff')
      this.sync()
    }
    point(e) {
      const b = this.getBoundingClientRect(),
        x = ((e.clientX - b.left) / b.width - 0.5) * this.w,
        y = ((e.clientY - b.top) / b.height - 0.5) * this.h
      return { x, y, a: atan2(x, -y), r: hypot(x, y) }
    }
    down(e) {
      if (!this.ready || e.button !== 0 || this.press) return
      const pt = this.point(e)
      if (this.kind === 'council' && pt.r > 304) return
      sound.begin()
      this.setPointerCapture(e.pointerId)
      this.press = { ...pt, id: e.pointerId, began: clock(), n: this.turn, base: this.value, travel: 0 }
      if (this.kind === 'bridge') this.cast()
      if (this.kind === 'river') {
        sound.fx('row', 0.38, 0.86, -0.15, 0, 'hull')
        sound.fx('torrent', 0.16, 0.95, 0.14, 0.08, 'riverbed')
      }
    }
    cast() {
      if (this.value) {
        this.change(0)
        this.press.finished = true
        return
      }
      sound.fx('brass_pick', 0.32, 0.83)
      sound.note(214, 0.12, T.hold + 0.07, 0, -0.27, 2.6, 0.26)
      sound.rush(1240, 0.22, T.hold, 0, -0.28, 0.43)
      this.sync()
    }
    move(e) {
      const p = this.press
      if (!p || p.id !== e.pointerId) return
      const pt = this.point(e),
        dy = pt.y - p.y
      if (hypot(pt.x - p.x, dy) > 4) p.dragged = true
      if (!p.dragged) return
      if (this.kind === 'council') {
        if (pt.r < 13) return
        if (p.r < 13) {
          p.a = pt.a
          p.r = pt.r
          return
        }
        const diff = pt.a - p.a
        p.a = pt.a
        p.travel += atan2(sin(diff), cos(diff))
        const target = clamp(round(p.n + p.travel / step), 0, 9)
        if (target !== this.turn) this.choose(target)
      } else if (this.kind === 'river') {
        const travel = p.y < 66 ? 202 : riverRun
        this.change(clamp(round(p.base - (dy * 100) / travel), 0, 100), false)
      }
    }
    up(e) {
      const p = this.press
      if (!p || p.id !== e.pointerId) return
      this.press = null
      if (this.kind === 'council' && !p.dragged) {
        let n = p.r < 65 ? (this.turn === 9 ? 0 : this.turn + 1) : ((round(p.a / step) + 9) % 9) + 1
        if (p.r >= 65) {
          this.value = n - 1
        }
        this.choose(n)
      }
      if (this.kind === 'river') {
        if (!p.dragged)
          this.change(
            p.y < 76
              ? this.value === 100
                ? 0
                : 100
              : clamp(round(((riverNear - p.y) * 100) / riverRun), 0, 100),
            false,
          )
        if (this.value !== p.base) this.emit('change')
      }
      this.sync()
    }
    cancel(e) {
      if (!this.press || (e?.pointerId != null && this.press.id !== e.pointerId)) return
      if (this.kind === 'river' && this.press.base !== this.value) this.change(this.press.base, false)
      this.press = null
      this.sync()
    }
    key(e) {
      if (
        ![' ', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'Home', 'End', 'Escape'].includes(
          e.key,
        )
      )
        return
      e.preventDefault()
      if (!this.ready) return
      sound.begin()
      if (e.key === 'Escape') {
        this.cancel()
        if (this.kind === 'council') this.choose(this.value)
        return
      }
      const activate = [' ', 'Enter'].includes(e.key)
      if (this.kind === 'bridge') {
        if (!activate || e.repeat || this.press) return
        this.press = { id: 'key', began: clock() }
        this.cast()
        return
      }
      const n = this.kind === 'river' ? this.value : this.turn
      const sign = ['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 1
      let next =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? this.max
            : n + sign * (this.kind === 'river' ? (e.shiftKey ? 1 : 5) : 1)
      if (activate && n === this.max) next = 0
      if (this.kind === 'river') this.change(clamp(next, 0, 100))
      else this.choose(next)
    }
    frame() {
      const now = clock(),
        dt = Math.min(0.08, now - this.last)
      this.last = now
      this.raf = requestAnimationFrame(() => this.frame())
      if (!this.visible || document.hidden) return
      this.age += dt
      if (this.kind === 'council') {
        if (this.active >= 0) {
          const i = this.active
          if (this.age * T.pace >= 0.72 && this.value === i) {
            const pan = sin(i * step) * 0.53
            // A contact on walnut followed by the smaller resonance of the object.
            sound.fx(
              'damp',
              [0.23, 0.21, 0.34, 0.24, 0.29, 0.17, 0.14, 0.22, 0.08][i],
              [1.09, 1.18, 0.85, 0.97, 0.94, 1.29, 1.24, 1.04, 1.43][i],
              pan,
              0,
              'walnut',
            )
            sound.fx(
              ['iron', 'harp', 'hammer', 'crystal', 'chain', 'iron', 'knock', 'hasp', 'crystal'][i],
              [0.19, 0.23, 0.22, 0.27, 0.23, 0.135, 0.25, 0.29, 0.48][i],
              [1.11, 0.895, 0.69, 0.73, 0.93, 1.46, 0.81, 0.85, 1.2][i],
              pan,
              0.014,
              'offering',
            )
            sound.fx('mist', 0.049, 1.02 + i * 0.045, pan, 0.16, 'glow')
            if (i === 8) {
              sound.fx('shine', 0.165, 0.94, 0, 0.28, 'seated')
              sound.fx('hall', 0.26, 1.066, 0.26, 0.62, 'resolve')
            }
            this.change(i + 1)
          }
          if (this.age > Math.max(1.42 / T.pace, duration[i] + 0.13)) {
            this.active = -1
            if (this.value < this.turn) this.reach()
            else {
              this.auto = false
              this.sync()
            }
          }
        }
        this.position = mix(
          this.position,
          this.active < 0 ? this.turn : this.active + 1,
          1 - exp(-dt * 11 * T.pace),
        )
      } else if (this.kind === 'bridge') {
        if (this.press && !this.press.finished) {
          this.power = clamp((now - this.press.began) / T.hold)
          if (this.power >= 1) {
            this.press.finished = true
            this.change(1)
          }
        } else this.power = mix(this.power, this.value, 1 - exp(-dt * 10))
      } else {
        const d = this.value / 100 - this.position
        this.position += d * (1 - exp(-dt * (this.press ? 29 : 6.6) * T.pace))
        this.speed = mix(this.speed, Math.min(1, Math.abs(d) * 5), 1 - exp(-dt * 8))
      }
      if (
        reduced.matches &&
        !this.press &&
        this.active < 0 &&
        this.age > 1.52 &&
        Math.abs(
          this.position - (this.kind === 'river' ? this.value / 100 : this.kind === 'bridge' ? 0 : this.turn),
        ) < 0.001 &&
        this.idle
      )
        return
      this.paint(now)
    }
    paint(now) {
      this.idle = true
      this.c.clearRect(-this.w / 2, -this.h / 2, this.w, this.h)
      const fn = { council: drawCouncil, bridge: drawBridge, river: drawRiver }[this.kind]
      fn(this, this.c, reduced.matches ? 1.3 : now)
    }
  }
  onSound((on) => {
    if (sound.on !== on) sound.mute()
  })
  if (!document.querySelector('style[data-fellowship="oaths"]')) {
    const sheet = document.createElement('style')
    sheet.dataset.fellowship = 'oaths'
    sheet.textContent =
      'fellowship-council,fellowship-river{display:block;position:relative;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;cursor:grab;outline-offset:3px;width:100%;max-width:620px;aspect-ratio:1;border-radius:50%}' +
      'fellowship-river{max-width:500px;aspect-ratio:500/490;border-radius:12%}' +
      'fellowship-council:active,fellowship-river:active{cursor:grabbing}' +
      'fellowship-council[hidden],fellowship-river[hidden]{display:none}' +
      'fellowship-council canvas,fellowship-river canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}'
    document.head.append(sheet)
  }
  customElements.define(
    TAG,
    class extends OathControl {
      connectedCallback() {
        if (this.getAttribute('kind') !== KIND) this.setAttribute('kind', KIND)
        const first = !this.running && this._value === undefined
        super.connectedCallback()
        if (first && this.hasAttribute('value')) this.value = this.getAttribute('value')
      }
      // The nine pledges in seat order, clockwise from noon: [offering, line].
      get lines() {
        return pledges.map(([gift, line]) => [gift, line])
      }
    },
  )
})()
