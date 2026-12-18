# Council

A stepper with nine steps. A round walnut table is seen from above with nine people seated around it. Each step, the next person reaches in, lays an offering on the table and says one line out loud: a sword, a bow, an axe, a staff, a shield, a dagger, a sling, a spear and last a ring. The value is how many have pledged, from 0 to 9.

Turn the dial clockwise to advance and back to withdraw, tap the centre for the next pledge, or tap a seat to jump to it. `el.play()` runs all nine in order.

One of twenty-seven files in this repo. Same idea in each (an ordinary control built as a prop from a fantasy film), different control.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/council/
```

`?embed=1` hides the heading, the hint and the readout.

## Sound

It makes sound, and only after a tap or a key press. Set `window.Fellowship.muted = true` to silence every control from this set on the page, and back to `false` to restore them. The nine spoken lines were made with ElevenLabs stock voices. The recorded effects and voices are not covered by the MIT licence. See [sound credits](../SOUND-CREDITS.md).

## Use it

`council.js` is the whole control: one file of about 3.4 MB with its artwork and sounds inside it, and no dependencies.

```html
<script src="council.js"></script>
<fellowship-council></fellowship-council>
```

```js
const el = document.querySelector('fellowship-council');
el.addEventListener('change', () => console.log(el.value));   // 0 to 9
el.play();                                                     // all nine in order; call again to pause
```

| attribute | what it sets | default |
|---|---|---|
| `value` | how many have already pledged when it loads, set without sound | `0` |

- **It is one slider.** The element itself has `role="slider"` and takes focus. Right or Up is the next pledge, Left or Down takes one back, Home clears the table, End queues all nine, Escape drops anything still queued.
- **The value moves when each person lets go,** not when you ask. Ask for three steps quickly and the lines are queued with a pause between speakers; `input` and `change` fire once per pledge as it lands.
- **Setting `el.value` is silent** and immediate, for restoring a saved position. `el.reset()` clears the table the same way. `el.lines` is the nine offerings and their lines.
- **For captions, read `el.lines[el.value - 1]`** on each `change`: it is the offering just laid down and its line, such as `["axe", "You have my axe!"]`. The element's `aria-valuetext` names the step that was asked for, which runs ahead of the value while lines are queued.
- **It is not sent with a form.** Read `el.value`.
- **Size.** It fills the width it is given, up to 620 pixels, and keeps its shape.

## What happens

| you | it |
|---|---|
| tap the centre, or turn clockwise | the next person reaches in, lays their offering on the table and says their line; a soft knock marks the moment the hand lets go |
| turn back, or Left | the last offering is taken back |
| tap a seat | everything before it is set in place silently and that person pledges |
| `el.play()` | all nine pledge in order, about half a minute; the marker in the middle points at whoever is speaking |

With `prefers-reduced-motion` the springs, trails and idle movement are skipped and each change goes straight to its end state.

## Limits

- **It speaks.** Nine recorded lines in English, about two seconds each, are inside the file. There are no captions on the control itself; the demo page shows them from `el.lines`.
- **The nine people, their offerings and their lines are fixed.** It is a showpiece for a nine-step sequence, not a general stepper.
- **A touch that starts on it does not scroll the page,** because turning the table is a drag.
- **Made for a dark page.** The props are cut out with soft shadows that are drawn for a near-black background (`#0f1113`).
- **The prop is the control.** There is no theme, slot or colour option. To change one, edit `src/` and run `node tools/build.mjs`.
- **It needs WebGL 2 for the moving light.** Without it the control still works and is drawn flat.
- **Checked in headless Chromium** with real touch and key events. Not tried in Safari or Firefox, on a real phone, or with a screen reader.
