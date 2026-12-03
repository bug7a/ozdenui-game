# 3. Settings

`ui.settings()` makes the settings screen of the game: sliders, switches and choices, saved for the next visit. The
"settings" item of the pause menu opens it.

## A settings screen

The square of chapter 1 again, with three settings: the volume of its sound, its speed and a trail. Press Escape, then
Settings.

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Settings</title>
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
const SPEEDS = { slow: 200, normal: 360, fast: 560 }; // px per second
const settings = { sound: 5, speed: "normal", trail: false }; // the values the game uses, set by onChange
const square = { x: 100, y: 100, size: 80, directionX: 1, directionY: 0.75 };
let audio = null; // the AudioContext, made at the first press
let volume = null; // its GainNode: every sound of the game goes through it

const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "settings-demo" });
ui.pauseMenu(); // Resume and Settings

// The value of a setting: once for every row with a key now (the saved one or the default), then after every change
const applySetting = function (key, value) {
    settings[key] = value;
    if (key === "sound" && volume) volume.gain.value = value / 10;
};

const panel = ui.settings({
    items: [
        { type: "heading", text: "Sound" },
        { type: "slider", key: "sound", text: "Sound effects", value: 5, format: function (value) { return value * 10 + "%"; } },
        { type: "heading", text: "Game" },
        { type: "choice", key: "speed", text: "Speed", value: "normal", options: [
            { value: "slow", text: "Slow" },
            { value: "normal", text: "Normal" },
            { value: "fast", text: "Fast" },
        ] },
        { type: "toggle", key: "trail", text: "Trail", value: false },
        { type: "fullscreen" },
        { type: "button", text: "Reset the settings", confirm: true, onClick: function () { panel.reset(); } },
    ],
    onChange: applySetting,
});

// WHY at a press: a browser starts sound only in a click or a key (a gamepad press is not one), and warns otherwise
const unlockAudio = function () {
    if (audio) return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return;
    audio = new AudioContext();
    volume = audio.createGain();
    volume.gain.value = settings.sound / 10;
    volume.connect(audio.destination);
};
ui.on("press", unlockAudio); // a press on a button of the layer

const beep = function () {
    if (!audio) return;
    const tone = audio.createOscillator();
    const fade = audio.createGain();
    tone.frequency.value = 660;
    fade.gain.setValueAtTime(0.3, audio.currentTime);
    fade.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.08);
    tone.connect(fade).connect(volume);
    tone.start();
    tone.stop(audio.currentTime + 0.08);
};

const move = function (seconds) {
    const speed = SPEEDS[settings.speed];
    square.x += square.directionX * speed * seconds;
    square.y += square.directionY * speed * seconds;
    if (square.x < 0 || square.x > canvas.width - square.size) { square.directionX = -square.directionX; beep(); }
    if (square.y < 0 || square.y > canvas.height - square.size) { square.directionY = -square.directionY; beep(); }
    square.x = Math.min(Math.max(square.x, 0), canvas.width - square.size);
    square.y = Math.min(Math.max(square.y, 0), canvas.height - square.size);
};

const draw = function () {
    context.fillStyle = settings.trail ? "rgba(11, 16, 32, 0.15)" : "#0b1020"; // a trail: the old frames fade slowly
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#22d3ee";
    context.fillRect(square.x, square.y, square.size, square.size);
};

let lastTime = performance.now();
const frame = function (now) {
    const seconds = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (!ui.isPaused()) move(seconds);
    draw();
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

Read it from the bottom:

- **The loop** reads `settings.speed` and `settings.trail` every frame. It never asks the settings screen: the values
  come to it through `onChange`.
- **`beep()`** goes through `volume`, one `GainNode`. The "Sound effects" slider sets its gain: that is the whole
  volume control.
- **`ui.on("press", unlockAudio)`** makes the `AudioContext` at the first press on a button of the layer. Before it,
  the game is silent: a browser starts sound only after a click or a key.
- **`ui.settings({ items, onChange })`** makes the screen named `"settings"`. Its rows are below. It returns an
  object (`panel`) to read and change the values from your code.
- **`onChange: applySetting`** is called **once for every slider, toggle and choice at the start** (the saved value,
  or the default when nothing is saved), and then **after every change**. The game needs no code of its own to load its settings.
- **`ui.pauseMenu()`** has the items Resume and Settings. Settings is shown now, because there is a settings screen.

Move the slider, choose Fast, close the page, open it again: the values are still there.

## The rows

Every row has a `type`. The rows with a `key` have a value, saved under that key.

| Row | Keys | Its value |
|---|---|---|
| `{ type: "slider" }` | `key`, `text`, `value` (`5`), `min` (`0`), `max` (`10`), `step` (`1`), `format(value)` | A number |
| `{ type: "toggle" }` | `key`, `text`, `value` (`false`) | `true` or `false` (`1` and `0` are taken too) |
| `{ type: "choice" }` | `key`, `text`, `options`, `value` (the first option) | The `value` of the chosen option |
| `{ type: "fullscreen" }` | `text` (the built-in text `texts.fullscreen`: "Full screen") | Not saved; hidden where the browser can not; `onChange("fullscreen", isOn)` |
| `{ type: "button" }` | `text`, `onClick(data)`, `confirm` | No value; the screen stays open |
| `{ type: "heading" }` | `text` | A small title over a group of rows |

- `format` writes the value of a slider: `function (value) { return value * 10 + "%"; }`.
- The `options` of a choice are texts (`["Easy", "Hard"]`: the text is the value) or `{ value, text }`. Give them
  values: the saved value then does not change with the language of the text.
- A `text` may be a function, asked at every open.
- A list taller than the stage scrolls, and the focused row is always in view (the keys, the pad, the wheel and a
  drag all work).
- The keys and the gamepad: up and down move between the rows, left and right change a slider, a toggle or a choice.

## The options

| Option | Default | What |
|---|---|---|
| `items` | `[]` | The rows |
| `onChange(key, value)` | | Once for every slider, toggle and choice at the start, then after every change |
| `title` | the built-in text (`texts.settings`: "Settings") | The title of the screen |
| `save` | `true` | `false`: nothing is saved |
| `storageKey` | `"settings"` | The key of the saved values, under the `id` of the game |
| `backButton` | `true` | A Back button at the end of the list |
| `name` | `"settings"` | The name of the screen (the item `"settings"` opens the screen with this name) |

It is a screen, so `back`, `cover`, `overlay`, `pauses`, `onOpen` and `onClose` work too (chapter 2).

## Reading and changing the values

`ui.settings()` returns an object:

| Call | What |
|---|---|
| `panel.get(key)` | The value of a row |
| `panel.set(key, value)` | Sets it: it is saved, and `onChange` is called; returns the value it has now |
| `panel.values()` | A copy of every value: `{ sound: 5, speed: "normal", trail: false }` |
| `panel.reset()` | Every row to its default (`onChange` for every one that changed) |
| `panel.name` | The name of the screen |

```js
if (isFirstVisit) panel.set("speed", "slow");
console.log(panel.get("sound")); // 5
```

`set()` takes only a value the row can have. A number of a slider goes to its nearest step; a number out of its range,
or a value that is not an option of a choice, is a warning in the console, and the value stays as it was.

## Saved values

- The values are saved in `localStorage` under `game-ui:<id>:settings` (the `id` of `GameUI.attach`).
- A saved value of the wrong type or out of its range (an older version of your game had other rows) gives the
  default of the row.
- When `localStorage` throws (a private window), the values are kept for the visit.
- The full screen row is never saved: the browser decides it at every visit.

## Opening the settings from another screen

The word `"settings"` opens the settings screen from any menu, and Back returns to that menu:

```js
ui.menu("title", {
    title: "Space Rocks",
    root: true,
    items: [{ text: "Play", main: true, onClick: startGame }, "settings"],
});
```

`{ text: "Options", open: "settings" }` does the same with a text of your own.

## A volume on Web Audio

One `GainNode` for every group of sounds, one slider for each:

```js
const audio = new AudioContext(); // in a press of the player (the page above does it in unlockAudio)
const music = audio.createGain();
const effects = audio.createGain();
music.connect(audio.destination);
effects.connect(audio.destination);

const applySetting = function (key, value) {
    if (key === "music") music.gain.value = value / 10;
    if (key === "effects") effects.gain.value = value / 10;
};

ui.settings({
    items: [
        { type: "slider", key: "music", text: "Music", value: 6 },
        { type: "slider", key: "effects", text: "Sound effects", value: 8 },
    ],
    onChange: applySetting,
});
```

Play every music source through `music` and every effect through `effects` (`source.connect(effects)`). An engine
has its own volume: in Phaser it is `game.sound.volume = value / 10`.

The demo of [examples/star-courier](https://github.com/bug7a/ozdenui-game/tree/main/examples/star-courier) has a
settings screen with a slider, a toggle, a choice and the full screen row.

## Next

[Chapter 4: The HUD](04-hud.md): bars, counters and timers over the game.
