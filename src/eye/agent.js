// A stand-in agent: the state the eye follows, plus the signals a real agent would send.
// In a real product these come from the app: mic level while listening, speech level while speaking,
// one event per tool call, one per streamed chunk. Here they are simulated so the eye works anywhere.

const STATES = ['idle', 'listening', 'thinking', 'tool', 'speaking', 'waiting', 'done', 'error', 'asleep'];

const LABELS = {
  idle: 'Idle',
  listening: 'Listening',
  thinking: 'Thinking',
  tool: 'Using a tool',
  speaking: 'Speaking',
  waiting: 'Waiting on you',
  done: 'Done',
  error: 'Error',
  asleep: 'Asleep',
};

// smooth value noise, for a voice that sounds like words
const h = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const noise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h(i) * (1 - u) + h(i + 1) * u; };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function createAgent() {
  let state = 'idle', since = performance.now();
  const events = [];             // { type, at, seed }
  let nextTool = 0, nextToken = 0, doneTimer = 0, seq = null, lastKey = -1e9;
  const subs = new Set();

  function emit(type, at = performance.now()) { events.push({ type, at, seed: Math.random() }); }

  function set(s, { keepSequence = false } = {}) {
    if (!keepSequence && seq) { clearTimeout(seq); seq = null; }
    clearTimeout(doneTimer);
    state = s; since = performance.now();
    if (s === 'done') { emit('done'); doneTimer = setTimeout(() => set('idle', { keepSequence: true }), 1900); }
    if (s === 'error') emit('error');
    if (s === 'tool') nextTool = since + 250;
    subs.forEach((f) => f(state));
  }

  // a believable turn: you talk, it thinks, calls a couple of tools, thinks again, answers
  function runTurn({ skipListening = false, speakMs = 4200 } = {}) {
    const steps = [['listening', 3200], ['thinking', 2300], ['tool', 2600], ['thinking', 1300], ['speaking', speakMs], ['done', 0]];
    if (skipListening) steps.shift();
    let i = 0;
    const next = () => {
      const [s, ms] = steps[i++];
      set(s, { keepSequence: true });
      if (ms) seq = setTimeout(next, ms); else seq = null;
    };
    if (seq) clearTimeout(seq);
    next();
  }

  // voice level 0..1: words (gated noise) made of syllables (fast noise)
  function voice(now) {
    if (state !== 'listening' && state !== 'speaking') return 0;
    if (state === 'listening' && now - lastKey < 4000) return 0.95 * Math.exp(-(now - lastKey) / 220);   // typing: each key is a puff
    const t = now / 1000, k = state === 'speaking' ? 1.3 : 1;
    const words = sstep(0.38, 0.62, noise(t * 2.4 * k + 11));
    const syll = 0.35 + 0.65 * noise(t * 9 * k + 3);
    return words * syll;
  }

  // called once per frame by the eye; makes the tool and token events
  function tick(now) {
    if (state === 'tool' && now >= nextTool) { emit('tool', now); nextTool = now + 480 + Math.random() * 850; }
    if (state === 'speaking' && now >= nextToken) { emit('token', now); nextToken = now + 70 + Math.random() * 110; }
    while (events.length && now - events[0].at > 4000) events.shift();
  }

  return {
    get state() { return state; },
    key() { lastKey = performance.now(); },
    get since() { return since; },
    events, set, runTurn, voice, tick,
    onChange(f) { subs.add(f); },
    // for checks: put the agent in a state as if it had been there for `ms`
    force(s, ms = 1500) { set(s); since -= ms; },
  };
}
