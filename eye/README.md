# Eye

A status light for an AI agent. A burning eye sits inside a glass ball and shows one of nine states: idle, listening, thinking, tool, speaking, waiting, done, error and asleep. Each state has its own movement, colour and sound. The pupil follows the pointer.

Set `el.state` from your own agent. A tap or Space steps to the next state, which is there so you can look at all nine; `el.run()` plays one made-up turn from listening to done.

One of twenty-seven files in this repo. Same idea in each (an ordinary control built as a prop from a fantasy film), different control.

## Run it

```sh
python3 -m http.server 8000     # from the repo folder
# open http://localhost:8000/eye/
```

`?embed=1` hides the heading, the hint and the readout.

## Sound

It makes sound, and only after a tap or a key press. Set `window.Fellowship.muted = true` to silence every control from this set on the page, and back to `false` to restore them. The recorded effects and voices are not covered by the MIT licence. See [sound credits](../SOUND-CREDITS.md).

## Use it

`eye.js` is the whole control: one file of about 4.6 MB with its artwork and sounds inside it, and no dependencies.

```html
<script src="eye.js"></script>
<fellowship-eye></fellowship-eye>
```

```js
const el = document.querySelector('fellowship-eye');
el.state = 'thinking';                                           // drive it from your agent
el.addEventListener('change', (e) => console.log(e.detail.state, e.detail.label));
```

| attribute | what it sets | default |
|---|---|---|
| `state` | the state it shows; change the attribute or `el.state` at any time | `idle` |

- **`el.state` is the whole interface.** `el.states` lists the nine names, `el.label` is the current one with a capital ("Thinking"), and that label is also the element's `aria-label`.
- **It is a button,** so it takes focus and a tap, Space or Enter steps to the next state. That is for looking at it; in a real app you set the state yourself.
- **It stays silent until somebody touches it** or you call `el.run()`. After that each state change plays its sound.
- **`el.run()` plays one made-up turn:** listening, thinking, tool, thinking, speaking, done, about fourteen seconds. `el.stop()` returns to idle. There is no agent inside it.
- **It is not sent with a form.**
- **Size.** It fills the width it is given, up to 520 pixels, and keeps its shape.

## What happens

| you | it |
|---|---|
| `idle` | the eye burns a steady orange and looks around |
| `listening` | the fire pales to gold and the pupil widens; typing while it has focus makes it flicker with each key |
| `thinking` | the pupil narrows and looks away while the fire circles |
| `tool` | a ring of light closes round the iris |
| `speaking` | it flares in time with a made-up voice |
| `waiting` | it holds still inside a steady ring |
| `done` | one bright flash and the fire turns pale green |
| `error` | it turns red |
| `asleep` | the lid closes to a glowing slit and the ball goes dark |
| move the pointer over it | the pupil follows |

With `prefers-reduced-motion` the springs, trails and idle movement are skipped and each change goes straight to its end state.

## Limits

- **It is the largest file in the set,** because the iris is stored without loss.
- **Without WebGL 2 it shows a still picture for each state** in place of the moving one.
- **The state names and labels are English and fixed.**
- **Made for a dark page.** The props are cut out with soft shadows that are drawn for a near-black background (`#0f1113`).
- **The prop is the control.** There is no theme, slot or colour option. To change one, edit `src/` and run `node tools/build.mjs`.
- **It needs WebGL 2 for the moving light.** Without it the control still works and is drawn flat.
- **Checked in headless Chromium** with real touch and key events. Not tried in Safari or Firefox, on a real phone, or with a screen reader.
