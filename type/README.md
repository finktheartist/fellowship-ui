# Text size

A three-way choice, meant for text size. Three ivory keys stand on a gilded base, each cut with a larger letter A. Press one and the lamp under it lights: 85%, 100% or 125%. The control only reports the choice; your page applies it.

One of twenty-seven files in this repo. Same idea in each (an ordinary control built as a prop from a fantasy film), different control.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/type/
```

`?embed=1` hides the heading, the hint and the readout.

## Sound

It makes sound, and only after a tap or a key press. Set `window.Fellowship.muted = true` to silence every control from this set on the page, and back to `false` to restore them. The recorded effects and voices are not covered by the MIT licence. See [sound credits](../SOUND-CREDITS.md).

## Use it

`type.js` is the whole control: one file of about 1.8 MB with its artwork and sounds inside it, and no dependencies.

```html
<script src="type.js"></script>
<fellowship-type></fellowship-type>
```

```js
const el = document.querySelector('fellowship-type');
el.addEventListener('change', () => { document.body.style.fontSize = [85, 100, 125][el.value] + '%'; });
```

| attribute | what it sets | default |
|---|---|---|
| `value` | the value it starts at | `1` |
| `name` | the name it is sent under in a form | none |
| `disabled` | greys it out and stops it | off |

- **The value is a number:** `0`, `1` or `2`, for 85%, 100% and 125%. Set `el.value` or the `value` attribute to change it without a sound.
- **Keys.** Each key is its own button with `aria-pressed`. Left and Right move between them and choose; Home and End go to the ends.
- **A real button does the work.** The machine is drawn on a canvas in a shadow root; over it sits an ordinary `<button>` with a label and the right role, which takes the taps, the drags and the keys.
- **It works in a form.** Give it a `name` and its number is sent with the form. A form reset returns it to its `value` attribute, or to its default. `disabled` greys it out and stops it.
- **`el.status` is the words for the value** ("Muted", "25 min", "R 10%"). It fires `readout` each time those words change, which is how the demo page shows them. Every event carries `detail.kind`, `detail.value` and `detail.status`.
- **Size.** It fills the width it is given, up to 340 pixels, and keeps its shape.

## What happens

| you | it |
|---|---|
| press a key | it dips under your finger and the lamp beneath it lights; the other two go dark |
| press the one already chosen | `change` fires again; the value stays |

With `prefers-reduced-motion` the springs, trails and idle movement are skipped and each change goes straight to its end state.

## Limits

- **Three sizes, fixed.**
- **It draws no text of its own** beyond what is on the machine. Show `el.status` yourself if people need to read the value.
- **The label is English and fixed** unless you set `aria-label` on the element.
- **Made for a dark page.** The props are cut out with soft shadows that are drawn for a near-black background (`#0f1113`).
- **The prop is the control.** There is no theme, slot or colour option. To change one, edit `src/` and run `node tools/build.mjs`.
- **It needs WebGL 2 for the moving light.** Without it the control still works and is drawn flat.
- **Checked in headless Chromium** with real touch and key events. Not tried in Safari or Firefox, on a real phone, or with a screen reader.
