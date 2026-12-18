// node tools/test.mjs [BASE]   drives every control's own page with real touch and key events at phone width,
// checks values, events, form data, form reset, reduced motion and sideways scroll, and exits 1 on a failure.
// Needs Node 22+, Chrome or Chromium (CHROME=... if it is somewhere unusual) and the repo being served:
// python3 -m http.server 8000 from the repo folder, then the default BASE works. Name controls to run only those:
//   node tools/test.mjs http://localhost:8000/ bell council
import { spawn } from 'node:child_process';
import { rmSync, mkdtempSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SPEC } from './spec.mjs';
const args = process.argv.slice(2);
const BASE = (args.find((a) => /^https?:/.test(a)) || 'http://localhost:8000/').replace(/\/?$/, '/');
const only = args.filter((a) => !/^https?:/.test(a));
const PORT = await new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const PROFILE = mkdtempSync(join(tmpdir(), 'fellowship-'));
const chrome = spawn(process.env.CHROME || 'chromium', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, '--no-first-run', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (Array.isArray(targets) && targets.length) break; } catch {} await sleep(200); }
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map(); let logs = [];
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split('\n')[0]); });
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result))); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) logs.push('EVAL ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setTouchEmulationEnabled', { enabled: true });
// count the events the element fires, so a check can ask whether change really reached the page
const NAMES = ['input', 'change', 'refresh', 'send', 'archive', 'restore', 'block', 'allow', 'rally', 'stand-down', 'confirm', 'reset-ring', 'ended', 'elapsed', 'separate', 'merge', 'close', 'open', 'recall', 'request-help', 'clear-queue'];
await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__n = {}; window.__d = {}; for (const t of ${JSON.stringify(NAMES)}) addEventListener(t, (e) => { if (e.target.id === 'el') { __n[t] = (__n[t] || 0) + 1; __d[t] = e.detail; } }, true);` });

const EL = `document.getElementById('el')`;
const size = (w) => send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 2, mobile: true });
const open = async (name, { still = false, width = 390 } = {}) => {
  await size(width);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: still ? 'reduce' : 'no-preference' }] });
  await send('Page.navigate', { url: BASE + name + '/' }); await sleep(2600);
};
// a point on the control: a selector inside it ('' for the element itself), and fractions of that part's box
const at = async (sel, fx = 0.5, fy = 0.5) => JSON.parse(await ev(`(() => { const h = ${EL}, e = ${JSON.stringify(sel)} ? (h.shadowRoot || h).querySelector(${JSON.stringify(sel)}) : h; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return JSON.stringify([b.left + b.width * ${fx}, b.top + b.height * ${fy}]); })()`));
const touch = (type, x, y) => send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const tap = async (sel, fx, fy) => { const [x, y] = await at(sel, fx, fy); await sleep(150); await touch('touchStart', x, y); await sleep(60); await touch('touchEnd', x, y); await sleep(450); };
const hold = async (sel, ms, fx, fy) => { const [x, y] = await at(sel, fx, fy); await sleep(150); await touch('touchStart', x, y); await sleep(ms); await touch('touchEnd', x, y); await sleep(450); };
const swipe = async (x0, y0, x1, y1) => { await touch('touchStart', x0, y0); for (let i = 1; i <= 10; i++) { await touch('touchMove', x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10); await sleep(30); } await touch('touchEnd', x1, y1); await sleep(450); };
const CODES = { ArrowRight: 39, ArrowLeft: 37, ArrowUp: 38, ArrowDown: 40, Home: 36, End: 35, ' ': 32, Enter: 13, Escape: 27 };
const keyDown = (k) => send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k === ' ' ? 'Space' : k, windowsVirtualKeyCode: CODES[k], ...(k === 'Enter' ? { text: '\r' } : k === ' ' ? { text: ' ' } : {}) });
const keyUp = (k) => send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k === ' ' ? 'Space' : k, windowsVirtualKeyCode: CODES[k] });
const key = async (k, heldFor = 0) => { await keyDown(k); if (heldFor) await sleep(heldFor); await keyUp(k); await sleep(400); };
const focus = (sel = 'button') => ev(`(() => { const h = ${EL}; ((${JSON.stringify(sel)} && (h.shadowRoot || h).querySelector(${JSON.stringify(sel)})) || h).focus(); })()`);
const value = () => ev(`String(${EL}.value ?? ${EL}.state)`);
const status = () => ev(`${EL}.status ?? ${EL}.getAttribute('aria-valuetext') ?? ${EL}.label ?? ''`);
const form = () => ev(`[...new FormData(document.querySelector('form'))].map(([k, v]) => k + '=' + v).join('&')`);
const fired = (t) => ev(`__n[${JSON.stringify(t)}] || 0`);
const attr = (sel, name) => ev(`(() => { const h = ${EL}; return (${JSON.stringify(sel)} ? (h.shadowRoot || h).querySelector(${JSON.stringify(sel)}) : h).getAttribute(${JSON.stringify(name)}); })()`);
const until = async (test, ms = 6000) => { for (let t = 0; t < ms; t += 250) { if (await test()) return true; await sleep(250); } return false; };
let fails = 0, passes = 0;
const check = (name, ok, got) => { if (ok) passes++; else fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${got !== undefined ? `  ->  ${got}` : ''}`); };

const DRIVE = {
  async council() {
    await tap('', 0.5, 0.5);
    check('council: a tap in the centre brings the first pledge', await until(async () => (await value()) === '1'), `${await value()}, ${await status()}`);
    check('council: it fires input and change once for that pledge', (await fired('change')) === 1 && (await fired('input')) === 1, `change x${await fired('change')}`);
    await ev(`${EL}.value = 4`); await sleep(300);
    check('council: el.value = 4 sets it and the words', (await value()) === '4' && /^4 of 9/.test(await status()), await status());
    await focus(''); await key('Home'); check('council: Home clears the table', await until(async () => (await value()) === '0', 3000), await value());
    check('council: el.lines lists nine offerings', (await ev(`${EL}.lines.length`)) === 9 && (await ev(`${EL}.lines[8][0]`)) === 'ring', await ev(`${EL}.lines.map((l) => l[0]).join(' ')`));
    await ev(`${EL}.play()`); const moved = await until(async () => Number(await value()) >= 2, 12000);
    check('council: el.play() runs the pledges in order', moved, await status());
    await ev(`${EL}.reset()`); await sleep(400);
  },
  async eye() {
    await tap('', 0.5, 0.5); check('eye: a tap steps to listening and fires change', (await value()) === 'listening' && (await fired('change')) >= 1, await value());
    await ev(`${EL}.state = 'error'`); await sleep(400);
    check('eye: el.state = "error" sets the state, the attribute and the label', (await value()) === 'error' && (await attr('', 'state')) === 'error' && /\S/.test(await ev(`${EL}.label`)), `${await attr('', 'state')}, "${await ev(`${EL}.label`)}"`);
    await ev(`${EL}.state = 'nonsense'`); await sleep(200); check('eye: an unknown state is ignored', (await value()) === 'error', await value());
    await ev(`${EL}.setAttribute('state', 'asleep')`); await sleep(300); check('eye: the state attribute drives it too', (await value()) === 'asleep', await value());
    await focus(''); await key(' '); check('eye: Space steps on, and wraps to idle after asleep', (await value()) === 'idle', await value());
    await ev(`${EL}.run()`); await sleep(500); const first = await value();
    check('eye: el.run() starts a turn at listening', first === 'listening', first);
    await ev(`${EL}.stop()`); await sleep(300); check('eye: el.stop() returns to idle', (await value()) === 'idle', await value());
    check('eye: el.states lists the nine', (await ev(`${EL}.states.join(' ')`)) === 'idle listening thinking tool speaking waiting done error asleep');
  },
  async ring() {
    await ev(`${EL}.value = 40`); await sleep(300);
    check('ring: el.value = 40 sets it, the number and aria-valuenow, with no event', (await value()) === '40' && (await attr('output', 'aria-valuenow')) === '40' && (await ev(`${EL}.querySelector('output span').textContent`)) === '40' && (await fired('input')) === 0 && (await fired('change')) === 0, `value ${await value()}, input x${await fired('input')}`);
    await focus(); await key('ArrowRight'); check('ring: Arrow Right adds 1 and fires input and change', (await value()) === '41' && (await fired('input')) === 1 && (await fired('change')) === 1, `value ${await value()}, change x${await fired('change')}`);
    await key('End'); check('ring: End closes it at 100', (await value()) === '100' && (await ev(`__d.change.value`)) === 100, await value());
    await key('Home'); check('ring: Home empties it', (await value()) === '0', await value());
    await ev(`${EL}.setAttribute('value', '25')`); await sleep(300); check('ring: the value attribute drives it too', (await value()) === '25', await value());
    const before = await fired('change'), [x0, y0] = await at('button', 0.5, 0.08), [x1, y1] = await at('button', 0.97, 0.5); await swipe(x0, y0, x1, y1);
    check('ring: dragging round to the right-hand side sets about half, and change fires on letting go', Number(await value()) > 38 && Number(await value()) < 62 && (await fired('change')) === before + 1, `value ${await value()}, change x${(await fired('change')) - before}`);
    await ev(`${EL}.setAttribute('duration', '0.6'); ${EL}.play()`); const closed = await until(async () => (await value()) === '100', 4000);
    check('ring: el.play() fills it from empty in the time the duration attribute gives, and fires change at 100', closed && (await ev(`__d.change.value`)) === 100, await value());
    await ev(`${EL}.removeAttribute('duration')`); await tap('button');
    check('ring: a tap replays it from empty', (await ev(`${EL}.playing`)) === true && Number(await value()) < 100, await value());
    await ev(`${EL}.value = 63`); await sleep(200);
    check('ring: setting the value stops a run', (await ev(`${EL}.playing`)) === false && (await value()) === '63', await value());
  },
  async gate() {
    await hold('button', 350); check('gate: a short hold does nothing', (await value()) === '0' && (await fired('open')) === 0, await value());
    await hold('button', 1500); check('gate: holding the star opens it and fires open, input and change', (await value()) === '1' && (await fired('open')) === 1 && (await fired('change')) === 1 && (await fired('input')) === 1 && (await attr('button', 'aria-pressed')) === 'true', `value ${await value()}, open x${await fired('open')}`);
    await tap('button'); check('gate: a press closes it and fires close', (await value()) === '0' && (await fired('close')) === 1 && (await attr('button', 'aria-label')) === 'Hold to open the gate', await value());
    await focus(); await key(' ', 1400); check('gate: holding Space opens it', (await value()) === '1' && (await fired('open')) === 2, await value());
    const before = await fired('change'); await ev(`${EL}.value = 0`); await sleep(300);
    check('gate: el.value = 0 closes it with no event', (await value()) === '0' && (await fired('change')) === before && (await attr('button', 'aria-pressed')) === 'false', await value());
    await ev(`${EL}.setAttribute('value', '1')`); await sleep(300); check('gate: the value attribute drives it too', (await value()) === '1', await value());
    await ev(`${EL}.value = 0`); await sleep(300);
  },
  async door() {
    await tap('button'); check('door: a tap rolls it shut and fires input and change', (await value()) === '0' && (await fired('change')) === 1 && (await fired('input')) === 1 && (await attr('button', 'aria-checked')) === 'false', `value ${await value()}, change x${await fired('change')}`);
    await focus(); await key(' '); check('door: Space rolls it back', (await value()) === '1' && (await ev(`__d.change.value`)) === 1, await value());
    const before = await fired('change'); await ev(`${EL}.value = 0`); await sleep(300);
    check('door: el.value = 0 sets it with no event', (await value()) === '0' && (await fired('change')) === before, await value());
    await ev(`${EL}.setAttribute('value', '1')`); await sleep(300); check('door: the value attribute drives it too', (await value()) === '1' && (await attr('button', 'aria-checked')) === 'true', await value());
  },
  async river() {
    await focus(''); await key('ArrowRight'); check('river: Arrow Right rows 5 upstream', (await value()) === '5' && (await fired('change')) === 1, await value());
    await key('End'); check('river: End goes to the far bank', (await value()) === '100', await value());
    await ev(`${EL}.value = 30`); await sleep(300); check('river: el.value = 30 sets it', (await value()) === '30' && /^30 percent/.test(await status()), await status());
  },
  async sword() {
    await tap('button'); check('sword: a tap joins the blade and fires merge', (await value()) === '1' && (await fired('merge')) === 1 && (await fired('change')) === 1, `value ${await value()}, merge x${await fired('merge')}`);
    await focus(); await key(' '); check('sword: Space separates it and fires separate', (await value()) === '0' && (await fired('separate')) === 1, await value());
    const [x0, y0] = await at('button', 0.2, 0.62), [x1, y1] = await at('button', 0.75, 0.38); await swipe(x0, y0, x1, y1);
    check('sword: sliding the hilt toward the tip joins it', (await value()) === '1', await value());
  },
  async glass() {
    await tap('button'); check('glass: a tap opens it and puts "day" on <html>', (await value()) === '1' && (await ev(`document.documentElement.classList.contains('day')`)) === true && (await attr('button', 'aria-checked')) === 'true', await value());
    await focus(); await key('ArrowDown'); check('glass: Arrow Down seals it and takes "day" off', (await value()) === '0' && (await ev(`document.documentElement.classList.contains('day')`)) === false && (await fired('close')) === 1, await value());
  },
  async bread() {
    await tap('button:nth-of-type(2)'); check('bread: tapping the second square serves it', (await value()) === '1' && (await ev(`__d.change.portions`)) === 2 && (await attr('button:nth-of-type(2)', 'aria-pressed')) === 'true', `value ${await value()}, portions ${await ev(`__d.change.portions`)}`);
    await tap('button:nth-of-type(4)'); check('bread: a second square makes two', (await value()) === '2' && (await ev(`__d.change.portions`)) === 10, `portions ${await ev(`__d.change.portions`)}`);
    await focus('button:nth-of-type(2)'); await key('Enter'); check('bread: Enter on a served square puts it back', (await value()) === '1', await value());
  },
  async pool() {
    await focus(); await key('ArrowRight'); check('pool: Arrow Right adds 5', (await value()) === '55' && (await fired('change')) === 1, await value());
    await key('Home'); check('pool: Home is all night', (await value()) === '0' && (await attr('button', 'aria-valuenow')) === '0', await value());
    const [x0, y] = await at('button', 0.25, 0.5), [x1] = await at('button', 0.8, 0.5); await swipe(x0, y, x1, y);
    check('pool: dragging right brings daylight', Number(await value()) > 60, await value());
  },
  async moth() {
    await hold('button', 250); check('moth: a short hold sends nothing', (await value()) === '0' && (await fired('request-help')) === 0, await value());
    await hold('button', 1000); check('moth: a full hold sends it and fires request-help', (await value()) === '1' && (await fired('request-help')) === 1, `value ${await value()}`);
    await tap('button'); check('moth: a tap recalls it', (await value()) === '0' && (await fired('recall')) === 1, await value());
    await focus(); await key(' ', 1000); check('moth: holding Space sends it too', (await value()) === '1', await value());
  },
  async dam() {
    check('dam: it starts with five waiting', /5 waiting/.test(await ev(`${EL}.querySelector('[role=status]').textContent`)), await ev(`${EL}.querySelector('[role=status]').textContent`));
    await focus(); await key(' ', 300); check('dam: a short hold clears nothing', (await value()) === '0', await value());
    await key(' ', 1000); check('dam: a full hold breaks it and fires clear-queue', (await value()) === '1' && (await fired('clear-queue')) === 1 && (await ev(`__d['clear-queue'].pending`)) === 0, `value ${await value()}, pending ${await ev(`__d['clear-queue'].pending`)}`);
    await tap('.undo'); check('dam: Undo brings the five back', (await value()) === '0' && (await fired('restore')) === 1 && (await ev(`__d.restore.queue.length`)) === 5, `queue ${await ev(`__d.restore.queue.join(' ')`)}`);
    const [x, y0] = await at('button', 0.5, 0.2), [, y1] = await at('button', 0.5, -0.25); await swipe(x, y0, x, y1);
    check('dam: pulling the ring up and letting go breaks it', (await value()) === '1', await value());
  },
  async bell() {
    await tap('button'); check('bell: a tap damps it', (await value()) === '0' && (await status()) === 'Muted' && (await form()) === 'bell=0' && (await fired('change')) === 1, await form());
    await focus(); await key(' '); check('bell: Space rings it again', (await value()) === '1' && (await attr('button', 'aria-checked')) === 'true', await status());
  },
  async reveal() {
    const [x, y] = await at('button'); await touch('touchStart', x, y); await sleep(700); const held = await value(), words = await status(); await touch('touchEnd', x, y); await sleep(500);
    check('reveal: holding lifts the shutter and shows the message', held === '1' && words === 'Northmere', `${held}, "${words}"`);
    check('reveal: letting go shuts it', (await value()) === '0' && (await status()) === 'Hold to read', await status());
    await ev(`${EL}.setAttribute('message', 'Third door')`); await focus(); await keyDown(' '); await sleep(500); const shown = await status(); await keyUp(' '); await sleep(400);
    check('reveal: the message attribute sets the text, and Space holds it open', shown === 'Third door', shown);
  },
  async type() {
    await tap('button:nth-of-type(3)'); check('type: tapping the third key chooses 125%', (await value()) === '2' && (await status()) === '125%' && (await form()) === 'type=2', await form());
    await key('ArrowLeft'); check('type: Arrow Left moves back to 100%', (await value()) === '1' && (await attr('button:nth-of-type(2)', 'aria-pressed')) === 'true', await status());
  },
  async refresh() {
    await tap('button'); check('refresh: a tap fires refresh and shows it busy', (await fired('refresh')) === 1 && /Refreshing/.test(await status()), await status());
    check('refresh: it settles and counts', await until(async () => (await status()) === 'Refreshed ×1', 5000), await status());
    const [x, y0] = await at('button', 0.5, 0.62), [, y1] = await at('button', 0.5, 1.15); await swipe(x, y0, x, y1);
    check('refresh: pulling the ring down and letting go fires it again', await until(async () => (await fired('refresh')) === 2, 3000), `refresh x${await fired('refresh')}`);
  },
  async timer() {
    await focus(); await key('ArrowRight'); check('timer: Arrow Right adds five minutes', (await value()) === '6' && (await status()) === '30 min' && (await form()) === 'timer=6', await status());
    await key(' '); await sleep(1300); const running = await status();
    check('timer: Space starts the countdown', /^29:5\d$/.test(running), running);
    await key(' '); const paused = await status(); await sleep(1300);
    check('timer: Space again pauses it', (await status()) === paused, `${paused} -> ${await status()}`);
    await key('Home'); check('timer: Home clears it', (await value()) === '0' && (await status()) === 'Off', await status());
  },
  async music() {
    await focus(); await key('ArrowRight'); check('music: Arrow Right moves one second', (await value()) === '13' && (await form()) === 'music=13', await status());
    await ev(`${EL}.value = 5`); await sleep(200); await key(' ');
    check('music: Space plays and the playhead moves', await until(async () => Number(await value()) >= 7, 5000), await status());
    await key(' '); const at0 = await value(); await sleep(1300); check('music: Space pauses it', (await value()) === at0, await status());
    await ev(`${EL}.value = 29`); await key(' ');
    check('music: it stops at the end and fires ended', await until(async () => (await fired('ended')) === 1, 5000), `${await status()}, ended x${await fired('ended')}`);
  },
  async stereo() {
    const [x0, y] = await at('button', 0.5, 0.5), [x1] = await at('button', 0.9, 0.5); await swipe(x0, y, x1, y);
    check('stereo: sliding the clasp right pans right', Number(await value()) > 28 && /^R /.test(await status()), await status());
    await focus(); await key('Home'); check('stereo: Home is hard left', (await value()) === '0' && (await status()) === 'L 100%', await status());
    await ev(`${EL}.value = 20`); await sleep(200); check('stereo: el.value = 20 is the centre', (await status()) === 'Center', await status());
  },
  async rain() {
    await focus(); await key('End'); check('rain: End opens the gate fully', (await value()) === '100' && (await form()) === 'rain=100', await status());
    await key('Home'); check('rain: Home closes it', (await value()) === '0' && (await status()) === 'Off', await status());
    const [x, y0] = await at('button', 0.5, 0.75), [, y1] = await at('button', 0.5, 0.2); await swipe(x, y0, x, y1);
    check('rain: dragging the gate up raises the level', Number(await value()) > 30, await status());
  },
  async send() {
    await tap('button', 0.14, 0.5); check('send: pressing the arrow fires send at once', (await fired('send')) === 1 && (await status()) === 'Sending…', await status());
    check('send: the value becomes 1 when the fourth beacon is lit', await until(async () => (await value()) === '1' && (await status()) === 'Sent', 5000) && (await form()) === 'send=1', await form());
    await focus(); await key('Enter'); check('send: pressing again sends again', (await fired('send')) === 2 && (await value()) === '0', `send x${await fired('send')}`);
  },
  async focus() {
    await tap('button'); check('focus: a tap switches it on', (await value()) === '1' && /^Quiet/.test(await status()) && (await ev(`Fellowship.quiet`)) === true, `${await status()}, Fellowship.quiet ${await ev(`Fellowship.quiet`)}`);
    await focus(); await key(' '); check('focus: Space switches it off', (await value()) === '0' && (await ev(`Fellowship.quiet`)) === false && (await attr('button', 'aria-checked')) === 'false', await status());
    const [x0, y] = await at('button', 0.2, 0.5), [x1] = await at('button', 0.85, 0.5); await swipe(x0, y, x1, y);
    check('focus: sliding the moon right switches it on', (await value()) === '1', await status());
  },
  async lock() {
    await tap('button'); check('lock: a tap unlocks it', (await value()) === '1' && (await status()) === 'Unlocked' && (await attr('button', 'aria-checked')) === 'false', await status());
    await focus(); await key(' '); check('lock: Space locks it', (await value()) === '0' && (await attr('button', 'aria-checked')) === 'true' && (await form()) === 'lock=0', await status());
  },
  async archive() {
    const [x0, y] = await at('button', 0.18, 0.5), [x1] = await at('button', 0.88, 0.5); await swipe(x0, y, x1, y);
    check('archive: dragging the boat right archives and offers Undo', (await value()) === '1' && (await fired('archive')) === 1 && (await status()) === 'Undo', await status());
    await tap('button'); check('archive: a tap undoes it and fires restore', (await value()) === '0' && (await fired('restore')) === 1, await status());
    await focus(); await key(' '); check('archive: after five seconds the status reads Archived', await until(async () => (await status()) === 'Archived', 7000), await status());
  },
  async ward() {
    await tap('button'); check('ward: a press blocks the crossing and fires block', (await value()) === '1' && (await fired('block')) === 1 && (await status()) === 'Blocked', await status());
    await focus(); await key('Enter'); check('ward: Enter opens it and fires allow', (await value()) === '0' && (await fired('allow')) === 1, await status());
  },
  async gallop() {
    await focus(); await key('ArrowRight'); check('gallop: Arrow Right is 1.25×', (await value()) === '3' && (await status()) === '1.25×' && (await form()) === 'gallop=3', await status());
    await key('End'); check('gallop: End is 2×', (await value()) === '6' && (await status()) === '2.0×', await status());
    const [x0, y] = await at('button', 0.85, 0.82), [x1] = await at('button', 0.1, 0.82); await swipe(x0, y, x1, y);
    check('gallop: dragging along the rail slows it', Number(await value()) < 3, await status());
  },
  async furnace() {
    await hold('button', 350); check('furnace: a short hold does nothing', (await value()) === '0' && (await fired('confirm')) === 0, await status());
    await hold('button', 1200); check('furnace: a full hold drops it and fires confirm', await until(async () => (await fired('confirm')) === 1 && (await value()) === '1', 5000), `${await status()}, confirm x${await fired('confirm')}`);
    await until(async () => (await status()) === 'Tap to reset', 5000);
    await tap('button'); check('furnace: a tap afterwards resets it', await until(async () => (await value()) === '0' && (await fired('reset-ring')) === 1, 3000), await status());
    await focus(); await keyDown(' '); await sleep(300); await keyDown('Escape'); await keyUp('Escape'); await sleep(900); await keyUp(' '); await sleep(400);
    check('furnace: Escape while holding cancels', (await value()) === '0' && (await fired('confirm')) === 1, await status());
  },
  async rally() {
    await tap('button'); check('rally: a press raises the shields and fires rally', (await value()) === '1' && (await fired('rally')) === 1 && (await status()) === 'Shields up', await status());
    await focus(); await key(' '); check('rally: Space lowers them and fires stand-down', (await value()) === '0' && (await fired('stand-down')) === 1, await status());
  },
};

for (const c of SPEC) {
  const name = c.id;
  if (only.length && !only.includes(name)) continue;
  logs = []; await open(name);
  const inForm = c.kit === 'mechanism';
  check(`${name}: <${c.tag}> is defined and starts at its default`, (await ev(`!!customElements.get('${c.tag}')`)) && (await value()) === c.start, `value ${JSON.stringify(await value())}`);
  check(`${name}: a named one ${inForm ? 'is in' : 'stays out of'} its form's data`, (await form()) === (inForm ? `${name}=${c.start}` : ''), (await form()) || '(empty)');
  if (c.kit === 'encounter') { // these focus themselves in code when pressed, which must not draw the keyboard ring for a finger or a mouse
    const ring = () => ev(`getComputedStyle(document.activeElement).outlineStyle + ' on ' + document.activeElement.tagName.toLowerCase()`);
    await tap('button'); const pressed = await ring(); await key(' '); const keyed = await ring();
    check(`${name}: a press draws no focus ring, and a key brings it back`, pressed === 'none on button' && keyed === 'solid on button', `${pressed}, then ${keyed}`);
    logs = []; await open(name);
  }
  await DRIVE[name]();
  if (inForm) { await ev(`document.querySelector('form').reset()`); await sleep(500); check(`${name}: a form reset returns it to the default`, (await value()) === c.start, JSON.stringify(await value())); }
  const wide = await ev(`document.documentElement.scrollWidth - innerWidth`);
  check(`${name}: no sideways scroll at 390`, wide <= 0, `${wide}px`);
  check(`${name}: no script errors`, logs.length === 0, logs.join(' | ') || undefined);
  // narrow, with reduced motion, and in an embed: it must still load, fit and hold a value
  logs = []; await size(320); await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await send('Page.navigate', { url: BASE + name + '/?embed=1' }); await sleep(2400);
  const box = JSON.parse(await ev(`JSON.stringify([${EL}.getBoundingClientRect().width, document.documentElement.scrollWidth - innerWidth, getComputedStyle(document.querySelector('h1')).display])`));
  check(`${name}: reduced motion at 320 with ?embed=1 loads, fits and has its value`, (await value()) === c.start && box[0] <= 320 && box[1] <= 0 && box[2] === 'none' && logs.length === 0, `${Math.round(box[0])}px wide${logs.length ? ' ' + logs.join(' | ') : ''}`);
}

// Every control on one page: they must share one sound switch, and the Silent Watch must reach the Playhead.
if (!only.length) {
  logs = []; await size(1280); await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await send('Page.navigate', { url: BASE + 'gallery/?all' }); await sleep(9000);
  const missing = await ev(`ITEMS.filter((it) => !customElements.get(it.tag)).map((it) => it.id).join(' ')`);
  check(`gallery: all ${SPEC.length} controls are defined on one page`, missing === '', missing || undefined);
  const Q = (tag) => `document.querySelector('${tag}')`;
  await ev(`${Q('fellowship-music')}.shadowRoot.querySelector('button').focus()`); await key(' '); await sleep(900);
  const playing = await ev(`${Q('fellowship-music')}.status`);
  await ev(`${Q('fellowship-focus')}.shadowRoot.querySelector('button').focus()`); await key(' '); await sleep(700);
  const quieted = await ev(`${Q('fellowship-music')}.status`);
  check('gallery: switching the Silent Watch on pauses a playing Playhead in another file', /^Ⅱ/.test(playing) && /^▶/.test(quieted) && (await ev(`Fellowship.quiet`)) === true, `${playing} -> ${quieted}`);
  await key(' ');
  await ev(`document.querySelector('[data-sound]').click()`); await sleep(200);
  check('gallery: the Sound button sets Fellowship.muted for every file', (await ev(`Fellowship.muted`)) === true && (await ev(`document.querySelector('[data-sound]').textContent`)) === 'Sound off');
  await ev(`document.querySelector('[data-sound]').click()`);
  await ev(`document.querySelector('#bell [data-copy=cmd]').click()`); await sleep(300);
  check('gallery: Copy install answers', /clipboard|Could not copy/.test(await ev(`document.querySelector('#bell .said').textContent`)), await ev(`document.querySelector('#bell .said').textContent`));
  check('gallery: no sideways scroll and no script errors', (await ev(`document.documentElement.scrollWidth - innerWidth`)) <= 0 && logs.length === 0, logs.join(' | ') || undefined);
}
console.log(fails ? `\n${fails} of ${fails + passes} failed` : `\nall ${passes} passed`);
ws.close(); chrome.kill(); await sleep(300); rmSync(PROFILE, { recursive: true, force: true });
process.exit(fails ? 1 : 0);
