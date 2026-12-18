// Write every folder's README.md and index.html, gallery/items.js, registry.json and llms.txt from tools/spec.mjs.
//   node tools/docs.mjs          (run it after editing tools/spec.mjs, and after a build changes a file's size)
//   node tools/docs.mjs --check  (exits 1 if anything is out of date, and changes nothing)
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPEC, KITS, REPO, SITE, AUTHOR, COMMON_LIMITS, STILL } from './spec.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), check = process.argv.includes('--check');
let stale = 0;
const put = (rel, next) => {
  let was = ''; try { was = readFileSync(join(root, rel), 'utf8'); } catch {}
  if (next !== was) { stale++; if (!check) writeFileSync(join(root, rel), next); console.log(`${check ? 'stale' : 'wrote'} ${rel}`); }
};
// File sizes are quoted to the nearest 0.1 MB, so a rebuild that moves a few bytes does not make the docs stale.
const mb = (id) => (statSync(join(root, id, id + '.js')).size / 1048576).toFixed(1);
const table = (head, rows) => `| ${head.join(' | ')} |\n|${head.map(() => '---').join('|')}|\n` + rows.map((r) => `| ${r.join(' | ')} |`).join('\n');
const WORDS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one twenty-two twenty-three twenty-four twenty-five twenty-six twenty-seven twenty-eight'.split(' ');
const COUNT = WORDS[SPEC.length], Count = COUNT[0].toUpperCase() + COUNT.slice(1);
const plain = (s) => s.replace(/\*\*/g, '').replace(/`/g, '');
const width = (c) => c.width || KITS[c.kit].width, shape = (c) => c.shape || KITS[c.kit].shape;
const prop = (c) => c.prop || 'value';

// The same few facts, worked out per control so the spec does not have to repeat them.
const roleLine = (c) => c.role === 'slider' ? 'Its button has `role="slider"`.' : c.role === 'switch' ? 'Its button has `role="switch"`.' : '';
const keys = (c) => c.keysNote || c.keys || (c.role === 'slider' ? 'Arrows move one step, Home and End go to the ends.' : 'Space or Enter works it.');
const docsLine = (c) => c.docs || `then use <${c.tag}${c.demoAttrs || ''}></${c.tag}>. Read el.value (${plain(c.value)}) and listen for ${c.event ? c.event + ', or for ' : ''}change. It works in a form with a name.`;
const useJs = (c) => c.js || `const el = document.querySelector('${c.tag}');\nel.addEventListener('change', () => console.log(el.value, el.status));`;
const notes = (c) => c.kit === 'mechanism'
  ? [`**The value is a number:** ${c.value}. Set \`el.value\` or the \`value\` attribute to change it without a sound.`, `**Keys.** ${keys(c)} ${roleLine(c)}`.trim(), ...(c.extraNotes || []), ...KITS.mechanism.notes]
  : c.kit === 'encounter'
    ? [`**The value is a number:** ${c.value}. Set \`el.value\` or the \`value\` attribute to change it.`, `**Keys.** ${c.keys}`, ...(c.events ? [`**Events.** \`input\` and \`change\` bubble, with \`detail.kind\` and \`detail.value\`. ${c.events}`] : ['**Events.** `input` fires while it moves and `change` when it settles; both bubble, with `detail.kind` and `detail.value`.']), ...KITS.encounter.notes]
    : c.notes;
const attrs = (c) => c.attrs || (c.kit === 'scene' ? [] : [['`value`', 'the value it starts at', `\`${c.start}\``], ...(c.kit === 'mechanism' ? [['`name`', 'the name it is sent under in a form', 'none'], ['`disabled`', 'greys it out and stops it', 'off']] : [])]);
const allAttrs = (c) => c.kit === 'mechanism' && c.attrs ? [...c.attrs, ['`value`', 'the value it starts at', `\`${c.start}\``], ['`name`', 'the name it is sent under in a form', 'none'], ['`disabled`', 'greys it out and stops it', 'off']] : attrs(c);
const limits = (c) => [...c.limits, ...(KITS[c.kit].limits || []), ...COMMON_LIMITS];

const EVENTS = ['input', 'change', 'refresh', 'send', 'archive', 'restore', 'block', 'allow', 'rally', 'stand-down', 'confirm', 'reset-ring', 'ended', 'elapsed', 'separate', 'merge', 'close', 'open', 'recall', 'request-help', 'clear-queue'];

for (const c of SPEC) {
  // ---- the folder's README
  put(`${c.id}/README.md`, `# ${c.name}

${c.intro.join('\n\n')}

One of ${COUNT} files in this repo. Same idea in each (an ordinary control built as a prop from a fantasy film), different control.

## Run it

\`\`\`sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/${c.id}/
\`\`\`

\`?embed=1\` hides the heading, the hint and the readout.

## Sound

It makes sound, and only after a tap or a key press. Set \`window.Fellowship.muted = true\` to silence every control from this set on the page, and back to \`false\` to restore them. ${c.id === 'council' ? 'The nine spoken lines were made with ElevenLabs stock voices. ' : ''}The recorded effects and voices are not covered by the MIT licence. See [sound credits](../SOUND-CREDITS.md).

## Use it

\`${c.id}.js\` is the whole control: one file of about ${mb(c.id)} MB with its artwork and sounds inside it, and no dependencies.

\`\`\`html
<script src="${c.id}.js"></script>
<${c.tag}${c.demoAttrs || ''}></${c.tag}>
\`\`\`

\`\`\`js
${useJs(c)}
\`\`\`

${allAttrs(c).length ? table(['attribute', 'what it sets', 'default'], allAttrs(c)) + '\n\n' : ''}${notes(c).map((n) => `- ${n}`).join('\n')}
- **Size.** It fills the width it is given, up to ${width(c)} pixels, and keeps its shape.

## What happens

${table(['you', 'it'], c.happens)}

${STILL}

## Limits

${limits(c).map((l) => `- ${l}`).join('\n')}
`);

  // ---- the folder's demo page
  const buttons = (c.buttons || []).map(([label, js]) => `<button type="button" class="act" onclick="${js.replace(/"/g, '&quot;')}">${label}</button>`).join(' ');
  put(`${c.id}/index.html`, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The Fellowship: ${c.name}</title>
<link rel="stylesheet" href="../gallery/page.css">
</head>
<body class="one">
<main style="--wide:${width(c)}px">
  <h1>${c.name}</h1>
  <p class="sub">${c.sub} <code>&lt;${c.tag}&gt;</code></p>
  <form>
    <${c.tag} id="el" name="${c.id}"${c.demoAttrs || ''}></${c.tag}>
  </form>
  <p class="said" aria-live="polite"></p>
  <p class="hint">${c.hint}</p>
  ${buttons ? `<p class="hint acts">${buttons}</p>\n  ` : ''}<p class="hint"><button type="button" class="act" data-sound aria-pressed="true">Sound on</button></p>
  <p class="hint back"><a href="../gallery/">All ${COUNT}</a> · <a href="https://github.com/${REPO}/blob/main/${c.id}/README.md">Docs</a></p>
</main>
<script src="${c.id}.js"></script>
<script src="../gallery/sound.js"></script>
<script>
// This page's own wiring. The control is all in ${c.id}.js.
// ?embed=1 hides the heading, the hint and the readout.
const el = document.getElementById('el'), said = document.querySelector('.said');
if (new URLSearchParams(location.search).get('embed') === '1') document.documentElement.classList.add('embed');
const words = () => ${c.kit === 'mechanism' ? 'el.status' : c.id === 'eye' ? 'el.label' : c.id === 'council' ? "(el.value ? el.lines[el.value - 1][1] : 'No pledges yet')" : c.kit === 'scene' ? "el.getAttribute('aria-valuetext')" : "''"};
const say = (why) => { said.textContent = ''; const b = document.createElement('b'); b.textContent = why; said.append(b, ' \\u00a0${prop(c)}: ' + el.${prop(c)} + (words() ? ' \\u00a0\\u00b7\\u00a0 ' + words() : '')); };
for (const type of ${JSON.stringify(EVENTS)}) el.addEventListener(type, () => say(type));
${c.kit === 'mechanism' ? "el.addEventListener('readout', () => say(said.firstChild?.textContent || 'ready'));" : c.kit === 'scene' && c.id !== 'eye' ? "el.addEventListener('statechange', () => say(said.firstChild?.textContent || 'ready'));" : ''}
document.querySelector('form').addEventListener('submit', (e) => e.preventDefault());
say('ready');
</script>
</body>
</html>
`);
}

// ---- gallery/items.js: what the gallery page shows and what its "Copy a prompt" button says about each control
put('gallery/items.js', `// Written by tools/docs.mjs from tools/spec.mjs. Edit the spec, not this file.
const REPO = ${JSON.stringify(REPO)};
const GROUPS = ${JSON.stringify(Object.entries(KITS).map(([kit, k]) => ({ kit, title: k.title, line: k.line })).filter((g) => SPEC.some((c) => c.kit === g.kit)), null, 1)};
const ITEMS = ${JSON.stringify(SPEC.map((c) => ({
    id: c.id, kit: c.kit, name: c.name, tag: c.tag, sub: c.sub, html: `<${c.tag} name="${c.id}"${c.demoAttrs || ''}></${c.tag}>`, hint: c.hint, prop: prop(c),
    words: c.kit === 'mechanism' ? 'status' : c.id === 'eye' ? 'label' : c.id === 'council' ? 'line' : c.kit === 'scene' ? 'aria' : '', buttons: c.buttons || [],
    shape: shape(c), width: width(c), mb: mb(c.id), wire: [docsLine(c).replace(/^then use /, 'Use '), ...notes(c).slice(0, c.kit === 'scene' ? 3 : 2).map(plain)],
  })), null, 1)};
`);

// ---- registry.json, for `npx shadcn add finktheartist/fellowship-ui/NAME`
put('registry.json', JSON.stringify({
  $schema: 'https://ui.shadcn.com/schema/registry.json', name: 'fellowship-ui', homepage: SITE,
  items: SPEC.map((c) => ({
    name: c.id, type: 'registry:file', title: `The Fellowship: ${c.name}`,
    description: `${c.desc} One file of about ${mb(c.id)} MB with its artwork and sounds inside it, no dependencies, defines <${c.tag}>.`,
    author: AUTHOR, categories: c.categories,
    files: [{ path: `${c.id}/${c.id}.js`, type: 'registry:file', target: `~/public/fellowship-ui/${c.id}.js` }],
    docs: `${c.name} is a plain script that registers a custom element. Load /fellowship-ui/${c.id}.js with a script tag (not a module), ${docsLine(c)} More: ${SITE}`,
  })),
}, null, 2) + '\n');

// ---- llms.txt
const sizes = SPEC.map((c) => Number(mb(c.id)));
put('llms.txt', `# The Fellowship

> ${Count} ordinary UI controls built as props from a fantasy film: a notifications switch that is a brass bell, a hold-to-confirm button that drops a gold band into a pit of fire, a nine-step stepper where nine people around a table each lay down an offering and say a line. Each is one plain script that registers a custom element, with its artwork and sounds inside it: no dependencies, no build step, no other files to fetch. Code is MIT licensed. An unofficial study inspired by fantasy films, not affiliated with or endorsed by any rights holder.

Live gallery: ${SITE}
Source: https://github.com/${REPO}

## Drop-in controls

Each is one plain script that registers a custom element. Load it with a script tag, not as a module. Do not rewrite or split the file: the rendered parts, paintings and recorded sounds are inside it as data, which is why the files are ${Math.min(...sizes)} to ${Math.max(...sizes)} MB each. Load only the ones a page uses, and add the script when the control is about to be shown.

${SPEC.map((c) => `- [${c.name}](${SITE}/${c.id}/${c.id}.js): ${c.desc} \`<${c.tag}>\`: ${docsLine(c).replace(/^then use /, 'Use ')} [Docs](https://github.com/${REPO}/blob/main/${c.id}/README.md)`).join('\n')}

Install any one with the shadcn CLI: \`npx shadcn add ${REPO}/NAME\`, where NAME is ${SPEC.map((c) => c.id).join(', ')}. The file lands in \`public/fellowship-ui/\`.

They are made for a dark page (#0f1113). Each fills the width it is given up to its own limit (340 pixels for the mechanisms, 560 for the encounters) and keeps its shape. The sixteen mechanisms are form-associated: give one a name and its number is sent with its form. All of them make sound, only after a tap or a key press; \`window.Fellowship.muted = true\` silences every one on the page. Everything settles straight to its end state for prefers-reduced-motion.

## The skill

- [fellowship-ui skill](${SITE}/skills/fellowship-ui/SKILL.md): the workflow and rules these were made by. Install with \`npx skills add ${REPO}\`.
- [core.js](${SITE}/skills/fellowship-ui/core.js): the shared core (the page-wide sound switch, the shared audio context, the art lookup and the sample player).
- [starter.html](${SITE}/skills/fellowship-ui/starter.html): the smallest whole example.
- [look.mjs](${SITE}/skills/fellowship-ui/look.mjs): photographs a control in each of its states and saves the frames side by side.

## How the art was made

- [making-of/README.md](${SITE}/making-of/README.md): how the mechanisms were modelled and lit, how the paintings were generated and given depth, and where the sounds came from.
- [making-of/prompts.md](${SITE}/making-of/prompts.md): every image prompt, in order.
`);
if (check && stale) process.exit(1);
