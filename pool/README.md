# Seeing pool

A comparison slider, the kind used for before and after. A silver basin of water shows the same white city twice: in daylight on the left of a floating leaf, at night with lit windows on the right. Drag the leaf and the line between them moves, sending ripples through both.

One of twenty-seven files in this repo. Same idea in each (an ordinary control built as a prop from a fantasy film), different control.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/pool/
```

`?embed=1` hides the heading, the hint and the readout.

## Sound

It makes sound, and only after a tap or a key press. Set `window.Fellowship.muted = true` to silence every control from this set on the page, and back to `false` to restore them. The recorded effects and voices are not covered by the MIT licence. See [sound credits](../SOUND-CREDITS.md).

## Use it

`pool.js` is the whole control: one file of about 2.0 MB with its artwork and sounds inside it, and no dependencies.

```html
<script src="pool.js"></script>
<fellowship-pool></fellowship-pool>
```

```js
const el = document.querySelector('fellowship-pool');
el.addEventListener('input', () => console.log(el.value));   // 0 night, 100 day
```

| attribute | what it sets | default |
|---|---|---|
| `value` | where the leaf starts | `50` |

- **The value is a number:** the share of the pool in daylight, `0` to `100`. Set `el.value` or the `value` attribute to change it.
- **Keys.** Arrows move 5, Shift and an arrow moves 1, Home and End go to the edges, Space or Enter flips between them. It has `role="slider"`.
- **Events.** `input` fires while it moves and `change` when it settles; both bubble, with `detail.kind` and `detail.value`.
- **A real button does the work.** The picture is a canvas; over it sits an ordinary `<button>` with a label, which takes the taps, the drags and the keys.
- **The line under the picture is part of the control.** It says what to do next and what just happened, and it is a live region, so a screen reader hears it. It takes the font and colour of the text around it.
- **It is not sent with a form.** Read `el.value` and listen for `change`. `await el.ready` if you set the value straight after adding the element.
- **Size.** It fills the width it is given, up to 560 pixels, and keeps its shape.

## What happens

| you | it |
|---|---|
| drag the leaf | the line between day and night follows it and ripples spread through the city |
| all the way left or right | the whole pool is midnight, or noon |
| move the pointer | the light moves on the water |

With `prefers-reduced-motion` the springs, trails and idle movement are skipped and each change goes straight to its end state.

## Limits

- **The two pictures are fixed.** It compares its own day and night, not two images of yours.
- **The wording is English and fixed.** The line under the picture and the button label are in `src/wonders/controls.js`.
- **It needs light text behind it.** The status line takes the page's text colour, and the prop has a soft dark shadow, so it is made for a dark page. Star-glass is the exception: it switches the page to a light theme by putting the class `day` on `<html>`, and the props are drawn to sit on that too.
- **Made for a dark page.** The props are cut out with soft shadows that are drawn for a near-black background (`#0f1113`).
- **The prop is the control.** There is no theme, slot or colour option. To change one, edit `src/` and run `node tools/build.mjs`.
- **It needs WebGL 2 for the moving light.** Without it the control still works and is drawn flat.
- **Checked in headless Chromium** with real touch and key events. Not tried in Safari or Firefox, on a real phone, or with a screen reader.
