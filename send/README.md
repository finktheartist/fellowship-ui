# Send

A send button. A red glass arrow sits beside four small beacon towers. Press it and it fires `send`, then the four towers catch light one after another, about a second in all. When the last is lit the value becomes 1, the status reads "Sent" and the fires settle to embers. Press again to send again.

One of twenty-seven files in this repo. Same idea in each (an ordinary control built as a prop from a fantasy film), different control.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/send/
```

`?embed=1` hides the heading, the hint and the readout.

## Sound

It makes sound, and only after a tap or a key press. Set `window.Fellowship.muted = true` to silence every control from this set on the page, and back to `false` to restore them. The recorded effects and voices are not covered by the MIT licence. See [sound credits](../SOUND-CREDITS.md).

## Use it

`send.js` is the whole control: one file of about 1.5 MB with its artwork and sounds inside it, and no dependencies.

```html
<script src="send.js"></script>
<fellowship-send></fellowship-send>
```

```js
const el = document.querySelector('fellowship-send');
el.addEventListener('send', () => post());                              // fires at the press
el.addEventListener('change', () => { if (el.value) console.log('all four lit'); });
```

| attribute | what it sets | default |
|---|---|---|
| `value` | the value it starts at | `0` |
| `name` | the name it is sent under in a form | none |
| `disabled` | greys it out and stops it | off |

- **The value is a number:** `0` ready, `1` once all four beacons are lit. Set `el.value` or the `value` attribute to change it without a sound.
- **Keys.** Space or Enter works it.
- **A real button does the work.** The machine is drawn on a canvas in a shadow root; over it sits an ordinary `<button>` with a label and the right role, which takes the taps, the drags and the keys.
- **It works in a form.** Give it a `name` and its number is sent with the form. A form reset returns it to its `value` attribute, or to its default. `disabled` greys it out and stops it.
- **`el.status` is the words for the value** ("Muted", "25 min", "R 10%"). It fires `readout` each time those words change, which is how the demo page shows them. Every event carries `detail.kind`, `detail.value` and `detail.status`.
- **Size.** It fills the width it is given, up to 340 pixels, and keeps its shape.

## What happens

| you | it |
|---|---|
| press the arrow, Space or Enter | `send` fires; the beacons light in order, each with its own flare and sound |
| the fourth one lights | the value becomes `1` and `change` fires |
| press again | the embers go out and it sends again |

With `prefers-reduced-motion` the springs, trails and idle movement are skipped and each change goes straight to its end state.

## Limits

- **It does not wait for you.** The beacons take a fixed time; they are not tied to your request finishing.
- **It draws no text of its own** beyond what is on the machine. Show `el.status` yourself if people need to read the value.
- **The label is English and fixed** unless you set `aria-label` on the element.
- **Made for a dark page.** The props are cut out with soft shadows that are drawn for a near-black background (`#0f1113`).
- **The prop is the control.** There is no theme, slot or colour option. To change one, edit `src/` and run `node tools/build.mjs`.
- **It needs WebGL 2 for the moving light.** Without it the control still works and is drawn flat.
- **Checked in headless Chromium** with real touch and key events. Not tried in Safari or Firefox, on a real phone, or with a screen reader.
