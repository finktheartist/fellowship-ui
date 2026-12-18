# Moon Gate

A hold-to-confirm button, meant for something you should not do by accident. Two leaves of dark stone, inlaid with silver, stand in a carved arch between two silver trees. Hold the star in the middle: light spreads out through the inlay and seven runes on the arch light one by one, each with a rising note. Keep holding until the seventh and the leaves slide apart on a lake and mountains under a full moon. Let go early and the light drains back.

One press closes it again. The value is `1` while it is open.

One of twenty-seven files in this repo. Same idea in each (an ordinary control built as a prop from a fantasy film), different control.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/gate/
```

`?embed=1` hides the heading, the hint and the readout.

## Sound

It makes sound, and only after a tap or a key press. Set `window.Fellowship.muted = true` to silence every control from this set on the page, and back to `false` to restore them. The recorded effects and voices are not covered by the MIT licence. See [sound credits](../SOUND-CREDITS.md).

## Use it

`gate.js` is the whole control: one file of about 0.5 MB with its artwork and sounds inside it, and no dependencies.

```html
<script src="gate.js"></script>
<fellowship-gate></fellowship-gate>
```

```js
const el = document.querySelector('fellowship-gate');
el.addEventListener('open', () => console.log('held long enough'));
el.addEventListener('close', () => console.log('closed again'));
```

| attribute | what it sets | default |
|---|---|---|
| `value` | `1` to start open; change the attribute or `el.value` at any time | `0` |
| `aria-label` | what the button is called while the gate is shut | `Hold to open the gate` |

- **A real button does the work.** The picture is a canvas; over it sits an ordinary `<button>` with `aria-pressed`, whose label changes from "Hold to open the gate" to "Close the gate".
- **Keys.** Hold Space or Enter for the same 1.1 seconds; let go early to cancel. Once it is open, one press closes it.
- **Events.** `input` and `change` fire when it opens and when it closes, then `open` or `close`. All bubble and carry `detail.value`.
- **Setting `el.value` is silent,** for restoring a saved state: the leaves move, with no sound and no event.
- **A click that comes from no pointer and no key opens it at once.** That is what a screen reader or a switch device sends, and neither can hold.
- **It is not sent with a form.** Read `el.value`.
- **Size.** It fills the width it is given, up to 480 pixels, and keeps its shape.

## What happens

| you | it |
|---|---|
| hold the star, Space or Enter | a breath of air, light spreads through the inlay, and the seven runes light one by one with a rising note each |
| hold for 1.1 seconds | stone grinds, the leaves slide apart, four bell notes ring and one star crosses the sky; `open` fires |
| let go early | the light drains back and nothing fires |
| press it while it is open | the leaves close with a thud; `close` fires |

With `prefers-reduced-motion` the springs, trails and idle movement are skipped and each change goes straight to its end state.

## Limits

- **The runes are decoration.** They are five stroke shapes repeated round the arch and spell nothing.
- **The hold is fixed at about 1.1 seconds.**
- **It draws no text.** Nothing on it says "hold"; put that in your own label or hint.
- **A touch that starts on it does not scroll the page,** so that a finger that drifts during the hold does not cancel it.
- **It does not use WebGL.** It is three rendered pictures and a sky drawn in code, so the light does not follow the pointer as it does on the mechanisms.
- **Made for a dark page.** The props are cut out with soft shadows that are drawn for a near-black background (`#0f1113`).
- **The prop is the control.** There is no theme, slot or colour option. To change one, edit `src/` and run `node tools/build.mjs`.
- **It needs WebGL 2 for the moving light.** Without it the control still works and is drawn flat.
- **Checked in headless Chromium** with real touch and key events. Not tried in Safari or Firefox, on a real phone, or with a screen reader.
