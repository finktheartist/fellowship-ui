# Waybread

A counter from 0 to 4. Four squares of golden bread sit in an open leaf wrapper. Tap a square and it snaps off and is served, leaving crumbs; tap its empty space and it goes back. The value is how many are served.

One of twenty-seven files in this repo. Same idea in each (an ordinary control built as a prop from a fantasy film), different control.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/bread/
```

`?embed=1` hides the heading, the hint and the readout.

## Sound

It makes sound, and only after a tap or a key press. Set `window.Fellowship.muted = true` to silence every control from this set on the page, and back to `false` to restore them. The recorded effects and voices are not covered by the MIT licence. See [sound credits](../SOUND-CREDITS.md).

## Use it

`bread.js` is the whole control: one file of about 1.5 MB with its artwork and sounds inside it, and no dependencies.

```html
<script src="bread.js"></script>
<fellowship-bread></fellowship-bread>
```

```js
const el = document.querySelector('fellowship-bread');
el.addEventListener('change', (e) => console.log(el.value, e.detail.portions));   // count, and which squares as bits
```

| attribute | what it sets | default |
|---|---|---|
| `value` | the value it starts at | `0` |

- **The value is a number:** how many squares are served, `0` to `4`. Set `el.value` or the `value` attribute to change it.
- **Keys.** Tab moves between the four squares; Space or Enter serves or returns one. Each square is its own button with `aria-pressed`.
- **Events.** `input` and `change` bubble, with `detail.kind` and `detail.value`. `detail.portions` on each event is a bit mask of the served squares (1, 2, 4, 8).
- **A real button does the work.** The picture is a canvas; over it sits an ordinary `<button>` with a label, which takes the taps, the drags and the keys.
- **The line under the picture is part of the control.** It says what to do next and what just happened, and it is a live region, so a screen reader hears it. It takes the font and colour of the text around it.
- **It is not sent with a form.** Read `el.value` and listen for `change`. `await el.ready` if you set the value straight after adding the element.
- **Size.** It fills the width it is given, up to 560 pixels, and keeps its shape.

## What happens

| you | it |
|---|---|
| tap a square | it snaps off, lifts away and crumbs settle in the leaf |
| tap an empty space | that square comes back |
| move the pointer | the light rakes across the crust |

With `prefers-reduced-motion` the springs, trails and idle movement are skipped and each change goes straight to its end state.

## Limits

- **Four portions, no more.** The count and the layout are in the painting.
- **The wording is English and fixed.** The line under the picture and the button label are in `src/wonders/controls.js`.
- **It needs light text behind it.** The status line takes the page's text colour, and the prop has a soft dark shadow, so it is made for a dark page. Star-glass is the exception: it switches the page to a light theme by putting the class `day` on `<html>`, and the props are drawn to sit on that too.
- **Made for a dark page.** The props are cut out with soft shadows that are drawn for a near-black background (`#0f1113`).
- **The prop is the control.** There is no theme, slot or colour option. To change one, edit `src/` and run `node tools/build.mjs`.
- **It needs WebGL 2 for the moving light.** Without it the control still works and is drawn flat.
- **Checked in headless Chromium** with real touch and key events. Not tried in Safari or Firefox, on a real phone, or with a screen reader.
