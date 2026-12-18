# Ring

A loader from 0 to 100. A plain gold ring floats over its shadow, with a line of lettering cut into its inside wall and another into its outside. As the value climbs, fire travels round the ring and the letters it has passed stay lit: along the inside for the first half, back along the outside for the second. The percentage is read in the middle, and at 100 the circle closes with one struck note and a lift of sparks.

Set `el.value` from your own progress. A tap plays it through from empty, which is there so you can watch it; you can also drag round the ring or use the arrow keys.

One of twenty-seven files in this repo. Same idea in each (an ordinary control built as a prop from a fantasy film), different control.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/ring/
```

`?embed=1` hides the heading, the hint and the readout.

## Sound

It makes sound, and only after a tap or a key press. Set `window.Fellowship.muted = true` to silence every control from this set on the page, and back to `false` to restore them. The recorded effects and voices are not covered by the MIT licence. See [sound credits](../SOUND-CREDITS.md).

## Use it

`ring.js` is the whole control: one file of about 1.7 MB with its artwork and sounds inside it, and no dependencies.

```html
<script src="ring.js"></script>
<fellowship-ring value="63"></fellowship-ring>
```

```js
const el = document.querySelector('fellowship-ring');
el.value = 40;                                                 // drive it from your own progress, silently
el.addEventListener('change', () => console.log(el.value));    // a drag let go, a key, or play() reaching 100
el.play();                                                     // fill it from empty, with sound
```

| attribute | what it sets | default |
|---|---|---|
| `value` | where the fire has reached, `0` to `100`; change the attribute or `el.value` at any time | `0` |
| `duration` | seconds `el.play()` takes to fill the ring | `5` |
| `aria-label` | what the progress bar is called | `Loading` |

- **`el.value` is the whole interface.** Setting it moves the fire at once, without a sound or an event, so you can drive it from a download or a job. The number in the middle and `aria-valuenow` follow it.
- **`el.play()` fills it from empty** over five seconds, or the `duration` attribute, with its sounds. `input` fires as the number climbs and `change` once when the circle closes.
- **A tap, Space or Enter replays it,** and a drag or an arrow key sets it by hand. That is for looking at it. Put the `inert` attribute on the element if nobody should be able to move it.
- **It is a progress bar with a button over it.** The number is an `<output>` with `role="progressbar"`. The button takes Left and Down to go back one, Right and Up to go on one, Home and End for the ends.
- **Events.** `input` fires each time the whole number changes by play, drag or key, and `change` when it settles: a drag let go, a key, or the ring closing. Both bubble and carry `detail.value`.
- **It is not sent with a form.** Read `el.value`.
- **Size.** It fills the width it is given, up to 600 pixels, and keeps its shape.

## What happens

| you | it |
|---|---|
| set `el.value` | the fire moves there at once and the letters behind it are lit; no sound |
| tap, or `el.play()` | a flare, then the fire runs round the ring over five seconds with a crackle that pans with it and low voices that rise |
| reach 100 | one struck note, and sparks lift off all the way round |
| drag round the ring | the fire follows your finger and the crackle follows the fire |
| move the pointer over it | the ring leans a little toward it |

With `prefers-reduced-motion` the springs, trails and idle movement are skipped and each change goes straight to its end state.

## Limits

- **The lettering is fixed.** It is a Tengwar transcription of two original English lines, "The fire sleeps beneath the gold" inside and "Gold remembers what the fire has written" outside, set in Tengwar Annatar Italic by Johan Winge and stored as two pictures. That font is free for non-commercial use; read [its terms](https://github.com/luxcem/ttf-tengwar-annatar/blob/master/readme.txt) before using this control in something you sell.
- **Without WebGL 2 the ring is a flat picture** that does not turn or catch the light. The fire, the number and the sounds work the same.
- **It is always moving a little,** rising and falling over its shadow, unless the reader has asked for reduced motion. It stops while it is off screen.
- **A touch that starts on it does not scroll the page,** because going round the ring is a drag.
- **The label and the percent sign are English and fixed** apart from `aria-label`.
- **Made for a dark page.** The props are cut out with soft shadows that are drawn for a near-black background (`#0f1113`).
- **The prop is the control.** There is no theme, slot or colour option. To change one, edit `src/` and run `node tools/build.mjs`.
- **It needs WebGL 2 for the moving light.** Without it the control still works and is drawn flat.
- **Checked in headless Chromium** with real touch and key events. Not tried in Safari or Firefox, on a real phone, or with a screen reader.
