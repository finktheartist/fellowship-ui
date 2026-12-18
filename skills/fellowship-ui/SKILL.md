---
name: fellowship-ui
description: Build, change or wire in a UI control that is made as a physical prop from a fantasy film (a brass bell for a notifications switch, a sluice gate for a volume slider, a painted relic lit so the light follows the pointer), using the core from The Fellowship. Use when asked to add one of the fellowship-* controls to an app, to change how one of them moves or sounds, or to make a new control in the same style. Covers the core, the two ways a prop is made (rendered parts, or a painting given depth), the rules the set follows, and the look-at-every-state check that has to happen before calling it done.
---

# The Fellowship

A control in this set is an ordinary control (a switch, a slider, a hold-to-confirm button) made as a prop you could pick up: brass, oak, iron, glass, stone. The prop is the control. The notifications switch is a bell with a felt damper; the volume slider is a sluice gate with water under it; hold-to-confirm is a gold band held over a pit of fire. A real `<button>` lies over every prop, so it still works with a keyboard and a screen reader.

This skill is the workflow the set was made by. It comes with four things:

- `core.js`: the shared core. One sound switch and one audio context for the whole page, the art lookup, and the player for recorded sounds.
- `starter.html` and `art/`: the smallest whole example, a bell you can ring, made from two rendered parts and one recorded sound. Copy it to start a new one.
- `look.mjs`: runs a control through a list of steps and saves a photograph of each side by side, so you can read every state.

If the job is only to put an existing control into an app, skip to **Wire it in** and **Check it**.

## 1. Decide four things before building

1. **The control.** It must still be that control with the prop taken away: a real `<button>` with the right role (`switch`, `slider`, or a plain button), keys, focus and a value.
2. **The prop.** Pick the object that already does the control's job, so nobody has to be told how it works: a bell rings or is damped, a gate is raised, a key turns, a boat is slid across. If you have to explain the connection, pick again.
3. **What the value moves.** One part of the prop is the value and follows the hand directly: the damper, the gate, the clasp on the strap, the moon on its track. Everything else (sparks, spray, the swing of the bell) is a reaction and runs on a spring or the clock.
4. **How it is made.** A rendered model or a painting. See the next section. Mixing the two in one prop does not work.

## 2. Two ways to make a prop

- **Rendered parts (the mechanisms).** Model it in Blender and render every part that moves as its own image on a transparent background, all from one fixed camera, so the parts line up when drawn at their offsets. Render each part twice more with the world switched off and one light from each side: those are its light passes. Bake a surface map from the geometry (red and green for which way the surface faces, blue for how sharp the highlight is). The page mixes the light passes by pointer position and runs one WebGL 2 pass over the surface maps for a moving reflection.
- **A painting with depth (the encounters).** Generate one picture of one prop, alone, on near black, as a photograph of a physical film prop. Make its second state by editing that same picture ("remove the moth", "the dam has burst"), never by generating a new one, so the two line up to the pixel. Estimate a height map from the painting with a depth model and light a shallow mesh of it in WebGL 2.
- **Code draws only what cannot be a picture:** fire, embers, spray, ripples, sparks, a glow, and the value itself.

Rule that came from review: **a prop drawn in code looks like a diagram next to these.** If it is an object, it is a render or a painting.

## 3. The core

A control file defines three tables and then runs `core.js`: `ART` (pictures by name), `CUTS` (recorded sounds by name, as data URIs) and `FONTS`. The core gives the file these, and puts one object on the page, `window.Fellowship`:

- **`Fellowship.muted`:** set it to `true` and every control from the set on the page goes silent. Each file carries its own copy of the core; they find each other through this one object.
- **`audioContext()`:** the page's one audio context. Browsers only start it after a tap or a key press, so nothing plays before that.
- **`onSound(fn)`:** tells your control when the page-wide switch moves. Stop what is playing when it goes off.
- **`asset(name)`:** the picture for a name, from `ART`.
- **`KitRecordings`:** plays a cut by name with a level, a pitch, a pan and a delay, so one recorded harp note can be a three-note phrase. `stop()` cuts everything off.
- **`tuned(schema)`:** each kit lists its tuning values (spring, damping, glow, volume) in one table with their ranges; this returns the values the set ships with.

There is no shared base class across the set. What the controls share is a contract, and `starter.html` shows all of it in about seventy lines:

- A real button over the picture, with a label and, for a switch or slider, its role and its `aria-` state kept up to date.
- `value` (get and set), and `input` and `change` events like a native control. `input` while it moves, `change` when it settles. A control with one moment that matters has its own event for it as well: `send`, `confirm`, `archive`, `refresh`.
- For the mechanisms: `static formAssociated = true`, `attachInternals()`, `setFormValue()` whenever the value changes, and `formResetCallback()` to put it back.
- Sound only after a gesture, through `audioContext()`, and silent when `Fellowship.muted` is true.
- `prefers-reduced-motion`: go straight to each end state. Make sure the state still changes.
- Stop drawing when the control is off screen or the tab is hidden.

## 4. The rules

- **Dark page, no frame.** Props are cut out and sit on near black (`#0f1113`) with a soft shadow. Never put a card, a border or a plinth behind one.
- **The light moves.** A prop that is lit the same from every pointer position is a sticker. Mix light passes or run the reflection pass, and let local light (a fire, lit glass) fall on the parts next to it.
- **The part under the finger follows the finger.** No easing between the hand and the part it holds. Springs are for what happens after you let go.
- **Both end states are good pictures.** Look at the control off and on, empty and full, before anything moves.
- **Holds show their progress and can be let go.** A hold fills something you can see, a short hold does nothing, and Escape cancels it.
- **Undo for anything that sounds destructive.** Archive offers Undo for five seconds; the dam has an Undo button.
- **Words belong to the page.** A mechanism draws no text except what is on the prop (the minutes on the timer). It exposes `el.status` and fires `readout`, and the page shows it.
- **One sound per event, from a recording.** Synthesised beeps sound wrong next to these. Pitch and pan a recorded cut instead.
- **Sound follows the hand,** never the idle state. A control that makes noise by itself gets muted and then removed.
- **Say where the references came from.** This set was made as a study with film stills as reference, and its making-of says so. If you publish a prop that leans on someone else's design, say what it leans on.

## 5. Making the pictures

- **Renders:** one Blender script per prop so it can be shot again. Fixed camera, transparent film, 3 times the size it will be shown. Keep the full stage size for the body and crop moving parts to their own bounds, noting each offset.
- **Paintings:** start every prompt with the same paragraph (one object, whole silhouette, air at all four edges, near-black void, no set, no hands, no text) so that separately generated props look like one collection. The repo's [making-of](https://github.com/finktheartist/fellowship-ui/tree/main/making-of) has the paragraph and every prompt.
- **Shrink them.** Re-encode as WebP. Art is stamped into the control's file as data, so every 100 KB of art is 133 KB of JavaScript.
- **Sounds:** cut each cue short (under a second for a tap), fade both ends, and encode as mono MP3. Credit the source and keep the audio outside the code license.

## 6. Look before you say it is done

A control that runs without errors has told you nothing about how it reads.

1. Serve the folder and run `look.mjs` on the page with one `--step` per state (`EL` is the element):

   ```sh
   node look.mjs "http://localhost:8000/starter.html" --select fellowship-handbell --step "at rest:" --step "rung:EL.shadowRoot.querySelector('button').click():120" --step "settled::3000"
   ```

2. Open the sheet and read each frame. Is every state a good picture? Do the parts line up where they meet? Is anything cut off in a straight line?
3. Run it again with `--zoom 2` and check every place two parts meet.
4. Run it with `--still` and check each step shows its end state.
5. Fix what you see and look again. Expect several rounds.

## 7. Wire it in

- **One file per control.** Each file carries the core, its art and its sounds, so it works on its own. In the repo, edit `core.js`, `src/`, `art/` or `sound/` and run `node tools/build.mjs`; the built files are not edited by hand.
- **Load it with a plain script tag,** not as a module, and do not split or rewrite it. The files are one to several megabytes because the art and sound are inside, so add each script when its control is about to be shown.
- **Attributes for the starting state, `value` and events for the rest.** Each folder's README lists them.
- **The mechanisms work in a form:** give one a `name`. The encounters, the Council and the Eye do not; read their value.
- **Star-glass changes the page:** it puts the class `day` on `<html>`. Style a light theme under `:root.day`, or leave it out.
- **Size it with its container.** A control fills the width it is given up to its own limit and keeps its shape.
- **Do not edit the prop to restyle someone else's control.** Say what needs to look different.

## 8. Check it

Use it the way a person would, in a real browser, and report each separately.

- **Pointer and touch:** real presses and drags sent through the DevTools protocol (`Input.dispatchTouchEvent`), not calls into the code. `tools/test.mjs` in the repo does this for every control.
- **Keyboard:** Tab to it, then the keys that should work it, including a held key for a hold.
- **Two widths:** a desktop width and 390 pixels with no sideways scroll, and 320 with reduced motion.
- **Forms,** for a mechanism: `new FormData(form)` should contain its value, and `form.reset()` should put it back.
- **Sound:** listen to it. A test can tell you a cue was asked for; it cannot tell you it sounds right.

## 9. Say what is true

- **What it does now.**
- **What you checked, and how.** "Photographed each state with look.mjs" is not "watched it move". Say which.
- **What is still weak.** Name the states or joins that do not read.
