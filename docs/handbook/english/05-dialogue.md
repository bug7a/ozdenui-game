# 5. Dialogue

`ui.dialogue()` shows a box at the bottom of the stage: the name of the speaker, a portrait and a text that types
itself, page after page. At the end the player chooses an answer, and your code gets it with `await`.

## A talk

Two speakers, three pages and two choices. The answer comes back as a notice.

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Dialogue</title>
    <style>
        body { margin: 0; height: 100vh; display: grid; place-items: center; background: #05070c; }
        canvas { width: min(100vw, 100vh * 16 / 9); aspect-ratio: 16 / 9; }
    </style>
</head>
<body>
    <canvas id="game" width="1280" height="720"></canvas>
    <script src="https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui.min.js"></script>
    <script>
/* Bismillah */
const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
let waveTime = 0;

// A portrait is a picture address: a file of your game ("img/mira.png"). Here a small drawing, so the page runs alone.
const face = function (color) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">'
        + '<rect width="120" height="120" fill="#1e293b"/>'
        + '<circle cx="60" cy="50" r="24" fill="' + color + '"/>'
        + '<path d="M20 120 C20 88 40 78 60 78 C80 78 100 88 100 120 Z" fill="' + color + '"/>'
        + '</svg>';
    return "data:image/svg+xml," + encodeURIComponent(svg);
};
const MIRA = face("#7fe3b5");
const CAPTAIN = face("#f1c74a");

const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "dialogue-demo" });

const talk = async function () {
    const answer = await ui.dialogue({
        name: "Mira",
        portrait: MIRA,
        text: [
            "The storm is coming from the north.",
            { name: "Captain", portrait: CAPTAIN, side: "right", text: "Then we sail now,\nbefore the wind turns." },
            "The hull is not ready, Captain.",
        ],
        choices: [{ text: "Sail now", value: "sail" }, { text: "Wait for the morning", value: "wait" }],
    });
    if (answer === "sail") ui.hud.notice("You sail into the storm.", { tone: "bad" });
    if (answer === "wait") ui.hud.notice("You wait. The sea is calm at dawn.", { tone: "good" });
};

ui.hud.button({ corner: "bottom-right", text: "Talk again", onClick: talk });

const draw = function () {
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#1d4e89";
    context.beginPath();
    context.moveTo(0, canvas.height);
    for (let x = 0; x <= canvas.width; x += 20) {
        context.lineTo(x, 360 + Math.sin(x / 90 + waveTime * 2) * 24);
    }
    context.lineTo(canvas.width, canvas.height);
    context.fill();
};

let lastTime = performance.now();
const frame = function (now) {
    const seconds = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (!ui.isPaused()) waveTime += seconds; // the sea stands still while the dialogue is open
    draw();
    requestAnimationFrame(frame);
};

talk();
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

Read it from the bottom:

- **`talk()`** opens the dialogue when the page starts. The "Talk again" button of the HUD opens it again.
- **`await ui.dialogue({...})`** waits until the player chose. `answer` is the `value` of the chosen choice: `"sail"`
  or `"wait"`.
- **`text: [...]`** is three pages. A page is a text, or an object with another speaker: its `name`, its `portrait` and
  the `side` of the portrait. `\n` breaks a line.
- **`choices`** appear when the last page is shown whole. The first one has the focus; the arrows, the d-pad, the
  mouse and touch choose.
- **A press** (A, Enter, Space, a click anywhere) shows the whole page while it types, else goes to the next page.
- **`portrait`** is a picture address, as the `src` of an `<img>`: `"img/mira.png"` in your game.

While the dialogue is open, the game is paused (the sea stands still), and the game gets no key and no click.

## The options

| Option | Default | What |
|---|---|---|
| `name` | `""` | The speaker |
| `portrait` | `""` | A picture address, next to the text |
| `text` | `""` | A text, or an array of pages |
| `choices` | `[]` | Texts, or `{ text, value }`; shown after the last page |
| `speed` | `45` | Letters per second; `0`: the whole page at once |
| `side` | `"left"` | The side of the portrait: `"left"` or `"right"` |
| `pauses` | `true` | `false`: the game goes on under the dialogue (it still gets no key) |
| `onType(letter)` | | Called for every letter: a sound |

A page of the array may be an object: `{ name, portrait, side, text }`. A page that is a text belongs to the speaker
of the options: the third page above is Mira again. A page with its own `name` shows only its own `portrait` (none
when it gives none); its `side` is the one of the options unless it gives one.

## The answer

`ui.dialogue()` returns a promise. What it gives:

| The dialogue | The promise gives |
|---|---|
| ended with a choice `{ text, value }` | its `value` |
| ended with a choice that is a text | the text |
| had no choices, and the player read the last page | `undefined` |
| was closed by the code (`ui.closeAll()`, `ui.close("dialogue")`, another `ui.dialogue()`) | `null` |

```js
const answer = await ui.dialogue({ name: "Guard", text: "Halt! Who goes there?", choices: ["A friend", "Nobody"] });
if (answer === "A friend") openGate();

await ui.dialogue({ text: "The gate opens." }); // no choices: it waits until the player read it
```

The dialogue is a screen named `"dialogue"`: `ui.isOpen("dialogue")` is `true` while it is open. Escape and B do
nothing in it: the player reads the talk to its end. A long page scrolls inside the box.

## The speed and a sound per letter

`speed` is letters per second: `20` is slow and solemn, `80` quick, `0` shows every page at once (a player who
asked for it in the settings). `onType` is called for every letter that appears: play a short sound there.

The browser starts sound only after a click or a key, so the letters before the first press of the player are
silent. The page below starts with a title screen: the press on "Enter the shop" lets the sound start.

## A branching talk

A talk with more than one path is data: every node has its pages and its choices, and the `value` of a choice is the
name of the next node. A loop asks `ui.dialogue()` until a node is not there.

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Lighthouse</title>
    <style>
        body { margin: 0; height: 100vh; display: grid; place-items: center; background: #05070c; }
        canvas { width: min(100vw, 100vh * 16 / 9); aspect-ratio: 16 / 9; }
    </style>
</head>
<body>
    <canvas id="game" width="1280" height="720"></canvas>
    <script src="https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui.min.js"></script>
    <script>
/* Bismillah */
const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
const KEEPER = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">'
    + '<rect width="120" height="120" fill="#1e293b"/><circle cx="60" cy="50" r="24" fill="#f4a261"/>'
    + '<path d="M20 120 C20 88 40 78 60 78 C80 78 100 88 100 120 Z" fill="#f4a261"/></svg>');

// The talk: every node has its pages and its choices; the value of a choice is the next node ("end": none)
const TALK = {
    start: {
        text: ["Welcome to the old lighthouse.", "I sell maps. Maps and stories."],
        choices: [
            { text: "Show me a map", value: "map" },
            { text: "Tell me a story", value: "story" },
            { text: "Goodbye", value: "end" },
        ],
    },
    map: {
        text: "This one shows the reef. The ships that read it come home.",
        choices: [{ text: "I take it", value: "bought" }, { text: "Something else", value: "start" }],
    },
    story: {
        text: ["A keeper lived here once.", "Every night he lit the lamp,\nand every night one more ship came home."],
        choices: [{ text: "Something else", value: "start" }, { text: "Goodbye", value: "end" }],
    },
    bought: {
        text: "A good choice. Sail safely.",
    },
};

const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "lighthouse" });

// WHY at a press: a browser starts sound only in a click or a key (a gamepad press is not one), and warns otherwise
let audio = null;
const unlockAudio = function () {
    if (audio) return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    audio = new AudioContext();
};
ui.on("press", unlockAudio);

// A short click for every letter; the spaces are silent
const blip = function (letter) {
    if (!audio || letter === " ") return;
    const tone = audio.createOscillator();
    const fade = audio.createGain();
    tone.frequency.value = 500 + Math.random() * 100;
    fade.gain.setValueAtTime(0.05, audio.currentTime);
    fade.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.03);
    tone.connect(fade).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + 0.03);
};

// Node after node, until a value names no node: "end", undefined (no choices) or null (closed by the code)
const visitShop = async function () {
    let key = "start";
    while (TALK[key]) {
        const node = TALK[key];
        key = await ui.dialogue({ name: "Keeper", portrait: KEEPER, text: node.text, choices: node.choices, speed: 30, onType: blip });
    }
    ui.open("title");
};

ui.menu("title", {
    title: "The Lighthouse",
    root: true,
    items: [{ text: "Enter the shop", main: true, onClick: visitShop }],
});

const draw = function () {
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#f1c74a";
    context.fillRect(600, 220, 80, 300); // the tower
    context.fillStyle = "#fff7c2";
    context.fillRect(590, 180, 100, 50); // the lamp
};

ui.open("title");
draw();
    </script>
</body>
</html>
```

Read it from the bottom:

- **`ui.open("title")`** shows the title. "Enter the shop" closes it and calls `visitShop()`; there is no moment of
  play between the two screens.
- **`visitShop()`** is the loop of the talk. `node.choices` of the last node is `undefined`: that page has no
  choices, so the promise gives `undefined`, and the loop ends.
- **`speed: 30`** types a little slower than the default, and **`onType: blip`** clicks for every letter.
- **`ui.on("press", unlockAudio)`** makes the `AudioContext` at the first press on the layer, as in chapter 3.
- **`TALK`** is the talk as data. A new path is a new node, not new code. "Something else" goes back to `start`.

A real game keeps such data in a JSON file, one per character, and keeps what the player chose (a flag, a bought
map) in its own state.

The briefing of [examples/star-courier](https://github.com/bug7a/ozdenui-game/tree/main/examples/star-courier) is a
talk with a choice before the run, and [examples/phaser](https://github.com/bug7a/ozdenui-game/tree/main/examples/phaser)
has a talk with a portrait in a Phaser game.

## Next

[Chapter 6: Every input](06-input.md): the keyboard, the mouse, touch and the gamepad.
