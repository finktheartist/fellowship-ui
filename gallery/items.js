// Written by tools/docs.mjs from tools/spec.mjs. Edit the spec, not this file.
const REPO = "finktheartist/fellowship-ui";
const GROUPS = [
 {
  "kit": "scene",
  "title": "Scenes",
  "line": "Five set pieces, each a single control."
 },
 {
  "kit": "encounter",
  "title": "Encounters",
  "line": "Six painted props, lit so the light follows the pointer."
 },
 {
  "kit": "mechanism",
  "title": "Mechanisms",
  "line": "Sixteen small machines in brass, oak, iron and stone, built as 3D models and lit in the browser."
 }
];
const ITEMS = [
 {
  "id": "council",
  "kit": "scene",
  "name": "Council",
  "tag": "fellowship-council",
  "sub": "A nine-step stepper around a table.",
  "html": "<fellowship-council name=\"council\"></fellowship-council>",
  "hint": "Tap the centre for the next pledge, or turn the table clockwise. Tap a seat to jump to it.",
  "prop": "value",
  "words": "line",
  "buttons": [
   [
    "Play all nine",
    "el.play()"
   ],
   [
    "Clear",
    "el.value = 0"
   ]
  ],
  "shape": 1,
  "width": 620,
  "mb": "3.4",
  "wire": [
   "Use <fellowship-council></fellowship-council>. Read el.value (0 to 9 pledges) and listen for change. el.play() runs all nine in order; calling it again pauses.",
   "It is one slider. The element itself has role=\"slider\" and takes focus. Right or Up is the next pledge, Left or Down takes one back, Home clears the table, End queues all nine, Escape drops anything still queued.",
   "The value moves when each person lets go, not when you ask. Ask for three steps quickly and the lines are queued with a pause between speakers; input and change fire once per pledge as it lands.",
   "Setting el.value is silent and immediate, for restoring a saved position. el.reset() clears the table the same way. el.lines is the nine offerings and their lines."
  ]
 },
 {
  "id": "eye",
  "kit": "scene",
  "name": "Eye",
  "tag": "fellowship-eye",
  "sub": "An agent status light with nine states.",
  "html": "<fellowship-eye name=\"eye\"></fellowship-eye>",
  "hint": "Tap the eye to step through its nine states.",
  "prop": "state",
  "words": "label",
  "buttons": [
   [
    "Run a turn",
    "el.run()"
   ],
   [
    "Idle",
    "el.stop()"
   ]
  ],
  "shape": 1,
  "width": 520,
  "mb": "4.6",
  "wire": [
   "Use <fellowship-eye></fellowship-eye>. Set el.state to idle, listening, thinking, tool, speaking, waiting, done, error or asleep from your own agent. It fires change with detail.state.",
   "el.state is the whole interface. el.states lists the nine names, el.label is the current one with a capital (\"Thinking\"), and that label is also the element's aria-label.",
   "It is a button, so it takes focus and a tap, Space or Enter steps to the next state. That is for looking at it; in a real app you set the state yourself.",
   "It stays silent until somebody touches it or you call el.run(). After that each state change plays its sound."
  ]
 },
 {
  "id": "ring",
  "kit": "scene",
  "name": "Ring",
  "tag": "fellowship-ring",
  "sub": "A loader that lights an inscription round a gold ring.",
  "html": "<fellowship-ring name=\"ring\" value=\"63\"></fellowship-ring>",
  "hint": "Tap the ring to play it through. Drag round it, or use the arrow keys, to set it by hand.",
  "prop": "value",
  "words": "aria",
  "buttons": [
   [
    "Play",
    "el.play()"
   ],
   [
    "Empty",
    "el.value = 0"
   ],
   [
    "Half",
    "el.value = 50"
   ]
  ],
  "shape": 0.533,
  "width": 600,
  "mb": "1.7",
  "wire": [
   "Use <fellowship-ring></fellowship-ring>. Set el.value (0 to 100) from your own progress; that is silent. el.play() fills it from empty with its sounds and fires change when it closes at 100.",
   "el.value is the whole interface. Setting it moves the fire at once, without a sound or an event, so you can drive it from a download or a job. The number in the middle and aria-valuenow follow it.",
   "el.play() fills it from empty over five seconds, or the duration attribute, with its sounds. input fires as the number climbs and change once when the circle closes.",
   "A tap, Space or Enter replays it, and a drag or an arrow key sets it by hand. That is for looking at it. Put the inert attribute on the element if nobody should be able to move it."
  ]
 },
 {
  "id": "gate",
  "kit": "scene",
  "name": "Moon Gate",
  "tag": "fellowship-gate",
  "sub": "A hold-to-confirm button on a gate of runes.",
  "html": "<fellowship-gate name=\"gate\"></fellowship-gate>",
  "hint": "Hold the star until the seventh rune lights. Press again to close it.",
  "prop": "value",
  "words": "aria",
  "buttons": [
   [
    "Open",
    "el.value = 1"
   ],
   [
    "Close",
    "el.value = 0"
   ]
  ],
  "shape": 0.8,
  "width": 480,
  "mb": "0.5",
  "wire": [
   "Use <fellowship-gate></fellowship-gate>. It fires open after a hold of about 1.1 seconds and close on the next press. Read el.value (0 or 1) and listen for change.",
   "A real button does the work. The picture is a canvas; over it sits an ordinary <button> with aria-pressed, whose label changes from \"Hold to open the gate\" to \"Close the gate\".",
   "Keys. Hold Space or Enter for the same 1.1 seconds; let go early to cancel. Once it is open, one press closes it.",
   "Events. input and change fire when it opens and when it closes, then open or close. All bubble and carry detail.value."
  ]
 },
 {
  "id": "door",
  "kit": "scene",
  "name": "Round Door",
  "tag": "fellowship-door",
  "sub": "A switch on a round green door.",
  "html": "<fellowship-door name=\"door\"></fellowship-door>",
  "hint": "Tap the door to roll it across.",
  "prop": "value",
  "words": "aria",
  "buttons": [
   [
    "On",
    "el.value = 1"
   ],
   [
    "Off",
    "el.value = 0"
   ]
  ],
  "shape": 0.667,
  "width": 520,
  "mb": "0.6",
  "wire": [
   "Use <fellowship-door></fellowship-door>. Read el.value (1 on, 0 off) and listen for change.",
   "A real button does the work. The picture is a canvas; over it sits an ordinary <button> with role=\"switch\" and aria-checked. Space or Enter works it.",
   "Events. input and change fire on every tap. Both bubble and carry detail.value.",
   "Setting el.value is silent, for restoring a saved state: the door rolls, with no sound and no event."
  ]
 },
 {
  "id": "sword",
  "kit": "encounter",
  "name": "Reforged",
  "tag": "fellowship-sword",
  "sub": "A merge switch that joins a broken sword.",
  "html": "<fellowship-sword name=\"sword\"></fellowship-sword>",
  "hint": "Slide the hilt toward the tip, or tap the blade. Tap again to separate it.",
  "prop": "value",
  "words": "",
  "buttons": [],
  "shape": 0.74,
  "width": 560,
  "mb": "1.4",
  "wire": [
   "Use <fellowship-sword></fellowship-sword>. Read el.value (0 separate, 1 merged) and listen for change, or for merge and separate.",
   "The value is a number: 0 separate, 1 merged. Set el.value or the value attribute to change it.",
   "Keys. Space or Enter joins and separates."
  ]
 },
 {
  "id": "glass",
  "kit": "encounter",
  "name": "Star-glass",
  "tag": "fellowship-glass",
  "sub": "A light-mode switch in a bottle.",
  "html": "<fellowship-glass name=\"glass\"></fellowship-glass>",
  "hint": "Tap the bottle or lift the stopper to switch this page to its light theme.",
  "prop": "value",
  "words": "",
  "buttons": [],
  "shape": 0.74,
  "width": 560,
  "mb": "0.7",
  "wire": [
   "Use <fellowship-glass></fellowship-glass>. It toggles the class \"day\" on <html>; style your light theme under :root.day. Read el.value (0 dark, 1 light) and listen for change.",
   "The value is a number: 0 dark, 1 light. Set el.value or the value attribute to change it.",
   "Keys. Space or Enter toggles, Up or Right opens, Down or Left closes. It has role=\"switch\"."
  ]
 },
 {
  "id": "bread",
  "kit": "encounter",
  "name": "Waybread",
  "tag": "fellowship-bread",
  "sub": "A portion counter, four squares in a leaf.",
  "html": "<fellowship-bread name=\"bread\"></fellowship-bread>",
  "hint": "Tap a square to serve it. Tap its empty space to put it back.",
  "prop": "value",
  "words": "",
  "buttons": [],
  "shape": 0.74,
  "width": 560,
  "mb": "1.5",
  "wire": [
   "Use <fellowship-bread></fellowship-bread>. Read el.value (0 to 4 served) and listen for change; detail.portions is a bit mask of which squares.",
   "The value is a number: how many squares are served, 0 to 4. Set el.value or the value attribute to change it.",
   "Keys. Tab moves between the four squares; Space or Enter serves or returns one. Each square is its own button with aria-pressed."
  ]
 },
 {
  "id": "pool",
  "kit": "encounter",
  "name": "Seeing pool",
  "tag": "fellowship-pool",
  "sub": "A before-and-after slider in a basin of water.",
  "html": "<fellowship-pool name=\"pool\"></fellowship-pool>",
  "hint": "Drag the leaf to move between day and night.",
  "prop": "value",
  "words": "",
  "buttons": [],
  "shape": 0.74,
  "width": 560,
  "mb": "2.0",
  "wire": [
   "Use <fellowship-pool></fellowship-pool>. Read el.value (0 to 100, the share in daylight) and listen for input while it moves.",
   "The value is a number: the share of the pool in daylight, 0 to 100. Set el.value or the value attribute to change it.",
   "Keys. Arrows move 5, Shift and an arrow moves 1, Home and End go to the edges, Space or Enter flips between them. It has role=\"slider\"."
  ]
 },
 {
  "id": "moth",
  "kit": "encounter",
  "name": "Summons",
  "tag": "fellowship-moth",
  "sub": "A hold-to-send button on a moth.",
  "html": "<fellowship-moth name=\"moth\"></fellowship-moth>",
  "hint": "Hold until the gold ring fills, then let go. Tap again to call it back.",
  "prop": "value",
  "words": "",
  "buttons": [],
  "shape": 0.74,
  "width": 560,
  "mb": "1.4",
  "wire": [
   "Use <fellowship-moth></fellowship-moth>. Listen for request-help (a full hold) and recall. el.value is 0 perched, 1 sent.",
   "The value is a number: 0 perched, 1 sent. Set el.value or the value attribute to change it.",
   "Keys. Hold Space or Enter for 0.6 seconds, then let go. Once it is sent, Space or Enter recalls it."
  ]
 },
 {
  "id": "dam",
  "kit": "encounter",
  "name": "Dam",
  "tag": "fellowship-dam",
  "sub": "A hold-to-clear button that floods a queue away.",
  "html": "<fellowship-dam name=\"dam\"></fellowship-dam>",
  "hint": "Pull the ring at the top upward and let go. Undo brings the queue back.",
  "prop": "value",
  "words": "",
  "buttons": [],
  "shape": 0.74,
  "width": 560,
  "mb": "2.1",
  "wire": [
   "Use <fellowship-dam></fellowship-dam>. Listen for clear-queue (the dam broke) and restore (Undo). el.value is 0 closed, 1 flooded.",
   "The value is a number: 0 closed, 1 flooded. Set el.value or the value attribute to change it.",
   "Keys. Hold Space or Enter for 0.6 seconds, then let go. Undo is a second, ordinary button that appears under the picture."
  ]
 },
 {
  "id": "bell",
  "kit": "mechanism",
  "name": "Bell",
  "tag": "fellowship-bell",
  "sub": "A notifications switch that is a brass bell.",
  "html": "<fellowship-bell name=\"bell\"></fellowship-bell>",
  "hint": "Tap the bell to ring it or damp it.",
  "prop": "value",
  "words": "status",
  "buttons": [],
  "shape": 0.543,
  "width": 340,
  "mb": "1.3",
  "wire": [
   "Use <fellowship-bell></fellowship-bell>. Read el.value (1 ringing, 0 damped) and listen for change. It works in a form with a name.",
   "The value is a number: 1 ringing, 0 damped. Set el.value or the value attribute to change it without a sound.",
   "Keys. Space or Enter works it. Its button has role=\"switch\"."
  ]
 },
 {
  "id": "reveal",
  "kit": "mechanism",
  "name": "Reveal",
  "tag": "fellowship-reveal",
  "sub": "A hold-to-read shutter.",
  "html": "<fellowship-reveal name=\"reveal\" message=\"Northmere\"></fellowship-reveal>",
  "hint": "Hold the brass ring to lift the shutter.",
  "prop": "value",
  "words": "status",
  "buttons": [],
  "shape": 0.543,
  "width": 340,
  "mb": "1.8",
  "wire": [
   "Use <fellowship-reveal message=\"Northmere\"></fellowship-reveal>. Read el.value (1 while it is held open, otherwise 0) and listen for change. It works in a form with a name.",
   "The value is a number: 1 while it is held open, otherwise 0. Set el.value or the value attribute to change it without a sound.",
   "Keys. Space or Enter works it."
  ]
 },
 {
  "id": "type",
  "kit": "mechanism",
  "name": "Text size",
  "tag": "fellowship-type",
  "sub": "Three ivory keys for small, medium and large.",
  "html": "<fellowship-type name=\"type\"></fellowship-type>",
  "hint": "Press a key to choose a size.",
  "prop": "value",
  "words": "status",
  "buttons": [],
  "shape": 0.543,
  "width": 340,
  "mb": "1.8",
  "wire": [
   "Use <fellowship-type></fellowship-type>. Read el.value (0, 1 or 2, for 85%, 100% and 125%) and listen for change. It works in a form with a name.",
   "The value is a number: 0, 1 or 2, for 85%, 100% and 125%. Set el.value or the value attribute to change it without a sound.",
   "Keys. Each key is its own button with aria-pressed. Left and Right move between them and choose; Home and End go to the ends."
  ]
 },
 {
  "id": "refresh",
  "kit": "mechanism",
  "name": "Refresh",
  "tag": "fellowship-refresh",
  "sub": "Pull-to-refresh on an iron ring.",
  "html": "<fellowship-refresh name=\"refresh\"></fellowship-refresh>",
  "hint": "Pull the ring down and let go, or tap it.",
  "prop": "value",
  "words": "status",
  "buttons": [],
  "shape": 0.543,
  "width": 340,
  "mb": "1.4",
  "wire": [
   "Use <fellowship-refresh></fellowship-refresh>. Read el.value (always 0; listen for refresh) and listen for refresh, or for change. It works in a form with a name.",
   "The value is a number: always 0; listen for refresh. Set el.value or the value attribute to change it without a sound.",
   "Keys. Space or Enter works it."
  ]
 },
 {
  "id": "timer",
  "kit": "mechanism",
  "name": "Timer",
  "tag": "fellowship-timer",
  "sub": "A dial timer in five-minute steps.",
  "html": "<fellowship-timer name=\"timer\"></fellowship-timer>",
  "hint": "Turn the leaf to set the minutes. Tap the middle to start or pause.",
  "prop": "value",
  "words": "status",
  "buttons": [],
  "shape": 0.543,
  "width": 340,
  "mb": "1.5",
  "wire": [
   "Use <fellowship-timer></fellowship-timer>. Read el.value (the time set, in five-minute steps, 0 to 12) and listen for elapsed, or for change. It works in a form with a name.",
   "The value is a number: the time set, in five-minute steps, 0 to 12. Set el.value or the value attribute to change it without a sound.",
   "Keys. Arrows change it by five minutes, Home clears it, End sets an hour. Space or Enter starts and pauses. Its button has role=\"slider\"."
  ]
 },
 {
  "id": "music",
  "kit": "mechanism",
  "name": "Playhead",
  "tag": "fellowship-music",
  "sub": "A seek bar with a tune inside it.",
  "html": "<fellowship-music name=\"music\"></fellowship-music>",
  "hint": "Tap the amber disc to play or pause. Slide it to seek.",
  "prop": "value",
  "words": "status",
  "buttons": [],
  "shape": 0.543,
  "width": 340,
  "mb": "1.5",
  "wire": [
   "Use <fellowship-music></fellowship-music>. Read el.value (the playhead in seconds, 0 to 30) and listen for ended, or for change. It works in a form with a name.",
   "The value is a number: the playhead in seconds, 0 to 30. Set el.value or the value attribute to change it without a sound.",
   "Keys. Arrows move one second, Home and End go to the ends. Space or Enter plays and pauses. Its button has role=\"slider\"."
  ]
 },
 {
  "id": "stereo",
  "kit": "mechanism",
  "name": "Balance",
  "tag": "fellowship-stereo",
  "sub": "A left and right balance slider.",
  "html": "<fellowship-stereo name=\"stereo\"></fellowship-stereo>",
  "hint": "Slide the clasp left and right. Use headphones to hear it move.",
  "prop": "value",
  "words": "status",
  "buttons": [],
  "shape": 0.543,
  "width": 340,
  "mb": "1.4",
  "wire": [
   "Use <fellowship-stereo></fellowship-stereo>. Read el.value (0 to 40; 20 is the centre, 0 hard left, 40 hard right) and listen for change. It works in a form with a name.",
   "The value is a number: 0 to 40; 20 is the centre, 0 hard left, 40 hard right. Set el.value or the value attribute to change it without a sound.",
   "Keys. Arrows move one step (5%), Home and End go hard left and right. Its button has role=\"slider\"."
  ]
 },
 {
  "id": "rain",
  "kit": "mechanism",
  "name": "Rain",
  "tag": "fellowship-rain",
  "sub": "A volume slider that is a sluice gate.",
  "html": "<fellowship-rain name=\"rain\"></fellowship-rain>",
  "hint": "Drag the gate up for more rain, down for less.",
  "prop": "value",
  "words": "status",
  "buttons": [],
  "shape": 0.543,
  "width": 340,
  "mb": "1.8",
  "wire": [
   "Use <fellowship-rain></fellowship-rain>. Read el.value (the level, 0 to 100) and listen for change. It works in a form with a name.",
   "The value is a number: the level, 0 to 100. Set el.value or the value attribute to change it without a sound.",
   "Keys. Arrows change it by one, Home closes the gate, End opens it fully. Its button has role=\"slider\"."
  ]
 },
 {
  "id": "send",
  "kit": "mechanism",
  "name": "Send",
  "tag": "fellowship-send",
  "sub": "A send button that lights four beacons.",
  "html": "<fellowship-send name=\"send\"></fellowship-send>",
  "hint": "Press the red arrow.",
  "prop": "value",
  "words": "status",
  "buttons": [],
  "shape": 0.543,
  "width": 340,
  "mb": "1.5",
  "wire": [
   "Use <fellowship-send></fellowship-send>. Read el.value (0 ready, 1 once all four beacons are lit) and listen for send, or for change. It works in a form with a name.",
   "The value is a number: 0 ready, 1 once all four beacons are lit. Set el.value or the value attribute to change it without a sound.",
   "Keys. Space or Enter works it."
  ]
 },
 {
  "id": "focus",
  "kit": "mechanism",
  "name": "Silent Watch",
  "tag": "fellowship-focus",
  "sub": "A do-not-disturb switch.",
  "html": "<fellowship-focus name=\"focus\"></fellowship-focus>",
  "hint": "Slide the moon to the right, or tap. A moth lands after a few seconds.",
  "prop": "value",
  "words": "status",
  "buttons": [],
  "shape": 0.543,
  "width": 340,
  "mb": "2.2",
  "wire": [
   "Use <fellowship-focus></fellowship-focus>. Read el.value (1 while quiet, otherwise 0) and listen for change. It works in a form with a name.",
   "The value is a number: 1 while quiet, otherwise 0. Set el.value or the value attribute to change it without a sound.",
   "Keys. Space or Enter works it. Its button has role=\"switch\"."
  ]
 },
 {
  "id": "lock",
  "kit": "mechanism",
  "name": "Lock",
  "tag": "fellowship-lock",
  "sub": "A lock switch with iron teeth.",
  "html": "<fellowship-lock name=\"lock\"></fellowship-lock>",
  "hint": "Tap the keyhole, or pull the two halves apart from the middle.",
  "prop": "value",
  "words": "status",
  "buttons": [],
  "shape": 0.543,
  "width": 340,
  "mb": "1.7",
  "wire": [
   "Use <fellowship-lock></fellowship-lock>. Read el.value (0 locked, 1 unlocked) and listen for change. It works in a form with a name.",
   "The value is a number: 0 locked, 1 unlocked. Set el.value or the value attribute to change it without a sound.",
   "Keys. Space or Enter works it. Its button has role=\"switch\"."
  ]
 },
 {
  "id": "archive",
  "kit": "mechanism",
  "name": "Archive",
  "tag": "fellowship-archive",
  "sub": "Slide to archive, with undo.",
  "html": "<fellowship-archive name=\"archive\"></fellowship-archive>",
  "hint": "Drag the boat to the right. Tap again to undo.",
  "prop": "value",
  "words": "status",
  "buttons": [],
  "shape": 0.543,
  "width": 340,
  "mb": "1.3",
  "wire": [
   "Use <fellowship-archive></fellowship-archive>. Read el.value (1 while archived, otherwise 0) and listen for archive, or for change. It works in a form with a name.",
   "The value is a number: 1 while archived, otherwise 0. Set el.value or the value attribute to change it without a sound.",
   "Keys. Space or Enter works it. Its button has role=\"switch\"."
  ]
 },
 {
  "id": "ward",
  "kit": "mechanism",
  "name": "Ward",
  "tag": "fellowship-ward",
  "sub": "A block switch that breaks a bridge.",
  "html": "<fellowship-ward name=\"ward\"></fellowship-ward>",
  "hint": "Press the staff to break the bridge. Press again to mend it.",
  "prop": "value",
  "words": "status",
  "buttons": [],
  "shape": 0.543,
  "width": 340,
  "mb": "1.0",
  "wire": [
   "Use <fellowship-ward></fellowship-ward>. Read el.value (1 blocked, 0 open) and listen for block, or for change. It works in a form with a name.",
   "The value is a number: 1 blocked, 0 open. Set el.value or the value attribute to change it without a sound.",
   "Keys. Space or Enter works it. Its button has role=\"switch\"."
  ]
 },
 {
  "id": "gallop",
  "kit": "mechanism",
  "name": "Gallop",
  "tag": "fellowship-gallop",
  "sub": "A playback-speed slider with a running horse.",
  "html": "<fellowship-gallop name=\"gallop\"></fellowship-gallop>",
  "hint": "Drag along the rail to set the pace. Tap the horse to run it again.",
  "prop": "value",
  "words": "status",
  "buttons": [],
  "shape": 0.543,
  "width": 340,
  "mb": "1.6",
  "wire": [
   "Use <fellowship-gallop></fellowship-gallop>. Read el.value (0 to 6; the speed is 0.5 + value / 4, so 0.5× to 2×) and listen for change. It works in a form with a name.",
   "The value is a number: 0 to 6; the speed is 0.5 + value / 4, so 0.5× to 2×. Set el.value or the value attribute to change it without a sound.",
   "Keys. Arrows move one step (0.25×), Home and End go to 0.5× and 2×. Space or Enter runs the horse again. Its button has role=\"slider\"."
  ]
 },
 {
  "id": "furnace",
  "kit": "mechanism",
  "name": "Furnace",
  "tag": "fellowship-furnace",
  "sub": "Hold to confirm, over a pit of fire.",
  "html": "<fellowship-furnace name=\"furnace\"></fellowship-furnace>",
  "hint": "Hold for about a second to let it fall. Let go early to cancel.",
  "prop": "value",
  "words": "status",
  "buttons": [],
  "shape": 0.543,
  "width": 340,
  "mb": "1.7",
  "wire": [
   "Use <fellowship-furnace></fellowship-furnace>. Read el.value (1 once it has fallen, 0 before) and listen for confirm, or for change. It works in a form with a name.",
   "The value is a number: 1 once it has fallen, 0 before. Set el.value or the value attribute to change it without a sound.",
   "Keys. Hold Space or Enter for about a second. Escape while holding cancels. Afterwards, Space or Enter resets it."
  ]
 },
 {
  "id": "rally",
  "kit": "mechanism",
  "name": "Rally",
  "tag": "fellowship-rally",
  "sub": "A switch that raises five shields.",
  "html": "<fellowship-rally name=\"rally\"></fellowship-rally>",
  "hint": "Press the horn to raise the shields. Press again to lower them.",
  "prop": "value",
  "words": "status",
  "buttons": [],
  "shape": 0.543,
  "width": 340,
  "mb": "1.1",
  "wire": [
   "Use <fellowship-rally></fellowship-rally>. Read el.value (1 shields up, 0 at rest) and listen for rally, or for change. It works in a form with a name.",
   "The value is a number: 1 shields up, 0 at rest. Set el.value or the value attribute to change it without a sound.",
   "Keys. Space or Enter works it. Its button has role=\"switch\"."
  ]
 }
];
