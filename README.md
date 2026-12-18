# The Fellowship

Twenty-seven ordinary UI controls, each built as a prop from a fantasy film. The notifications switch is a brass bell with a felt damper. The volume slider is a sluice gate. Hold to confirm drops a gold band into a pit of fire. The nine-step stepper is nine people around a table, and each one lays down an offering and says a line. Under every prop is a real control, so they work with a keyboard.

Each one is a single file that defines a custom element, with its artwork and sound inside it, so there is nothing else to fetch. No dependencies, no build step for you. The code is MIT licensed. See [sound credits](SOUND-CREDITS.md) for the embedded audio.

![The Fellowship: the council table, the eye, and a row of mechanisms](gallery/poster.jpg)

By [Justin Finkelman](https://finktheartist.tech) · [@crtvTeknologist on X](https://x.com/crtvTeknologist) · [@finktheartist on Instagram](https://www.instagram.com/finktheartist/) · [@finktheartist on GitHub](https://github.com/finktheartist)

This is an unofficial study inspired by fantasy films. It is not affiliated with or endorsed by any film, studio, author or estate.

## The twenty-seven

### Scenes

Five set pieces, each a single control.

| | element | what it is |
|---|---|---|
| [Council](council/) | `<fellowship-council>` | A round table seen from above with nine people seated around it. Each step, the next one lays an offering on the table (sword, bow, axe, staff, shield, dagger, sling, spear, ring) and says a line out loud. The value is how many have pledged, 0 to 9. |
| [Eye](eye/) | `<fellowship-eye>` | A burning eye inside a glass ball that shows what an AI agent is doing. Nine states: idle, listening, thinking, tool, speaking, waiting, done, error and asleep. Each has its own movement, colour and sound. |
| [Ring](ring/) | `<fellowship-ring>` | A loader from 0 to 100. A gold ring floats over its shadow with a line of lettering cut into each wall. Fire travels round it and the letters it has passed stay lit, along the inside for the first half and the outside for the second. The percentage is read in the middle. |
| [Moon Gate](gate/) | `<fellowship-gate>` | A hold-to-confirm button. Two leaves of dark stone stand in a carved arch between two silver trees. Hold the star and seven runes on the arch light one by one; keep holding until the last and the leaves part on a moonlit valley. A press closes it. |
| [Round Door](door/) | `<fellowship-door>` | A two-state switch. A round green door with a brass knob rolls from one end of an oak board to the other, under a roof of turf and flowers. On, it uncovers a leaded window with the hearth lit behind it; off, it covers the window and uncovers a silver moon. |

### Encounters

Six painted props, lit so the light follows the pointer.

| | element | what it is |
|---|---|---|
| [Reforged](sword/) | `<fellowship-sword>` | A two-state switch for "merge" and "separate". A broken sword lies on red velvet with its two halves glowing at the break; slide the hilt toward the tip and the blade is forged back into one. |
| [Star-glass](glass/) | `<fellowship-glass>` | A theme switch. A glass phial holds a small white star; lift the stopper and the light comes out, and the page switches to a light theme by putting the class "day" on the html element. |
| [Waybread](bread/) | `<fellowship-bread>` | A counter from 0 to 4. Four squares of golden bread sit in a green leaf wrapper; tap one to serve it and tap its empty space to put it back. |
| [Seeing pool](pool/) | `<fellowship-pool>` | A comparison slider from 0 to 100. A silver basin of water shows a white city by day on one side and by night on the other; drag the floating leaf to move the line between them. |
| [Summons](moth/) | `<fellowship-moth>` | A hold-to-confirm button for asking for help. A pale moth rests on a dark stone tower; hold until the gold ring fills, let go, and it flies. Tap to call it back. |
| [Dam](dam/) | `<fellowship-dam>` | A hold-to-confirm button for a destructive action, with undo. A timber dam holds a mountain pool above a forge; pull the pin up and let go, the dam breaks, the forge is flooded and a five-item queue is cleared. Undo puts it back. |

### Mechanisms

Sixteen small machines in brass, oak, iron and stone, built as 3D models and lit in the browser.

| | element | what it is |
|---|---|---|
| [Bell](bell/) | `<fellowship-bell>` | An on/off switch for notifications. A brass bell hangs in an oak and green arch; tap it and a red felt damper rises to mute it, tap again and it swings and rings. |
| [Reveal](reveal/) | `<fellowship-reveal>` | A press-and-hold reveal. An iron shutter in an oak door hatch lifts while you hold its brass ring and shows a short message; let go and it drops shut. |
| [Text size](type/) | `<fellowship-type>` | A three-way choice of text size. Three ivory keys, each cut with a larger letter A, stand on a gilded base; press one for 85%, 100% or 125%. |
| [Refresh](refresh/) | `<fellowship-refresh>` | A pull-to-refresh control. An iron ring hangs from an eight-sided stone door; pull it down and let go, or tap it, and it fires refresh while blue light runs through the carving. |
| [Timer](timer/) | `<fellowship-timer>` | A countdown timer set on a dial. Turn the leaf round a bronze wheel in five-minute steps up to an hour, tap the middle to start or pause, and it fires elapsed when the time is up. |
| [Playhead](music/) | `<fellowship-music>` | A seek bar for a 30-second tune. An amber disc slides along an oak bough wound with leaves; tap it to play or pause the harp tune inside the file, slide it to seek. |
| [Balance](stereo/) | `<fellowship-stereo>` | A stereo balance slider. A jewelled clasp slides along a bridle strap between two gilded horse heads, and hoofbeats move from the left speaker to the right as it goes. |
| [Rain](rain/) | `<fellowship-rain>` | A volume slider from 0 to 100. A timber sluice gate in a stone wall is raised to let more water through, and the sound of rain gets louder with it. |
| [Send](send/) | `<fellowship-send>` | A send button with a short progress. Press the red arrow and four beacon towers light one after another; it fires send at once and reads Sent when the last one is lit. |
| [Silent Watch](focus/) | `<fellowship-focus>` | An on/off switch for a quiet mode. A crescent moon slides along a track of glowing green glass between dark spires; switched on, the light goes out and a moth settles on the engraved plate behind it. While it is on, a Playhead on the same page pauses and a Timer finishes without its chime. |
| [Lock](lock/) | `<fellowship-lock>` | A lock and unlock switch. Two iron jaws studded with spikes meet over a keyhole; tap the key or pull them apart from the middle and they open. |
| [Archive](archive/) | `<fellowship-archive>` | A slide-to-archive control with undo. A small sailing boat is dragged across a strip of sea to the far side; for five seconds it offers Undo, and it can be restored at any time after. |
| [Ward](ward/) | `<fellowship-ward>` | A block and allow switch. A stone bridge crosses a gap with a crystal-headed staff standing over it; press and the staff strikes, the bridge parts in the middle and a dome of blue light stands in the gap. |
| [Gallop](gallop/) | `<fellowship-gallop>` | A speed slider from 0.5× to 2×. A silver clockwork horse gallops above a rail at the speed you set, with its hoofbeats in time. |
| [Furnace](furnace/) | `<fellowship-furnace>` | A hold-to-confirm button for something that cannot be undone. A gold band hangs over a pit of fire; hold for about a second and it drops in, turning as it falls. Let go early and nothing happens. |
| [Rally](rally/) | `<fellowship-rally>` | An on/off switch. A great gilded horn lies above a row of five shields; press and the horn sounds and the shields rise one after another, each with its own knock. |

## The look

Props you could pick up, on a near-black page (`#0f1113`) with no cards or frames: brass, oak, iron, enamel, glass and wet stone, with gold (`#dfbd84`) for the few words around them. The light is not baked in. Move the pointer across a control and the highlights move with it.

The pictures are made two ways. The mechanisms are 3D models, built and rendered in Blender one part at a time, then lit again in the browser from a map of each part's surface. The encounters are generated paintings that were taken apart by editing, given a height map by a depth model, and lit as a shallow relief. Code draws only what cannot be a picture: fire, spray, ripples and sparks. [making-of/](making-of/) has the whole route.

## Try them

Live: https://fellowship-ui.vercel.app

Or run it yourself:

```sh
python3 -m http.server 8000     # from this folder
# open http://localhost:8000/
```

That opens the gallery with all twenty-seven live. Each folder also has its own demo page. Turn the sound on.

## Use one

Each is a single file that defines an element. Install it with the shadcn CLI, which puts the file in `public/fellowship-ui/`:

```sh
npx shadcn add finktheartist/fellowship-ui/bell
npx shadcn add finktheartist/fellowship-ui/furnace
npx shadcn add finktheartist/fellowship-ui/council
# ...eye, ring, gate, door, sword, glass, bread, pool, moth, dam, reveal, type, refresh, timer, music, stereo, rain, send, focus, lock, archive, ward, gallop, rally
```

Or copy the file into your project by hand. Then load it with a plain script tag (not `type="module"`) and use its element:

```html
<script src="bell.js"></script>
<fellowship-bell name="notify" value="1"></fellowship-bell>   <!-- 1 ringing, 0 damped -->

<script src="furnace.js"></script>
<fellowship-furnace></fellowship-furnace>                     <!-- listen for "confirm" -->

<script src="eye.js"></script>
<fellowship-eye state="thinking"></fellowship-eye>            <!-- then el.state = 'done' -->
```

Each folder's README lists the attributes, properties and events. All of them fire `input` and `change`, and all but the Eye have a numeric `value`.

- **Size.** A control fills the width it is given, up to its own limit (340 pixels for a mechanism, 560 for an encounter, and from 480 to 620 for the five scenes), and keeps its shape.
- **Forms.** The sixteen mechanisms are form-associated: give one a `name` and its number is sent with the form. The others are not; read their value.
- **Weight.** The files are between 0.5 and 4.6 MB because the pictures and sounds are inside them. Load only the ones a page uses, and add the script when the control is about to be shown. The gallery does this.
- **How the files share.** Each file carries a small core. The first one loaded sets `window.Fellowship` and the others join it, so a page has one sound switch, one audio context and one lighting pass however many files it loads.
- **Sound.** Every control makes sound, and only after a tap or a key press. `window.Fellowship.muted = true` silences all of them. The demo pages remember your choice on this device; the controls themselves store nothing.
- **Light and dark.** They are made for a dark page. Star-glass is a theme switch: it puts the class `day` on `<html>`, and the gallery shows what a light theme under `:root.day` looks like.

For agents, [llms.txt](llms.txt) lists every file and what it is. In the gallery each control has its install line and a "Copy a prompt" button; the prompt points a coding agent at the real file and tells it to wire it in, not redraw it.

## Make your own

`skills/fellowship-ui/` is the workflow these were made by, written as a skill for a coding agent. Install it with:

```sh
npx skills add finktheartist/fellowship-ui
```

Or copy the folder into your agent's skills folder by hand (for Claude Code, `~/.claude/skills/`). It has:

- `SKILL.md`, the workflow and the rules: how to pick the prop for a control, the two ways a prop is made, where the light comes from, and what to look at before calling one done.
- `core.js`, the core every control is built on.
- `starter.html` and `art/`, the smallest whole example: a bell you can ring, from two rendered parts and one recorded sound.
- `look.mjs`, which runs a control through a list of steps and saves a photograph of each side by side.

[making-of/](making-of/) is how the set was made: the three ways of making a picture, every image prompt word for word, and what changed on the way.

## Working on this repo

- `src/` is the source, one folder per kit: `hardware` (the mechanisms), `wonders` (the encounters), `oaths` (the Council), `eye`, `ring` and `doors` (the Moon Gate and the Round Door). `art/`, `sound/` and `fonts/` hold what gets stamped in. `node tools/build.mjs` writes every control file and the skill's copy of the core. `node tools/build.mjs --check` exits 1 if any file is out of date.
- `tools/spec.mjs` says what each control is. `node tools/docs.mjs` writes every folder's `README.md` and `index.html`, `gallery/items.js`, `registry.json` and `llms.txt` from it, so edit the spec and not those files.
- `node tools/test.mjs http://localhost:8000/` drives every control with real touch and key events at phone width, checks values, events, form data, reset, sideways scroll and reduced motion, and exits 1 on a failure. It needs Chrome or Chromium (`CHROME=...` if it is somewhere unusual).
- `node tools/shot.mjs URL OUT` saves a full-page screenshot.

## Limits

- **Checked in headless Chromium,** with real touch and key events and a photograph of every state. Not yet tried in Safari or Firefox, on a real phone, or with a screen reader. Sound was checked by the cues being asked for, not by ear in every browser.
- **Made for a dark page.** On a light or coloured background the soft shadows show as a dark smudge, except under the `day` theme the set was drawn for.
- **The prop is the control.** There is no theme, slot or colour option, and the words are English.
- **They demonstrate; they do not do.** Send sends nothing, Lock locks nothing, Archive moves no files. Each fires an event and the work is yours. The Playhead plays its own tune, not your audio.
- **A touch that starts on the Council, the Ring, the Moon Gate or an encounter does not scroll the page,** because turning and dragging are how they work.
- **Heavy.** A page with all twenty-seven is about 45 MB of script.
- **WebGL 2 for the moving light.** Without it everything still works: the Eye shows a still picture for each state, the Ring is a flat picture that does not turn, and the rest are drawn without the moving highlights. The Moon Gate and the Round Door do not use it.

## License

[MIT](LICENSE) for code. [SFX by elevenlabs.io](https://elevenlabs.io/). Embedded audio, including the nine spoken lines, is excluded from MIT. Keep the credit with your implementation and see [sound credits](SOUND-CREDITS.md) for sources and usage.

The mechanisms, the Moon Gate and the Round Door are original 3D models made for this project. The paintings were generated for this project with film stills as reference for material and colour; [making-of/prompts.md](making-of/prompts.md) has every prompt and says where references were attached. No film frame or film recording is in this repo, and no actor's voice was cloned. The reflections use the Courtyard HDR by Greg Zaal ([CC0](https://polyhaven.com/a/courtyard)), and the height maps were estimated with [Depth Anything V2](https://huggingface.co/depth-anything/Depth-Anything-V2-Large-hf). The typefaces are [Cinzel](https://fonts.google.com/specimen/Cinzel) by Natanael Gama, [IM Fell English](https://fonts.google.com/specimen/IM+Fell+English) by Igino Marini and [EB Garamond](https://fonts.google.com/specimen/EB+Garamond) by Georg Duffner, all under the SIL Open Font License; the licences are in `fonts/`. The lettering on the Ring is a transcription of two original English lines set in [Tengwar Annatar Italic](https://github.com/luxcem/ttf-tengwar-annatar) by Johan Winge. Only those two rendered lines are in this repo, not the font, which is free for non-commercial use; read its terms before using the Ring in something you sell.
