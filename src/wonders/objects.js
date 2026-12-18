// Texture coordinates are in the reference artworks' 1536 × 1024 plane.
const WonderArt = (() => {
  'use strict'
  const W = 1536,
    H = 1024,
    { sin, cos, PI, exp, sqrt, min, max, abs } = Math,
    TAU = 2 * PI
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
  const ease = (u) => {
    u = clamp(u)
    return u * u * (3 - 2 * u)
  }
  const mix = (a, b, t) => a + (b - a) * t
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const textures = {}
  const sources = {
    sword: ['bare', 'reforged'],
    glass: ['b'],
    bread: ['c', 'wrapper'],
    pool: ['d', 'noon', 'night'],
    moth: ['e', 'roost'],
    dam: ['f', 'flood'],
  }
  const cache = new Map()
  const cores = {
    rock: 'M175 438L453 254L769 174L1291 262L1291 486L1248 653L1147 737L1114 794L953 877L889 887L820 920L708 917L546 901L426 871L369 854L313 893L259 888L223 733Z',
    tower:
      'M269 595L445 468L524 370L763 290L1020 322L1260 575L1265 655L1223 750L1178 791L1140 783L1110 812L1075 861L1021 858L997 909L968 917L940 958L871 954L815 959L774 985L688 948L607 964L551 913L536 871L492 854L478 820L442 831L394 837L365 790L338 717L301 692Z',
    valley:
      'M52 338L200 227L369 278L747 329L1197 244L1451 277L1477 354L1440 511L1402 605L1370 675L1344 732L1316 782L1279 810L1216 836L1164 867L1094 886L1084 920L1004 928L933 921L857 943L801 952L752 977L690 974L611 965L547 954L464 972L413 932L392 884L328 853L269 842L222 806L196 781L167 717L120 684L94 604L99 535L58 479Z',
    wood: 'M567 953L625 870L744 776L848 790L899 884L958 956L955 975L901 987L789 995L690 991L563 974Z',
  }
  function keyplate(im, id) {
    // Treat only the connected studio background as empty. Keep recessed dark metal.
    const tex = document.createElement('canvas')
    tex.width = W
    tex.height = H
    const ctx = tex.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(im, 0, 0, W, H)
    const pixels = ctx.getImageData(0, 0, W, H)
    const d = pixels.data,
      queue = new Int32Array(W * H)
    let head = 0,
      tail = 0
    const limit = { bare: 14, reforged: 12, roost: 12, f: 15, flood: 14, b: 21 }[id] || 16
    const add = (p) => {
      const n = p * 4
      if (!d[n + 3]) return
      const hi = max(d[n], d[n + 1], d[n + 2]),
        lo = min(d[n], d[n + 1], d[n + 2])
      if (hi > limit || hi - lo > 9) return
      d[n + 3] = 0
      queue[tail++] = p
    }
    add(0)
    if (['night', 'noon', 'd'].includes(id)) {
      add(477 * W + 147)
      add(476 * W + 1356)
      add(459 * W + 203)
    }
    if (id === 'b')
      for (const [x, y] of [
        [701, 241],
        [696, 410],
        [817, 260],
        [828, 295],
        [870, 326],
        [697, 425],
        [707, 453],
        [821, 467],
        [831, 495],
        [687, 562],
        [865, 679],
        [935, 757],
        [814, 466],
        [685, 220],
        [809, 275],
        [846, 409],
        [617, 667],
        [905, 748],
        [866, 586],
      ])
        add(y * W + x)
    if (id === 'f') {
      add(722 + 174 * W)
      add(825 + 174 * W)
    }
    while (head < tail) {
      const p = queue[head++]
      add(p - 1)
      add(p + 1)
      add(p - W)
      add(p + W)
    }
    ctx.putImageData(pixels, 0, 0)
    const support = {
      bare: 'rock',
      reforged: 'rock',
      b: 'wood',
      roost: 'tower',
      f: 'valley',
      flood: 'valley',
    }[id]
    if (support) {
      ctx.save()
      ctx.clip(new Path2D(cores[support]))
      ctx.drawImage(im, 0, 0, W, H)
      ctx.restore()
    }
    return tex
  }
  async function load(kind) {
    await Promise.all(
      sources[kind].map((name) => {
        if (!cache.has(name))
          cache.set(
            name,
            (async () => {
              const img = new Image()
              img.src = asset(name + '.webp')
              await img.decode()
              textures[name] = keyplate(img, name)
            })(),
          )
        return cache.get(name)
      }),
    )
  }
  const draw = (c, name, opacity = 1) => {
    if (opacity <= 0) return
    c.save()
    c.globalAlpha *= min(1, opacity)
    c.drawImage(textures[name], 0, 0)
    c.restore()
  }
  const inside = (c, path, fn, mode = 'nonzero') => {
    c.save()
    c.clip(path, mode)
    fn()
    c.restore()
  }
  const oval = (x, y, w, h) => {
    const p = new Path2D()
    p.ellipse(x, y, w, h, 0, 0, TAU)
    return p
  }
  const halo = (c, x, y, r, color, a, b = 1) => {
    if (a <= 0.001 || r <= 0) return
    c.save()
    c.translate(x, y)
    c.scale(1, b)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
    g.addColorStop(0, color)
    g.addColorStop(0.27, color + '79')
    g.addColorStop(1, color + '00')
    c.globalAlpha *= clamp(a)
    c.fillStyle = g
    c.fillRect(-r, -r, 2 * r, 2 * r)
    c.restore()
  }
  function flare(c, x, y, r, col, a) {
    if (a < 0.005) return
    halo(c, x, y, r * 1.6, col, a * 0.76)
    halo(c, x, y, r * 1.92, '#fff6d4', a, 0.04)
    halo(c, x, y, r * 0.05, '#ffffff', a, 14)
    halo(c, x, y, r * 0.3, '#ffffff', a)
  }
  const rand = (i) => {
    let v = sin(i * 96.312 + 5.741) * 19721.37
    return v - Math.floor(v)
  }
  function burst(c, x, y, age, qty, v, gravity, col, span = 1, wind = 0) {
    if (motion.matches || age < 0 || age > span) return
    c.save()
    for (let i = 0; i < qty; i++) {
      const a = age / span - rand(i + 1) * 0.2
      if (a < 0) continue
      const dx = (rand(i + 73) - 0.5) * v,
        dy = -v * (0.08 + 0.72 * rand(i + 3))
      const px = x + dx * a + wind * a * a,
        py = y + dy * a + gravity * a * a
      const r = 1 + rand(i + 15) * 5
      c.globalAlpha = clamp((1 - a * 1.3) * 1.35)
      c.fillStyle = i % 3 === 0 ? '#fff2ca' : col
      c.beginPath()
      c.ellipse(px, py, r, r * (gravity > 200 ? 1.3 : 1), a * 6, 0, TAU)
      c.fill()
      if (i % 4 === 0) halo(c, px, py, r * 4, col, 0.78)
    }
    c.restore()
  }
  function offset(c, x, y, angle, z, action) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(z, z)
    c.translate(-x, -y)
    action()
    c.restore()
  }
  // Build both halves from one rigid sword, using the metal and grip from
  // the original prop. Work in blade-local units, +x from the guard to the tip.
  const axis = new DOMMatrix().translate(495, 528).rotate((Math.atan2(-325, 997) * 180) / PI)
  const outline = new Path2D(
    'M-49 -95 C-45 -60 -12 -60 77 -58 L791 -39 C875 -36 988 -19 1049 0 C988 19 875 36 791 39 L77 58 C-12 60 -45 60 -49 95 L-85 0 Z',
  )
  const blade = new Path2D()
  blade.addPath(outline, axis)
  const fracture = 'M352 -51 L366 -31 345 -17 366 -3 341 18 358 33 345 51'
  const shard = new Path2D(fracture + ' L345 500H-610V-500H352Z')
  const point = new Path2D(fracture + ' L345 500H1100V-500H352Z')
  const seam = new Path2D(fracture)
  let forged
  function forge() {
    if (forged) return forged
    const sheet = document.createElement('canvas')
    sheet.width = W
    sheet.height = H
    const c = sheet.getContext('2d')
    // The retained hilt ends directly underneath the ricasso.
    const guard = new Path2D(
      'M35 670Q49 583 146 603L310 522Q257 501 271 442Q293 333 408 296L434 297Q357 337 405 439Q427 479 491 471L501 589Q474 620 489 672Q505 793 575 795Q488 824 402 752Q343 704 364 625L155 678Q116 726 35 670Z',
    )
    inside(c, guard, () => draw(c, 'reforged'))
    c.setTransform(axis)
    // UV stations along the original fuller. The upper and lower faces have
    // different reflections, but use a single mirrored planform and taper.
    const stations = [
      [0, 0, 55, 69],
      [80, 4, 48, 63],
      [160, 8, 42, 61],
      [310, 13, 33, 60],
      [481, 18, 26, 61],
      [655, 22, 18, 57],
      [802, 21, 13, 51],
      [858, 18, 11, 43],
      [915, 12, 10, 34],
      [965, 7, 8, 22],
      [1015, 3, 3, 10],
      [1049, 0, 0, 0],
    ]
    const metal = document.createElement('canvas')
    metal.width = 1050
    metal.height = 170
    const tex = metal.getContext('2d')
    tex.translate(0, 85)
    const inv = axis.inverse()
    tex.transform(inv.a, inv.b, inv.c, inv.d, inv.e, inv.f)
    tex.drawImage(textures.reforged, 0, 0)
    inside(c, outline, () => {
      const facet = c.createLinearGradient(0, -61, 0, 61)
      for (const [at, color] of [
        [0, '#777675'],
        [0.44, '#e3e0dc'],
        [0.49, '#eddfc1'],
        [0.51, '#433c38'],
        [1, '#ada69a'],
      ])
        facet.addColorStop(at, color)
      c.fillStyle = facet
      c.fillRect(-85, -108, 1140, 216)
      const face = document.createElement('canvas')
      face.width = 1050
      face.height = 160
      const f = face.getContext('2d')
      for (let j = 1; j < stations.length; j++) {
        const [x0, mid0, hi0, lo0] = stations[j - 1],
          [x1, mid1, hi1, lo1] = stations[j]
        for (let x = x0; x < x1; x++) {
          const u = (x - x0) / (x1 - x0)
          const m = mix(mid0, mid1, u),
            a = mix(hi0, hi1, u),
            b = mix(lo0, lo1, u)
          const half = Math.max(3, 62 - 0.026 * x - 33 * Math.max(0, (x - 790) / 259) ** 1.6)
          const top = Math.min(-m - 1, -a + 5),
            bottom = Math.max(m + 1, b - 5)
          f.drawImage(metal, x, 85 + top, 1, m - top, x, 80 - half, 1, half)
          f.drawImage(metal, x, 85 + m, 1, bottom - m, x, 80, 1, half)
        }
      }
      c.save()
      c.scale(-1, 1.11)
      c.drawImage(face, 0, 0, 64, 160, -1, -80, 65, 160)
      c.restore()
      c.drawImage(face, 0, -80)
      // The channel and both fine bevels converge on the same axis.
      const groove = new Path2D('M-5 0 L18 -3 L777 -2 Q846 -1 888 0 Q845 2 777 4 L18 6Z')
      c.fillStyle = '#241e1ac7'
      c.fill(groove)
      c.strokeStyle = '#fff9eb'
      c.lineWidth = 1.6
      c.stroke(new Path2D('M-5 -1L18 -3L777 -2 L888 0'))
      c.strokeStyle = '#fff8eac9'
      c.lineWidth = 2
      c.stroke(outline)
    })
    // Keep the original engraved metalwork at the junction with the guard.
    c.resetTransform()
    inside(
      c,
      new Path2D('M400 437Q417 471 467 475L467 484L459 491L498 528Q468 550 483 618L487 643L489 676L378 596Z'),
      () => draw(c, 'reforged'),
    )
    return (forged = sheet)
  }
  function sword(c, s, t) {
    const v = clamp(s.pos)
    const gap = 30 * (1 - ease(v))
    draw(c, 'bare')
    const steel = forge()
    const contact = (sign) => {
      c.save()
      c.translate(-sign * gap * axis.a, -sign * gap * axis.b - 7 * sin(PI * v))
      if (sign) {
        const clip = new Path2D()
        clip.addPath(sign > 0 ? shard : point, axis)
        c.clip(clip)
      }
      c.shadowColor = '#090204eb'
      c.shadowBlur = 9 + 5 * sin(PI * v)
      c.shadowOffsetY = 8 + 6 * sin(PI * v)
      c.drawImage(steel, 0, 0)
      c.restore()
    }
    if (gap > 0.2) {
      contact(1)
      contact(-1)
    } else contact(0)
    const fire = s.value ? 1 - ease((s.age - 0.15) / 0.37) : 1
    if (fire > 0) {
      halo(c, 832, 418, 155, '#ed4307', fire * (0.4 + 0.07 * sin(6 * t)), 0.76)
      c.save()
      c.transform(axis.a, axis.b, axis.c, axis.d, axis.e, axis.f)
      c.lineJoin = 'round'
      c.globalAlpha *= fire
      c.globalCompositeOperation = 'lighter'
      for (const sign of [1, -1]) {
        c.save()
        c.translate(sign * gap, -7 * sin(PI * v))
        for (const [color, width] of [
          ['#f5330e43', 17],
          ['#ff6b1287', 6],
          ['#fff8b6ca', 2.95],
        ]) {
          c.strokeStyle = color
          c.lineWidth = width
          c.stroke(seam)
        }
        c.restore()
      }
      c.restore()
      halo(c, 832, 418, 125, '#ff6a16', fire * (0.24 + 0.08 * sin(t * 5)))
      if (!s.value) burst(c, 832, 418, s.age % 1.19, 15 * s.tune.dust, 220, 28, '#ff9d38', 1.19)
    }
    if (s.value) {
      const a = s.age
      const burn = exp(-(((a - 0.18) / 0.134) ** 2))
      if (a > 0.18) {
        const heat = exp(-3.7 * (a - 0.18))
        inside(c, blade, () => halo(c, 840, 441, 61, '#ff640f', heat, 0.97))
      }
      halo(c, 842, 442, 336, '#ff750c', burn)
      flare(c, 842, 442, 140, '#ffbe40', burn)
      burst(c, 842, 438, a - 0.12, 82 * s.tune.dust, 800, 435, '#ffac37', 0.96)
      if (!motion.matches && a < 1.25) {
        const x = 365 + 1164 * ease((a - 0.24) / 0.97)
        inside(c, blade, () => {
          halo(
            c,
            x,
            528 - ((x - 495) * 325) / 997,
            37,
            '#fffbe9',
            0.8 * sin(PI * clamp((a - 0.24) / 0.97)),
            8,
          )
        })
      }
    }
  }
  const stopper = new Path2D('M715 0H814V142H715Z')
  const neck = new Path2D('M521 142H984V1010H521Z')
  function glass(c, s, t) {
    const p = s.pos
    // Pull free, fall to the foot of the bottle, then make two short rebounds.
    const lift = ease(p / 0.24),
      fall = clamp((p - 0.18) / 0.64)
    const arc = 1 - (1 - fall) ** 2
    const bounce = clamp((p - 0.82) / 0.18)
    const rebound = abs(sin(2 * PI * bounce)) * (1 - bounce)
    const dx = 339 * arc + 32 * ease(bounce)
    const dy = -88 * lift + 945 * fall ** 2 - 53 * rebound
    const turn = 1.43 * ease(fall) + 0.17 * ease(bounce) - 0.26 * rebound
    halo(c, 760 + dx, 986, 123 + 80 * (1 - fall), '#20140d', 0.74 * fall ** 3 - 0.22 * rebound, 0.15)
    inside(c, neck, () => draw(c, 'b'))
    if (p > 0.01) {
      c.fillStyle = '#d4e5eb'
      c.fill(oval(764, 147, 31, 8))
      c.fillStyle = '#3c505c'
      c.fill(oval(764, 147, 24, 4.5))
    }
    c.save()
    c.translate(dx, dy)
    offset(c, 763, 90, turn, 1, () => {
      if (p > 0.01) {
        const g = c.createLinearGradient(737, 0, 789, 0)
        for (const [k, b] of [
          [0, '#453829'],
          [0.25, '#d9aa66'],
          [0.46, '#fff0bb'],
          [0.7, '#84653d'],
          [1, '#271709'],
        ])
          g.addColorStop(k, b)
        c.fillStyle = g
        c.fillRect(741, 120, 45, 54)
        c.fill(oval(763, 174, 22.5, 6))
      }
      inside(c, stopper, () => draw(c, 'b'))
      halo(c, 752, 73, 21, '#caecff', 0.58 * arc)
    })
    c.restore()
    const a = clamp(s.tune.glow * (0.3 + 0.5 * p + 0.13 * sin(3 * t)))
    halo(c, 766, 695, 175 + 60 * p, '#b5e5ff', a * 0.6)
    flare(c, 766, 695, 82 + 54 * p, '#daf5ff', a)
    if (p > 0) {
      halo(c, 764, 156, 227, '#93bcff', 0.65 * p, 0.64)
      flare(c, 764, 151, 83, '#89dfff', p)
      halo(c, 765, 315, 49, '#c6e8ff', 0.57 * p, 4)
      for (let i = 0; i < 48 * s.tune.dust; i++) {
        const q = (t * 0.43 + rand(i)) % 1
        const x = 765 + sin(7 * q + i * 57) * q * 278,
          y = 151 - 203 * q + sin(7 * q + i) * q * 86
        halo(c, x, y, 6 + 9 * rand(i * 7), '#ffe6a1', p * sin(PI * q))
      }
    }
    if (s.value) burst(c, 764, 160, s.age - 0.1, 45 * s.tune.dust, 667, 170, '#a2ddff', 1.3)
  }

  const portions = [
    [
      582,
      332,
      'M468 272L564 235 598 227 724 216 751 223 763 246 745 271 760 291 735 305 748 315 738 335 763 363 751 377 755 415 746 445 466 447 454 425Z',
    ],
    [
      983,
      292,
      'M919 146L1002 166 1083 190 1122 216 1068 397 1038 440 991 427 967 398 949 407 941 401 920 407 879 382 848 373 842 346 860 330 848 310 868 297 877 260 890 255 890 240Z',
    ],
    [572, 569, 'M466 446L734 446 733 729 681 733 647 722 606 683 561 649 509 609 447 569 447 487Z'],
    [
      860,
      577,
      'M732 445L743 437 775 429 788 441 804 428 843 441 887 436 923 431 962 427 990 463 994 675 968 687 923 705 823 714 786 730 732 729Z',
    ],
  ].map(([x, y, d]) => [x, y, new Path2D(d)])
  function bread(c, s, t) {
    draw(c, 'wrapper')
    for (const [i, [x, y, path]] of portions.entries()) {
      const p = s.pieces[i],
        lift = sin(p * PI),
        dir = i % 2 ? 1 : -1
      if (p < 0.999) {
        const thickness = 14 * lift
        c.save()
        c.translate(dir * 53 * p + lift * 21, lift * 27 + 7)
        c.globalAlpha = 0.61 * (1 - ease((p - 0.31) * 1.7))
        c.shadowBlur = 5 + 24 * lift
        c.shadowColor = '#1d0d04'
        c.fillStyle = '#1d0d04'
        c.fill(path)
        c.restore()
        c.save()
        c.translate(dir * 95 * p, -130 * lift - 34 * p)
        c.globalAlpha = 1 - ease((p - 0.48) * 2)
        offset(c, x, y, dir * p * 0.32, 1 + 0.09 * lift - 0.28 * p, () => {
          c.save()
          c.translate(2 * lift, thickness)
          c.globalAlpha *= ease(6 * lift)
          const edge = c.createLinearGradient(x - 129, y, x + 129, y)
          for (let j = 0; j <= 22; j++)
            edge.addColorStop(j / 22, j % 4 === 0 ? '#85501e' : j % 3 === 0 ? '#d1994c' : '#b67432')
          c.fillStyle = edge
          c.fill(path)
          c.restore()
          inside(c, path, () => {
            draw(c, 'c')
            if (s.hover === i) halo(c, x, y, 177, '#fff4af', 0.19)
          })
        })
        c.restore()
      }
      if (p > 0.1) {
        for (let j = 0; j < 17; j++) {
          const q = i * 79 + j
          const flight = motion.matches ? 1 : clamp((s.since[i] - 0.04) / (0.21 + 0.28 * rand(q + 30)))
          const rx = x + (94 + 158 * flight) * (rand(q) - 0.5),
            ry = y + (84 + 96 * flight) * (rand(q + 21) - 0.5)
          const h = 4 * flight * (1 - flight) * (38 + 52 * rand(q + 7))
          const size = 1 + 5.8 * rand(q + 67)
          c.fillStyle = '#160b05bf'
          c.fill(oval(rx + 1, ry + 3, size * 1.5, size))
          c.fillStyle = j % 3 ? '#dda255' : '#875224'
          c.fill(oval(rx, ry - h, size * 1.1, size * 0.89))
          c.fillStyle = '#ffda86'
          c.fill(oval(rx - size * 0.28, ry - h - size * 0.35, size * 0.68, size * 0.45))
        }
        if (s.hover === i || s.buttons[i].matches(':focus-visible')) {
          c.strokeStyle = '#fff2ac'
          c.lineWidth = 5
          c.beginPath()
          c.moveTo(x - 17, y)
          c.lineTo(x + 17, y)
          c.moveTo(x, y - 17)
          c.lineTo(x, y + 17)
          c.stroke()
        }
      }
      if (s.bits & (1 << i))
        burst(c, x, y + 54, s.since[i] - 0.03, 12 * s.tune.dust, 300, 342, '#dda958', 0.76)
    }
  }

  const basin = oval(761, 493, 497, 453)
  const leaf = new Path2D(
    'M710 508Q734 501 749 471Q774 438 812 457L836 449Q828 458 820 459Q816 504 754 503L735 501Z',
  )
  function pool(c, s, t) {
    draw(c, 'night')
    const p = s.pos,
      x = 255 + 1016 * p,
      handle = mix(322, 1205, p)
    const wave = sin(t * 3)
    inside(c, basin, () => {
      const edge = new Path2D()
      edge.moveTo(190, 0)
      const power = sin(p * PI)
      const surge = motion.matches ? 0 : clamp(s.speed * 0.21)
      for (let y = 0; y <= 990; y += 7) {
        const dy = y - 480
        const dx = (sin(t * 2.7 + dy * 0.046) + 0.62 * sin(t * 2.3 + dy * 0.021)) * (11 + surge * 16) * power
        edge.lineTo(x + dx, y)
      }
      edge.lineTo(190, 990)
      inside(c, edge, () => draw(c, 'noon'))
      c.save()
      c.lineWidth = 6
      c.strokeStyle = '#a3edff3f'
      c.shadowBlur = 9
      c.shadowColor = '#e2fdff'
      c.stroke(edge)
      c.restore()
      // The leaf leaves expanding rings behind its current position.
      for (const [rx, birth] of s.rings) {
        const a = s.time - birth
        if (a < 0 || a > 0.94 || motion.matches) continue
        c.strokeStyle = 'rgba(205,248,244,' + 0.35 * (1 - a / 0.94) + ')'
        c.lineWidth = 3.8
        c.stroke(oval(rx, 478, 30 + 392 * a, 23 + 337 * a))
      }
      for (let j = 0; j < 4; j++) {
        const phase = (t * 0.45 + j / 4) % 1,
          r = 42 + 156 * phase
        c.strokeStyle = 'rgba(184,236,245,' + 0.33 * (1 - phase) + ')'
        c.lineWidth = 3.2
        c.stroke(oval(handle, 480, r, r * 0.8))
      }
      halo(c, handle, 480, 100, '#f5bd41', 0.27)
      c.save()
      c.translate(handle - 773, 4 * wave)
      offset(c, 773, 480, 0.08 * wave, 1.22, () => {
        c.fillStyle = '#bd8e3d'
        c.shadowColor = '#000b'
        c.shadowBlur = 4
        c.shadowOffsetY = 5
        c.fill(leaf)
        c.shadowColor = 'transparent'
        inside(c, leaf, () => draw(c, 'd'))
      })
      c.restore()
    })
    flare(c, 1020 + 20 * wave, 111 + 12 * wave, 23, '#b5eeff', 0.43 + 0.24 * wave)
  }

  const wings = [
    new Path2D(
      'M750 410C647 384 534 311 377 362Q334 382 337 402Q354 421 391 424C450 446 454 491 539 485C472 528 582 624 669 585Q729 566 755 509Z',
    ),
    new Path2D(
      'M803 410C911 377 1046 310 1179 372Q1206 388 1206 404Q1196 419 1152 429C1096 451 1090 490 1011 485C1072 535 961 619 881 583Q834 564 800 516Z',
    ),
  ]
  const body = new Path2D(
    'M780 589Q742 556 742 498C726 462 708 418 754 391Q687 366 639 323Q736 319 771 386L786 386Q817 337 913 326Q867 361 797 391C835 406 835 451 814 501Q807 564 780 589Z',
  )
  function moth(c, s, t) {
    draw(c, 'roost')
    const p = s.pos,
      charge = s.charge
    const px = 774 + 280 * sin(PI * p * 0.87) + 143 * p,
      py = 464 - 532 * p - 30 * sin(PI * p * 2)
    const flight = sin(p * PI)
    const beating = motion.matches ? 0 : 0.09 + 0.74 * charge + 0.48 * s.hovering + 1.38 * flight
    const a = clamp(beating, 0, 1) * (0.53 + 0.52 * sin(t * 7 + s.pulse))
    const rad = 1.18 * a
    if (p < 0.62) {
      // Project the wing shadows onto the stone. They soften and separate on lift-off.
      inside(c, oval(774, 494, 422, 235), () => {
        c.save()
        c.translate(px - 774 + 76 * p - 25 * s.lightX, 17 + 32 * a + 114 * p)
        c.globalAlpha = 0.68 * (1 - ease(p / 0.62))
        c.fillStyle = '#170e09a6'
        c.shadowColor = '#080503'
        c.shadowBlur = 6 + 19 * a + 67 * p
        for (let i = 0; i < 2; i++) {
          const side = i ? 1 : -1
          const shoulder = 774 + side * 30
          c.save()
          c.translate(shoulder, 440)
          c.transform(0.95 * cos(rad * 0.89), side * 0.068 * sin(rad), 0, 0.93, 0, 0)
          c.translate(-shoulder, -440)
          c.fill(wings[i])
          c.restore()
        }
        c.fill(body)
        c.restore()
      })
    }
    halo(c, 774, 475, 430, '#ffaa35', (0.25 + 0.38 * charge) * (1 - p), 0.62)
    if (charge > 0) {
      const arc = new Path2D()
      arc.ellipse(771, 493, 365, 204, 0, -PI / 2, TAU * charge - PI / 2)
      c.save()
      c.shadowColor = '#ffc053'
      c.shadowBlur = 12
      c.strokeStyle = '#ffe196'
      c.lineWidth = 12
      c.stroke(arc)
      c.restore()
    }
    if (p < 0.998) {
      c.save()
      c.translate(px - 774, py - 464)
      c.globalAlpha = 1 - ease((p - 0.76) * 4.2)
      offset(c, 774, 464, 0.39 * flight + 0.16 * p, 1 - 0.69 * p + 0.1 * flight, () => {
        for (let i = 0; i < 2; i++) {
          const side = i ? 1 : -1
          c.save()
          // Project rotation about the left and right wing roots into the inclined camera.
          const shoulder = 774 + side * 30
          c.translate(shoulder, 440)
          const flex = rad + side * 0.078 * sin(t * 7 + s.pulse + 0.52) * a
          c.transform(cos(flex), -side * 0.53 * sin(flex), side * 0.034 * flight, 1, 0, 0)
          c.translate(-shoulder, -440)
          const wing = wings[i]
          c.shadowColor = 'rgba(18,9,1,' + 0.46 * (1 - ease(p * 6)) + ')'
          c.shadowOffsetY = 4
          c.shadowBlur = 5 + 6 * a
          c.fillStyle = '#523b25'
          c.fill(wing)
          c.shadowColor = 'transparent'
          inside(c, wing, () => {
            draw(c, 'e')
            halo(c, 774 + side * 211, 469, 261, '#fff3b9', 0.29 * a)
          })
          c.restore()
        }
        inside(c, body, () => draw(c, 'e'))
      })
      c.restore()
    }
    if (s.value) {
      burst(c, 796, 418, s.age, 66 * s.tune.dust, 489, -81, '#ffda76', 1.56, 126)
      const answer = clamp((s.age - 0.9) * 1.5)
      flare(c, 772, 465, 80, '#ffae3f', answer * 0.82)
      const r = 29 * answer
      c.fillStyle = '#fff3b8'
      c.beginPath()
      for (let i = 0; i < 16; i++) {
        const d = i % 2 ? r * 0.22 : r
        c.lineTo(772 + d * cos((i * PI) / 8), 465 + d * sin((i * PI) / 8))
      }
      c.fill()
    }
  }

  const pin = new Path2D(
    'M731 133 L730 121 774 107 814 121 813 133C891 157 870 244 814 255V335H730V255C663 232 668 153 731 133Z M730 154Q679 198 730 230Z M815 155Q866 192 815 232Z',
  )
  const channel = new Path2D('M650 102H897V296H650Z')
  const wheelMask = new Path2D(
    'M727 587Q760 542 813 550Q913 542 936 656Q955 763 886 796L834 790L799 738L779 729L780 716L798 707L802 691L790 675L770 674L736 681Z',
  )
  // An inclined axle, a wheel in its perpendicular plane and scoops spanning both rims.
  function mill(c, phase) {
    inside(c, wheelMask, () => {
      const point = (a, r, d = 0) => [
        796 + 75 * r * cos(a) + d * 64,
        695 + 111 * r * sin(a) + r * cos(a) * 12 - 15 * d,
      ]
      function timber(from, to, width, shine) {
        const dx = to[0] - from[0],
          dy = to[1] - from[1],
          len = Math.hypot(dx, dy)
        c.save()
        c.translate(...from)
        c.rotate(Math.atan2(dy, dx))
        c.fillStyle = '#110d08'
        c.fillRect(-1, -width / 2, len + 2, width + 3)
        c.drawImage(textures.f, 855, 682, 69, 32, 0, -width / 2, len, width)
        c.fillStyle = 'rgba(118,72,29,' + (0.14 + 0.43 * shine) + ')'
        c.fillRect(0, -width / 2, len, width)
        c.fillStyle = 'rgba(250,216,157,' + shine * 0.74 + ')'
        c.fillRect(0, -width / 2, len, 1.65)
        c.restore()
      }
      c.fillStyle = '#0c0c09bd'
      c.fill(oval(798, 695, 66, 96))
      for (let i = 0; i < 8; i++) {
        const a = phase + (TAU * i) / 8
        timber(point(a, 0.09), point(a, 0.945), 13, 0.33 - 0.21 * sin(a))
        const [x, y] = point(a, 0.89)
        c.fillStyle = '#927952'
        c.fill(oval(x, y, 2.6, 3))
      }
      for (let i = 0; i < 16; i++) {
        const a = phase + (TAU * i) / 16
        if (cos(a) < -0.13) continue
        const shine = clamp(0.65 - 0.63 * sin(a)) * ease((cos(a) + 0.13) / 0.35)
        const p = point(a, 1.03),
          q = point(a, 1.03, 1)
        timber(p, q, 6 + 6 * abs(sin(a)), shine)
        for (let j = 0; j < 7; j++) {
          const u = rand(i + 51 * j)
          const x = mix(p[0], q[0], u),
            y = mix(p[1], q[1], u)
          c.fillStyle = 'rgba(214,230,233,' + (0.11 + 0.64 * shine) + ')'
          c.fill(oval(x, y, 1.25, 2 + rand(j * 19 + i) * 4))
        }
      }
    })
  }
  function dam(c, s, t) {
    const level = s.pos,
      water = ease((level - 0.24) / 0.76)
    const lift = ease(level / 0.37),
      pull = clamp(s.grip + 0.85 * lift)
    const flame = (0.68 + 0.14 * sin(t * 9.3) + 0.15 * sin(t * 16.8)) * (1 - water)
    draw(c, 'f')
    if (!motion.matches && water < 0.92) mill(c, s.rotation)
    if (pull > 0) {
      // A second layer of reservoir lies behind the pull pin.
      inside(c, channel, () => {
        c.clearRect(650, 102, 247, 194)
        draw(c, 'flood')
      })
      c.save()
      c.translate(0, -102 * pull)
      c.globalAlpha = 1 - ease((level - 0.18) / 0.27)
      c.fillStyle = '#442d1b'
      c.fillRect(731, 250, 82, 125)
      inside(c, pin, () => draw(c, 'f'), 'evenodd')
      c.restore()
    }
    if (water > 0.001) {
      // A steep, narrow head races down the chute and spreads across the valley floor.
      const front = new Path2D()
      const reach = 344 + 1025 * water ** 1.26
      const width = 52 + 770 * water
      front.moveTo(774 - width, 0)
      for (let j = -96; j <= 96; j++) {
        const u = j / 96
        const turbulence =
          (sin(u * 56 + t * 9.9) + sin(u * 28 + t * 15) + sin(u * 114 + t * 12)) * 21 * sin(PI * water)
        const y = reach - abs(u) ** 1.78 * min(reach, 647) * (1 - ease((water - 0.63) / 0.37)) + turbulence
        front.lineTo(774 + u * width, y)
      }
      front.lineTo(774 + width, 0)
      front.closePath()
      inside(c, front, () => draw(c, 'flood'))
      if (!motion.matches && water < 0.98) {
        for (let i = 0; i < 42; i++) {
          const q = rand(i) * 2 - 1
          const y = reach - abs(q) ** 1.78 * min(reach, 647) * (1 - ease((water - 0.63) / 0.37))
          if (y > 910 || y < 325) continue
          halo(c, 774 + q * width, y, 42 + rand(i + 15) * 80, '#d9f6fc', 0.62 * sin(PI * water), 0.65)
        }
      }
    }
    halo(c, 395, 665, 162, '#ff620a', flame * s.tune.glow)
    if (!motion.matches) {
      for (let i = 0; i < 42; i++) {
        const x = 387 + rand(i + 5) * 757,
          y = 218 + rand(i + 100) * 48 - 17 * ((x - 766) / 360) ** 2,
          a = 0.5 + 0.48 * sin(i * 15 + t * 3.7)
        if (water < 0.43 && abs(x - 772) < 85) continue
        halo(c, x + 11 * sin(i + t), y, 11 + 34 * rand(i), '#bdecfc', a * 0.5, 0.064)
      }
      for (let i = 0; i < 58 * s.tune.dust; i++) {
        const sgn = i % 2 ? 1 : -1,
          u = (t * (0.7 + 0.36 * rand(88 + i)) + rand(i + 13)) % 1
        const x =
          771 +
          sgn *
            ((101 + u * 73 + rand(i) * 29) * (1 - water) + water * ((rand(i + 7) - 0.16) * (190 + u * 170)))
        const y = 403 + u * u * 199 + water * (u * 283 - 81)
        c.fillStyle = 'rgba(228,249,255,' + 0.37 * sin(PI * u) + ')'
        c.beginPath()
        c.ellipse(x, y, 0.86 + rand(i) * 1.86, 2 + rand(i) * 8, -sgn * 0.28, 0, TAU)
        c.fill()
      }
      if (water > 0.1) {
        for (let i = 0; i < 55; i++) {
          const u = (t * 0.6 + rand(44 + i)) % 1,
            x = 524 + rand(i) * 504
          halo(
            c,
            x + 19 * sin(i + t * 4),
            706 + u * 131,
            19 + 37 * rand(i),
            '#d3fbff',
            0.53 * sin(PI * u) * water,
            0.09,
          )
        }
      }
    }
    if (s.value) {
      burst(c, 780, 510, s.age - 0.31, 125 * s.tune.dust, 982, 694, '#a8d8f0', 1.1)
      halo(c, 430, 650, 228, '#e5efea', 0.68 * sin(PI * water))
    }
  }

  return { load, draw, sword, glass, bread, pool, moth, dam }
})()
