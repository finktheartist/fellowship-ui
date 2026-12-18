// <fellowship-eye>: the Vigil. The glass eye in eye.js, with its own stand-in agent, a sound for each state,
// and the page wiring the collection used: tap to step through the states, look at the pointer.
// Each state's sound: [cut, gain, speed, pan, delay].
const eyeScore = {
  idle: [['crystal', 0.28, 0.57, 0, 0]],
  listening: [['crystal', 0.39, 1.06, -0.13, 0], ['harp', 0.28, 1.19, 0.14, 0.084]],
  thinking: [['mist', 0.34, 0.84, -0.15, 0], ['knock', 0.17, 0.78, 0.11, 0.17]],
  tool: [['chain', 0.36, 1.28, 0.18, 0], ['iron', 0.24, 0.92, -0.12, 0.088]],
  speaking: [['harp', 0.41, 0.89, -0.16, 0], ['harp', 0.31, 1.06, 0, 0.115], ['harp', 0.25, 1.33, 0.16, 0.21]],
  waiting: [['frost', 0.35, 0.74, 0, 0], ['harp', 0.23, 0.67, 0.09, 0.076]],
  done: [['hall', 0.38, 1.19, -0.12, 0], ['shine', 0.26, 1.25, 0.21, 0.122]],
  error: [['drum', 0.51, 0.72, -0.07, 0], ['hammer', 0.27, 0.58, 0.13, 0.068]],
  asleep: [['leaf', 0.23, 0.67, 0.16, 0], ['harp', 0.27, 0.48, -0.15, 0.074]],
}
// The page stays silent until somebody acts. The mixer is made on the first cue.
const playEyeCue = (() => {
  let context, recordings, bus, muted = false
  onSound((on) => {
    muted = !on
    if (muted) recordings?.stop()
    if (bus) bus.gain.setTargetAtTime(on ? P.gain : 0, context.currentTime, 0.009)
  })
  return (state) => {
    if (muted || !window.AudioContext) return
    if (!context) {
      context = audioContext()
      bus = context.createGain()
      bus.gain.value = P.gain
      const compressor = context.createDynamicsCompressor()
      compressor.threshold.value = -12
      compressor.ratio.value = 5
      bus.connect(compressor).connect(context.destination)
      recordings = new KitRecordings(context, bus)
    }
    if (context.state === 'suspended') context.resume()
    recordings.stop(null, 0.078)
    for (const note of eyeScore[state]) recordings.play(...note)
  }
})()
if (!document.querySelector('style[data-fellowship="eye"]')) {
  const sheet = document.createElement('style')
  sheet.dataset.fellowship = 'eye'
  sheet.textContent =
    'fellowship-eye{display:block;position:relative;width:100%;max-width:520px;aspect-ratio:1;user-select:none;-webkit-user-select:none;outline-offset:2px;-webkit-tap-highlight-color:transparent;--power:.75;--light:246 92 15;isolation:isolate;cursor:pointer;touch-action:manipulation;border-radius:50%}' +
    'fellowship-eye[hidden]{display:none}' +
    'fellowship-eye canvas,fellowship-eye img{position:absolute;width:100%;height:100%;inset:0;pointer-events:none}' +
    'fellowship-eye[data-mode=webgl] img,fellowship-eye[data-mode=still] canvas{display:none}' +
    'fellowship-eye::before,fellowship-eye::after{content:"";position:absolute;z-index:-1;pointer-events:none}' +
    'fellowship-eye::before{inset:-16%;background:radial-gradient(circle,rgb(var(--light)/.19) 3%,rgb(var(--light)/.095) 46%,transparent 66%);opacity:var(--power)}' +
    'fellowship-eye::after{left:-8%;right:-8%;bottom:-1%;height:17%;background:radial-gradient(ellipse at 50% 59%,rgb(var(--light)/.41),rgb(var(--light)/.12) 13%,transparent 42%),radial-gradient(ellipse at 50% 38%,#000 0%,#0009 23%,transparent 57%)}'
  document.head.append(sheet)
}
customElements.define(
  TAG,
  class extends AgentEye {
    static observedAttributes = ['state']
    connectedCallback() {
      const first = !this.el
      super.connectedCallback()
      if (!first) return
      this.acted = false
      this.running = false
      const agent = createAgent()
      this.setAgent(agent)
      agent.onChange((s) => {
        if (s === 'idle') this.running = false
        if (this.getAttribute('state') !== s) this.setAttribute('state', s)
        if (this.acted) playEyeCue(s)
        this.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { state: s, label: LABELS[s] } }))
      })
      this.setAttribute('role', 'button')
      this.tabIndex = 0
      if (!this.hasAttribute('aria-roledescription')) this.setAttribute('aria-roledescription', 'agent status')
      this.addEventListener('click', () => this.next())
      this.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          this.next()
        } else if (agent.state === 'listening' && e.key.length === 1) agent.key()
      })
      this.addEventListener('pointermove', (e) => {
        const b = this.getBoundingClientRect()
        this.tx = clamp(((e.clientX - b.left) / b.width) * 2 - 1, -1, 1)
        this.ty = clamp(1 - ((e.clientY - b.top) / b.height) * 2, -1, 1)
      })
      this.addEventListener('pointerleave', () => (this.tx = this.ty = 0))
      const asked = this.getAttribute('state')
      if (asked && asked !== 'idle' && STATES.includes(asked)) agent.set(asked)
      else this.setAttribute('state', agent.state)
    }
    attributeChangedCallback(name, was, value) {
      if (this.agent && value !== this.agent.state && STATES.includes(value)) this.agent.set(value)
    }
    // The nine states, in the order a tap steps through them.
    get states() {
      return [...STATES]
    }
    // Reading el.state gives the current one. Setting it moves the eye there without a sound
    // until somebody has touched the eye or run() has been called.
    get state() {
      return this.agent ? this.agent.state : this.getAttribute('state') || 'idle'
    }
    set state(s) {
      if (!STATES.includes(s)) return
      if (this.agent) this.agent.set(s)
      else this.setAttribute('state', s)
    }
    get label() {
      return LABELS[this.state]
    }
    // Step to the next state, as a tap does.
    next() {
      this.acted = true
      this.running = false
      this.agent.set(STATES[(STATES.indexOf(this.agent.state) + 1) % STATES.length])
    }
    // Play one made-up turn: listening, thinking, a tool, thinking, speaking, done, then idle.
    run() {
      this.acted = true
      this.running = true
      this.agent.runTurn()
    }
    // Stop a turn and go back to idle.
    stop() {
      this.running = false
      this.agent.set('idle')
    }
  },
)
