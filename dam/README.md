# Dam

A hold-to-confirm button for something destructive, with undo. A timber dam holds a mountain pool above a valley of forges and a water wheel. Pull the ring at the top upward and let go: the dam gives way, water pours through, the wheel spins up and the fires go out. The control keeps a made-up queue of five items; breaking the dam clears it, and Undo returns the same five in order.

One of twenty-seven files in this repo. Same idea in each (an ordinary control built as a prop from a fantasy film), different control.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/dam/
```

`?embed=1` hides the heading, the hint and the readout.

## Sound

It makes sound, and only after a tap or a key press. Set `window.Fellowship.muted = true` to silence every control from this set on the page, and back to `false` to restore them. The recorded effects and voices are not covered by the MIT licence. See [sound credits](../SOUND-CREDITS.md).

## Use it

`dam.js` is the whole control: one file of about 2.1 MB with its artwork and sounds inside it, and no dependencies.

```html
<script src="dam.js"></script>
<fellowship-dam></fellowship-dam>
```

```js
const el = document.querySelector('fellowship-dam');
el.addEventListener('clear-queue', () => console.log('cleared'));
el.addEventListener('restore', (e) => console.log('back:', e.detail.queue));
```

| attribute | what it sets | default |
|---|---|---|
| `value` | the value it starts at | `0` |

- **The value is a number:** `0` closed, `1` flooded. Set `el.value` or the `value` attribute to change it.
- **Keys.** Hold Space or Enter for 0.6 seconds, then let go. Undo is a second, ordinary button that appears under the picture.
- **Events.** `input` and `change` bubble, with `detail.kind` and `detail.value`. `clear-queue` and `restore` fire after `input` and `change`. `detail.pending` is how many items are waiting and `detail.queue` is a copy of them.
- **A real button does the work.** The picture is a canvas; over it sits an ordinary `<button>` with a label, which takes the taps, the drags and the keys.
- **The line under the picture is part of the control.** It says what to do next and what just happened, and it is a live region, so a screen reader hears it. It takes the font and colour of the text around it.
- **It is not sent with a form.** Read `el.value` and listen for `change`. `await el.ready` if you set the value straight after adding the element.
- **Size.** It fills the width it is given, up to 560 pixels, and keeps its shape.

## What happens

| you | it |
|---|---|
| pull the ring up | the pin lifts with your finger; the line under the picture says when you have pulled far enough |
| let go past that point | the dam breaks, water floods the valley, the wheel speeds up and the fires go out |
| let go early | the pin drops back |
| Undo | the dam is whole again and the five items are back |

With `prefers-reduced-motion` the springs, trails and idle movement are skipped and each change goes straight to its end state.

## Limits

- **The queue is made up.** Five names inside the control stand in for whatever your page would clear. Listen for the events and do the real work yourself.
- **The wording is English and fixed.** The line under the picture and the button label are in `src/wonders/controls.js`.
- **It needs light text behind it.** The status line takes the page's text colour, and the prop has a soft dark shadow, so it is made for a dark page. Star-glass is the exception: it switches the page to a light theme by putting the class `day` on `<html>`, and the props are drawn to sit on that too.
- **Made for a dark page.** The props are cut out with soft shadows that are drawn for a near-black background (`#0f1113`).
- **The prop is the control.** There is no theme, slot or colour option. To change one, edit `src/` and run `node tools/build.mjs`.
- **It needs WebGL 2 for the moving light.** Without it the control still works and is drawn flat.
- **Checked in headless Chromium** with real touch and key events. Not tried in Safari or Firefox, on a real phone, or with a screen reader.
