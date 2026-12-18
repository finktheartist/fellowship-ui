// Stamp each control into one file: its art, sounds and fonts, the shared core, then the scripts of its kit.
//   node tools/build.mjs          (run it after editing core.js or anything in src/, art/, sound/ or fonts/)
//   node tools/build.mjs --check  (exits 1 if any file is out of date, and changes nothing)
//   node tools/build.mjs bell eye (build only those)
// Every <name>/<name>.js is written whole by this script. Edit the sources, not those files.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const check = process.argv.includes('--check');
const text = (f) => readFileSync(join(root, f), 'utf8');
const has = (f) => existsSync(join(root, f));
const uri = (f) => `data:${TYPES[extname(f)]};base64,${readFileSync(join(root, f)).toString('base64')}`;

const FONT = { Cinzel: ['fonts/cinzel.woff2', 'normal'], Fell: ['fonts/fell.woff2', 'normal'] };
const CUT_NAMES = 'belfry damp hinges hasp tumblers iron hammer chain knock crystal snap drum harp hall frost shine mist leaf horn distant hoof1 hoof2 hoof3 rainfall torrent pool paddle row brass_pick dial_detent stone stone-b flint_spark flame_ignite washi_glide wax_peel wax_seat scratch tap slide key_latch'.split(' ');
// The recorded effects a script names. `only` narrows the search to the lines that belong to one control.
const cutsIn = (src) => CUT_NAMES.filter((n) => src.includes(`'${n}'`) || src.includes(`"${n}"`) || (n.startsWith('hoof') && src.includes(`'hoof'`)));

// ---- The sixteen mechanisms: twelve lit by the shared reflection pass, four with their own light.
const hardwareSrc = text('src/hardware/controls.js');
const hardwareTypes = new Function('HOSTED', 'return ' + hardwareSrc.match(/const types = (\{[\s\S]*?\n  \})\n/)[1])(true);
const LIT = ['ward', 'gallop', 'furnace', 'rally'];
const hardware = (kind) => {
  const lit = LIT.includes(kind), parts = hardwareTypes[kind][1].split(' ');
  return {
    kit: 'hardware', kind,
    files: [...(lit ? [] : ['src/courtyard.js', 'src/hardware/surface.js']), 'src/hardware/controls.js'],
    art: parts.flatMap((p) => [`parts/${p}.webp`, `light/${p}.webp`, ...(lit ? [] : [`surface/${p}.webp`])]).filter((f) => has('art/hardware/' + f)),
    cuts: cutsIn(hardwareSrc),
    fonts: { timer: ['Cinzel'], reveal: ['Fell'] }[kind] || [],
  };
};

// ---- The council and the river share one kit. The council carries nine spoken lines.
const oathsSrc = text('src/oaths/oaths.js');
const LINES = JSON.parse(text('sound/voices/lines.json'));
const oaths = (kind, art) => ({
  kit: 'oaths', kind, files: ['src/oaths/oaths.js'], art: art.split(' ').map((n) => n + '.webp'), cuts: cutsIn(oathsSrc), fonts: [],
  extra: kind === 'council'
    ? `const pledges=${JSON.stringify(LINES.map(([id, line, seconds]) => [id, line, 0, seconds]))}\nconst VOICES={\n${LINES.map(([id]) => ` '${id}':'${uri(`sound/voices/${id}.mp3`)}',`).join('\n')}\n}\n`
    : 'const pledges=[],VOICES={}\n',
});
// ---- The eye.
const eye = {
  kit: 'eye', kind: 'eye', files: ['src/eye/agent.js', 'src/eye/glass.js', 'src/eye/eye.js', 'src/eye/element.js'],
  art: ['iris.webp', 'sky.webp', ...'idle listening thinking tool speaking waiting done error asleep'.split(' ').map((n) => n + '.webp')],
  cuts: cutsIn(text('src/eye/element.js')), fonts: [],
};

// ---- The ring: a gold band drawn in WebGL 2, with three flat pictures for where that is missing.
const ring = {
  kit: 'ring', kind: 'ring', files: ['src/ring/gold.js', 'src/ring/sound.js', 'src/ring/ring.js'],
  art: ['sky.webp', 'inner.png', 'outer.png', 'cold.webp', 'fire.webp', 'cut.webp'],
  cuts: ['ring_wake', 'ring_kindle', 'ring_hollow', 'ring_seal'], fonts: ['Cinzel'],
};

// ---- The two doors: a few rendered pictures each, moved on a 2D canvas.
const door = (kind, art, cuts) => ({ kit: 'doors', kind, files: ['src/doors/kit.js', `src/doors/${kind}.js`], art: art.split(' ').map((n) => n + '.webp'), cuts: cuts.split(' '), fonts: [] });

// ---- The six encounters: painted plates lit through a relief mesh. Each needs two height maps.
const WONDER = {
  sword: ['bare reforged', 'a reforged', 'iron snap'], glass: ['b', 'b b', 'knock hasp brass_pick'], bread: ['c wrapper', 'c wrapper', 'leaf damp'],
  pool: ['d noon night', 'd d', 'pool hall row'], moth: ['e roost', 'e roost', 'leaf harp'], dam: ['f flood', 'f flood', 'chain damp'],
};
const studies = new Function(text('src/wonders/motifs.js') + ';return studies')();
const wonder = (kind, i) => {
  const [art, maps, extraCuts] = WONDER[kind];
  const own = new Set([...studies[i][6].map((n) => n[1]), ...extraCuts.split(' '), 'leaf', 'damp', 'crystal']);
  return {
    kit: 'wonders', kind, files: ['src/courtyard.js', 'src/wonders/motifs.js', 'src/wonders/light.js', 'src/wonders/objects.js', 'src/wonders/controls.js'],
    art: art.split(' ').map((n) => n + '.webp'), cuts: CUT_NAMES.filter((n) => own.has(n)), fonts: [],
    extra: `const heights={\n${[...new Set(maps.split(' '))].map((n) => ` '${n}':'${readFileSync(join(root, `art/wonders/heights/${n}.bin`)).toString('base64')}',`).join('\n')}\n}\n`,
  };
};

export const CONTROLS = {
  council: oaths('council', 'wood gloves atlas oathknob sword bow axe rod buckler dagger sling spear vowring'),
  eye,
  ring,
  gate: door('gate', 'portico moonstone starlit', 'stone slide wax_seat brass_pick'),
  door: door('door', 'hearth door', 'key_latch hinges damp stone-b'),
  river: oaths('river', 'valley longboat ash-oar'),
  ...Object.fromEntries('bell reveal type refresh timer music stereo rain send focus lock archive ward gallop furnace rally'.split(' ').map((k) => [k, hardware(k)])),
  ...Object.fromEntries(Object.keys(WONDER).map((k, i) => [k, wonder(k, i)])),
};
export const core = text('core.js').trim();

let SPEC = [], HELD = [];
try { const spec = await import('./spec.mjs'); SPEC = spec.ALL || []; HELD = spec.HELD || []; } catch {}
// A control that is held back from the published set has no art in a fresh clone, so it is skipped there.
export const NAMES = Object.keys(CONTROLS).filter((n) => !HELD.includes(n) || CONTROLS[n].art.every((f) => has(`art/${CONTROLS[n].kit}/${f}`)));

export function bundle(name) {
  const c = CONTROLS[name], spec = SPEC.find((s) => s.id === name);
  const head = spec ? `The Fellowship, ${spec.name}: <${spec.tag}>. ${spec.sub}` : `The Fellowship: <fellowship-${name}>`;
  return `/* ${head}
   One file, no dependencies. github.com/finktheartist/fellowship-ui (code MIT)
   SFX and voices by elevenlabs.io. Embedded audio is excluded from MIT. See SOUND-CREDITS.md.
   Built by tools/build.mjs from core.js, src/${c.kit}/ and art/${c.kit}/. Edit those, not this file. */
(()=>{
const TAG='fellowship-${name}',KIND='${c.kind}'
if(customElements.get(TAG))return
const ART={
${c.art.map((f) => ` '${f}':'${uri(`art/${c.kit}/${f}`)}',`).join('\n')}
}
const CUTS={
${c.cuts.map((n) => ` '${n}':'${uri(`sound/cuts/${n}.mp3`)}',`).join('\n')}
}
const FONTS={
${c.fonts.map((n) => ` ${n}:['${uri(FONT[n][0])}','${FONT[n][1]}'],`).join('\n')}
}
${c.extra || ''}// ---- core.js
${core}
${c.files.map((f) => `// ---- ${f}\n;${text(f).trim()}`).join('\n')}
})()
`;
}

// Built files are plain ASCII: every other character is written as a \uXXXX escape, so a file reads the
// same whatever charset the host page declares.
const ascii = (s) => s.replace(/[\u0080-￿]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

let stale = 0;
const put = (rel, next) => {
  next = ascii(next);
  const file = join(root, rel);
  let was = ''; try { was = readFileSync(file, 'utf8'); } catch {}
  if (next !== was) { stale++; if (!check) { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, next); } console.log(`${check ? 'stale' : 'wrote'} ${rel} (${Math.round(next.length / 1024)} KB)`); }
};
if (import.meta.url === `file://${process.argv[1]}`) {
  const only = process.argv.slice(2).filter((a) => !a.startsWith('-'));
  for (const n of only.length ? only : NAMES) put(`${n}/${n}.js`, bundle(n));
  // the skill carries its own copy of the core, so the folder works when it is installed on its own
  if (!only.length) put('skills/fellowship-ui/core.js', text('core.js'));
  if (check && stale) process.exit(1);
}
