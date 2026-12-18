# How it was made

The Fellowship started as a study: take the props and places of fantasy films and ask what ordinary control each one already is. A bell is a notifications switch. A sluice gate is a volume slider. Nine people laying their weapons on a table is a nine-step sequence. It was built in three passes with three different ways of making a picture, which is why the set has three kinds of control. Every image prompt is in [prompts.md](prompts.md).

Stills from fantasy films were used as reference while it was made: on a private board for the mechanisms, and attached to the image prompts for the paintings, "purely for materials, color and atmosphere" in the words of the prompt. No film frame, film audio or film recording is in this repo. It is an unofficial study and is not affiliated with or endorsed by any rights holder.

## 1. The mechanisms are 3D models

The sixteen mechanisms were modelled by script in Blender and rendered in Cycles. Nothing about them is generated or painted.

Each one is rendered as separate parts on a transparent background, so the page can move them: the lock is a body, two jaws and a key; the bell is a frame, a bell and a felt damper. A custom element puts the parts back together on a canvas, reads the pointer and moves each part on a spring.

![The lock's four parts, and one jaw with its surface map and two of its light passes](concept/lock-parts.webp)

A flat render looks like a sticker the moment it moves, so every part carries its own light:

- **Light passes.** Each part was rendered again with the world and its own glow switched off, lit from one side, then from another. The page mixes those passes by where the pointer is, so the light moves across the object as you do.
- **A surface map.** Each part also has a map made from its own geometry: red and green are which way the surface faces, blue is how sharply it reflects. One shared WebGL 2 pass turns those directions with the part, samples a courtyard sky and adds a moving highlight. All the mechanisms on a page share that one pass, even when they come from different files.
- **Local light.** Code adds what cannot be rendered ahead of time: the four beacon fires, the water under the sluice, embers, spray, the glow inside the lock.

The first pass lit all of them with one studio setup and they looked alike. The four that came later (Ward, Gallop, Furnace, Rally) each got their own light: a surface glowing under the gold band and out of frame, a grazing light along the horn, a warm light behind the horse's mane, blue spilling from the staff across the cut stone.

The horse in Gallop is 32 poses with its footfalls timed against a [Muybridge study of a gallop](https://www.nga.gov/artworks/167044-plate-number-626-annie-g-galloping). The gold band in Furnace is 24 views of one sculpted ring, so it turns as it falls.

## 2. The encounters are paintings with depth

The six encounters went the other way: each began as one generated picture of a single prop on black.

![The six paintings as they were generated](concept/encounters.webp)

A picture is not a control. To make one move it was taken apart with edits of the same image: the sword with the break mended and the cloth with no sword on it, the leaf wrapper with the bread gone, the pool as all day and as all night, the tower with no moth, the dam after it has burst. Because each edit starts from the finished painting, the pieces line up to the pixel and the page can cross-fade or slide between them. Those edit prompts are in [prompts.md](prompts.md) too.

Then each painting was given a shape. A depth model ([Depth Anything V2](https://huggingface.co/depth-anything/Depth-Anything-V2-Large-hf)) estimated a height for every pixel, the page builds a shallow mesh from it, and a WebGL 2 pass lights that mesh: glass bends what is behind it, the leaf sends ripples through the city in the pool, wet stone and polished steel reflect the same courtyard as the mechanisms. If WebGL is missing, the flat paintings and all the gestures still work.

## 3. The council

The Council is the only control with people in it. The nine seated figures are one generated sheet, photographed from directly overhead so that a head and two shoulders are the whole silhouette. Their hands are a second sheet of four pairs of gloves. The table top is a third image. The nine offerings and the dial in the middle are separate renders.

At run time each arm is drawn from its own shoulder, elbow and wrist, so a hand can reach for its offering, follow it to the table, open on contact and withdraw. The value changes at the moment the hand lets go, which is also when the knock plays.

Each person says one line. The nine lines were generated with ElevenLabs stock voices; no actor's voice was cloned and no film recording was sampled. Three of the lines are a deliberate echo of a famous exchange.

## 4. The eye

The Eye is a shader. The iris is a procedural texture baked once to a picture, the fire is drawn per frame from the state the eye is in, and the glass ball refracts it and reflects the same courtyard sky. Each of the nine states is a set of numbers (how wide the pupil is, how bright, what colour, how fast the fire turns), and a change of state eases from one set to the next. The nine still pictures in the file are what it shows when WebGL is not available.

## 5. The ring

The Ring is a mesh and a shader, with no picture of a ring anywhere in it. The cross-section of a comfort-fit band is revolved through 512 steps and shaded as polished gold: the same courtyard sky, five fixed studio lights, and on the inside wall a second bounce off the wall opposite.

The lettering is two lines of original English, "The fire sleeps beneath the gold" on the inside and "Gold remembers what the fire has written" on the outside, transcribed into Tengwar and set in Johan Winge's Tengwar Annatar Italic. Each line was rendered once to a long strip. The shader reads that strip three ways: as a groove that bends the surface, as soot in the groove, and as the place where the fire shows through once the value has passed it.

An earlier version was rendered in Blender as three pictures (cold gold, lit gold and the letters alone) with the fire wiped across them. Those three pictures are still in the file, and are what you see when WebGL is not available.

## 6. The two doors

The Moon Gate and the Round Door come from an earlier pass, before the mechanisms had their moving light. They are 3D models built by script in Blender, like the mechanisms, but each is only a few flat renders moved on a plain canvas: the gate is its arch, its two leaves and the same leaves with the inlay lit; the door is its board and the door itself. The valley behind the gate is not a picture. Its stars, ridges, lake and trees are drawn in code from a fixed seed, so they come out the same every time. The runes on the arch are five stroke shapes repeated round it, and spell nothing.

## 7. Sound

Every effect is a short cut from the ElevenLabs sound effects library: one horse gallop gives three hoofbeats, a chest gives the clasps, hinges and lock tumblers. The cuts are played by a small sample player with pitch, pan and level per note, so one harp note becomes a three-note phrase for "speaking" and a low one for "asleep". The Ring is the exception: its four sounds are mixes of generated effects and synthesis, made for it. The two doors add a few notes made in the browser: a bell of four sine tones, a breath of filtered noise. The sources are listed in [SOUND-CREDITS.md](../SOUND-CREDITS.md).

## 8. What changed on the way

- **One light for everything made the mechanisms look alike.** Giving each its own light, and then the shared surface pass, is most of why they read as objects.
- **A bridge was built and retired.** The council began alongside a third piece, a bridge, which did not make it into the set.
- **The pictures had to become pieces.** The first encounters were stills you could only tap. They became controls when each was edited into its second state and given a height map.
- **Packaging as single files exposed what the gallery page had been doing for them.** The original page hid some elements with one page-wide rule; with that rule gone each encounter drew itself twice, one picture on top of the other, until the rule moved into the control.

## 9. What is not here

- The reference stills, and the board they were collected on.
- The Blender scripts and full-size renders. The parts in `art/` are at the size they ship.
- Two short films that were made alongside the controls.
- The image model's name. The paintings were made with the image tool built into the coding agent that wrote the code, and which model it used was not recorded.
