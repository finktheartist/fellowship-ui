# Round Door

A two-state switch, meant for something like a light or a "home" setting. A round green door with a brass knob in the middle sits on an oak board under a roof of turf and white flowers. Tap it and it rolls to the other end, turning a little as it goes. On, it stands to the right and uncovers a round leaded window with the hearth glowing behind it. Off, it rolls over the window and uncovers a silver crescent moon set into the wood.

One of twenty-seven files in this repo. Same idea in each (an ordinary control built as a prop from a fantasy film), different control.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/door/
```

`?embed=1` hides the heading, the hint and the readout.

## Sound

It makes sound, and only after a tap or a key press. Set `window.Fellowship.muted = true` to silence every control from this set on the page, and back to `false` to restore them. The recorded effects and voices are not covered by the MIT licence. See [sound credits](../SOUND-CREDITS.md).

## Use it

`door.js` is the whole control: one file of about 0.6 MB with its artwork and sounds inside it, and no dependencies.

```html
<script src="door.js"></script>
<fellowship-door></fellowship-door>
```

```js
const el = document.querySelector('fellowship-door');
el.addEventListener('change', () => console.log(el.value));   // 1 on, 0 off
```

| attribute | what it sets | default |
|---|---|---|
| `value` | `0` to start off; change the attribute or `el.value` at any time | `1` |
| `aria-label` | what the switch is called | `Hearth light` |

- **A real button does the work.** The picture is a canvas; over it sits an ordinary `<button>` with `role="switch"` and `aria-checked`. Space or Enter works it.
- **Events.** `input` and `change` fire on every tap. Both bubble and carry `detail.value`.
- **Setting `el.value` is silent,** for restoring a saved state: the door rolls, with no sound and no event.
- **It starts on.** Give it `value="0"` to start off.
- **It is not sent with a form.** Read `el.value`.
- **Size.** It fills the width it is given, up to 520 pixels, and keeps its shape.

## What happens

| you | it |
|---|---|
| tap, Space or Enter | a latch clicks and the door rolls to the other end; the window glows as it is uncovered |
| tap three times in under two seconds | something knocks back three times, four bell notes ring and a pale mark shows on the door for a few seconds |

With `prefers-reduced-motion` the springs, trails and idle movement are skipped and each change goes straight to its end state.

## Limits

- **The label is English and fixed** unless you set `aria-label` on the element.
- **It does not use WebGL.** It is two rendered pictures, so the light does not follow the pointer as it does on the mechanisms.
- **Made for a dark page.** The props are cut out with soft shadows that are drawn for a near-black background (`#0f1113`).
- **The prop is the control.** There is no theme, slot or colour option. To change one, edit `src/` and run `node tools/build.mjs`.
- **It needs WebGL 2 for the moving light.** Without it the control still works and is drawn flat.
- **Checked in headless Chromium** with real touch and key events. Not tried in Safari or Firefox, on a real phone, or with a screen reader.
