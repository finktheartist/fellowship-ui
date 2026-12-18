# Star-glass

A switch for light and dark mode. A glass phial wound with silver holds a small white star. Lift the stopper, or tap, and the light comes out of the bottle: the control puts the class `day` on `<html>` and your page's own styles do the rest. Draw the stopper back down to seal it.

One of twenty-seven files in this repo. Same idea in each (an ordinary control built as a prop from a fantasy film), different control.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/glass/
```

`?embed=1` hides the heading, the hint and the readout.

## Sound

It makes sound, and only after a tap or a key press. Set `window.Fellowship.muted = true` to silence every control from this set on the page, and back to `false` to restore them. The recorded effects and voices are not covered by the MIT licence. See [sound credits](../SOUND-CREDITS.md).

## Use it

`glass.js` is the whole control: one file of about 0.7 MB with its artwork and sounds inside it, and no dependencies.

```html
<script src="glass.js"></script>
<fellowship-glass></fellowship-glass>
```

```js
const el = document.querySelector('fellowship-glass');
el.addEventListener('change', () => console.log(el.value ? 'light' : 'dark'));
// in your CSS:  :root.day { background: #f6efdb; color: #352414; }
```

| attribute | what it sets | default |
|---|---|---|
| `value` | the value it starts at | `0` |

- **The value is a number:** `0` dark, `1` light. Set `el.value` or the `value` attribute to change it.
- **Keys.** Space or Enter toggles, Up or Right opens, Down or Left closes. It has `role="switch"`.
- **Events.** `input` and `change` bubble, with `detail.kind` and `detail.value`. `open` and `close` fire after `input` and `change`.
- **A real button does the work.** The picture is a canvas; over it sits an ordinary `<button>` with a label, which takes the taps, the drags and the keys.
- **The line under the picture is part of the control.** It says what to do next and what just happened, and it is a live region, so a screen reader hears it. It takes the font and colour of the text around it.
- **It is not sent with a form.** Read `el.value` and listen for `change`. `await el.ready` if you set the value straight after adding the element.
- **Size.** It fills the width it is given, up to 560 pixels, and keeps its shape.

## What happens

| you | it |
|---|---|
| lift the stopper, or tap | the stopper bounces beside the bottle, the star flares and the page turns light |
| draw it back down, or tap | the star dims and the page turns dark again |
| move the pointer | the glass bends the light behind it |

With `prefers-reduced-motion` the springs, trails and idle movement are skipped and each change goes straight to its end state.

## Limits

- **It changes your page.** It adds and removes the class `day` on `<html>` and does nothing else to the page; if no styles answer to that class, only the bottle changes. It does not remember the choice between visits.
- **If `<html>` already has the class `day` when it loads,** it starts open.
- **The wording is English and fixed.** The line under the picture and the button label are in `src/wonders/controls.js`.
- **It needs light text behind it.** The status line takes the page's text colour, and the prop has a soft dark shadow, so it is made for a dark page. Star-glass is the exception: it switches the page to a light theme by putting the class `day` on `<html>`, and the props are drawn to sit on that too.
- **Made for a dark page.** The props are cut out with soft shadows that are drawn for a near-black background (`#0f1113`).
- **The prop is the control.** There is no theme, slot or colour option. To change one, edit `src/` and run `node tools/build.mjs`.
- **It needs WebGL 2 for the moving light.** Without it the control still works and is drawn flat.
- **Checked in headless Chromium** with real touch and key events. Not tried in Safari or Firefox, on a real phone, or with a screen reader.
