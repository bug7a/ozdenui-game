# ozdenui-game: rules for an AI assistant

This project uses **ozdenui-game** (`npm install ozdenui-game` or one `<script>`): menus, pause, settings, a HUD and
dialogue boxes in a layer over the canvas of a web game (Phaser, PixiJS, three.js, a plain canvas), with mouse, touch,
keyboard and gamepad on every screen. It is a new library, so do not guess from React, DOM code or CSS: there is no
JSX, no HTML to write for the UI and no CSS file. The game draws its world as before. This is the whole way of working.

## Where the truth is

- **Every option and method, with a one-line comment:** `node_modules/ozdenui-game/dist/game-ui.d.ts` (with the CDN,
  `game-ui.d.ts` next to the script). Read it before you use a call for the first time; never invent an option.
- **The handbook** (10 short chapters, whole pages): https://bug7a.github.io/ozdenui-game/handbook/
- **Tested games:** https://github.com/bug7a/ozdenui-game/tree/main/examples/star-courier (a plain canvas, every ready
  part), and next to it `hello` (the smallest page), `phaser` (a screen of its own), `pixi`, `three`.

## A game page

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Rocks</title>
    <link rel="icon" href="data:,">
    <style>body { margin: 0; background: #05070c; } canvas { display: block; width: min(100vw, 100vh * 16 / 9); }</style>
</head>
<body>
<canvas id="game" width="1280" height="720"></canvas>
<script src="https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui.min.js"></script>
<script>
/* Bismillah */
const canvas = document.getElementById("game");
const draw = canvas.getContext("2d");
const game = { mode: "title", isPaused: false, hull: 100, score: 0, rockX: 640, rockY: 0 };
const options = { speed: 5 };                       // the settings screen fills it

// The layer over the canvas. 1280 x 720 is the design size: every size of the UI is in these px
const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "rocks" });
ui.onPause(() => { game.isPaused = true; });        // a screen opened or the tab was hidden: stop the world and the music
ui.onResume(() => { game.isPaused = false; });
const hull = ui.hud.bar({ label: "HULL" });         // HUD parts: made once, set every frame
const score = ui.hud.counter({ label: "Score" });

// The screens are made once; ui.open() shows one. root: a title or a game over closes every screen under it
const play = () => { Object.assign(game, { mode: "play", hull: 100, score: 0, rockY: 0 }); ui.hud.visible = 1; };
const toTitle = () => { game.mode = "title"; ui.hud.visible = 0; ui.open("title"); };
ui.menu("title", { title: "Rocks", text: "Click the rocks before they land.", root: true,
    items: [{ text: "Play", main: true, onClick: play }, "settings"] });
ui.menu("gameover", { title: "Game over", text: (run) => "Score: " + run.score, root: true,
    items: [{ text: "Play again", main: true, onClick: play }, { text: "Title", onClick: toTitle }] });
ui.pauseMenu({ items: ["resume", "settings", { text: "Quit", danger: true, confirm: "Quit the run?", onClick: toTitle }] });
ui.settings({ items: [{ type: "slider", key: "speed", text: "Rock speed", min: 1 }, { type: "fullscreen" }],
    onChange: (key, value) => { options[key] = value; } });  // at the start (the saved values), then at every change

const newRock = () => { game.rockX = 80 + Math.random() * 1120; game.rockY = 0; };
canvas.addEventListener("pointerdown", (event) => {    // a press on the UI never comes here
    const point = ui.toDesign(event.clientX, event.clientY);
    if (Math.hypot(point.x - game.rockX, point.y - game.rockY) < 60) { game.score += 1; newRock(); }
});
const update = (seconds) => {
    game.rockY += options.speed * 60 * seconds;
    if (game.rockY < 720) return;
    game.hull -= 25;                                   // a rock landed
    newRock();
    if (game.hull <= 0) { game.mode = "over"; ui.open("gameover", { score: game.score }); }  // the data of the screen
};
let lastTime = 0;
const frame = (now) => {
    const seconds = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (game.mode === "play" && !game.isPaused) update(seconds);   // under a screen the world stands still
    draw.fillStyle = "#0b1020";
    draw.fillRect(0, 0, 1280, 720);
    draw.fillStyle = "#f87171";
    draw.fillRect(game.rockX - 40, game.rockY - 40, 80, 80);
    hull.set(game.hull);                               // every frame: it writes to the page only when the bar changes
    score.set(game.score);
    requestAnimationFrame(frame);
};
toTitle();
requestAnimationFrame(frame);
</script>
</body>
</html>
```

## The layer

- `GameUI.attach(target, options)` once (with a bundler, `import GameUI from "ozdenui-game"` first): the canvas, a CSS
  selector, a function that returns the canvas, or the engine's object (`game` of Phaser, `app` of PixiJS,
  `renderer.domElement` of three.js).
- `width` / `height`: the design size (1280 x 720 by default); every size of the UI is in design px. `fit: "expand"`
  (default): the stage takes the shape of the canvas (`ui.width`, `ui.height`); `fit: "contain"`: the design's, with
  bars. `ui.toDesign(event.clientX, event.clientY)`: a pointer in design px. `uiScale: "auto"`: larger on a phone.
- **The game stops and goes on only in `ui.onPause(fn)` and `ui.onResume(fn)`.** A screen, a hidden tab, a lost pad or
  `ui.pause("cutscene")` pauses; `onResume` comes when the last reason is gone (`ui.resume("cutscene")`).
- `ui.storage.save(key, value)`, `ui.storage.load(key, fallback)`: JSON under `id` (give it: itch.io changes the path).
  `ui.on(name, fn)` returns a remover: `"press"` and `"focus"` for UI sounds, `"open"`, `"close"`, `"input"`...

## Screens

- **A stack:** `ui.open(name, data)` puts a screen on top; only the top one takes the input. `ui.close()`,
  `ui.close(name)`, `ui.closeAll()`, `ui.back()`, `ui.top()`, `ui.isOpen(name)`.
- Escape and B close the top screen (`back: false`: not). `root: true` (a title, a game over) closes the stack first;
  Escape does nothing there. `pauses: false`: the world goes on under it, but the keys stay in the UI.
- `ui.menu(name, { title, text, items })`. `title`, `text` and an item's `text`, `disabled`, `visible` may be a function
  of the data, asked at every open: `text: (run) => "Score: " + run.score` with `ui.open("gameover", { score: 12 })`.
- Items: the words `"resume"`, `"back"`, `"settings"`, `"fullscreen"`, or `{ text, onClick, open, stay, confirm,
  disabled, visible, main, danger, focus }`. **An item with `onClick` and no `open` closes its screen first.**
  `stay: true` keeps it and makes it again (a "Buy" button); `open: "shop"` opens that screen over it with the same
  data; `confirm: "Quit the run?"` asks first.
- `ui.pauseMenu({ items, when })`: THE pause screen. Escape, Start and a Menu button of the HUD (`button: false`: none)
  open it while the game plays. `await ui.confirm({ text, danger: true })` gives `true` or `false`.

## Settings

- `const settings = ui.settings({ items, onChange })` makes the screen `"settings"`. Rows: `{ type: "slider", key, text,
  value, min, max, step, format }`, `{ type: "toggle", key, text, value }`, `{ type: "choice", key, text, options,
  value }`, `{ type: "fullscreen" }`, `{ type: "button", text, onClick, confirm }`, `{ type: "heading", text }`.
- **`onChange(key, value)` runs for every row at the start** (the saved value), then after every change: apply a
  setting there and nowhere else. The full screen row tells `"fullscreen"` and `true` / `false` when it changes.
- Saved under `id` (`save: false`: not). `settings.get(key)`, `settings.set(key, value)`, `settings.reset()`.

## The HUD

- Make every part once and call its `set()` every frame: **it writes to the page only when what it shows changes.**
- `ui.hud.bar({ label, max, low })` (`set`, `setMax`), `ui.hud.counter({ label })` (`set`, `add`), `ui.hud.timer()`
  (seconds; the game counts them), `ui.hud.ring({ label })` (0 ... 1: a cooldown), `ui.hud.text({ text })` (one line),
  `ui.hud.button({ text, onClick })` (the only part that takes a click; it never keeps the focus).
- `corner`: `"top-left"`, `"top"`, `"top-right"`, `"left"`, `"right"`, `"bottom-left"`, `"bottom"`, `"bottom-right"`;
  the parts of a corner stack. `ui.hud.notice("Dash ready", { tone: "good" })`: a short message.
- `ui.hud.visible = 0` hides it all (on a title); `ui.hud.clear()` removes every part; a part has `remove()`.

## Dialogue

- `const answer = await ui.dialogue({ name, portrait, text, choices, onType })`: a box at the bottom that types its
  text (`speed` letters per second) and pauses the game; A, Enter, Space or a click shows the whole page, then the next.
- `text`: a text or an array of pages, a page `{ name, portrait, side: "right", text }`. The answer: the `value` of
  the choice (or its text), `undefined` without `choices`, `null` when the code closed it.

## Input

- **While a screen is open, the game gets no key** (no `keydown` on `window` or `document`; the key-ups go on, so
  nothing stays held). While it plays, it gets every key but the Escape that opens the pause menu.
- A press on the UI never reaches the game. Arrows, the D-pad and the stick move the focus; Enter, Space and A press;
  Escape and B go back; Start pauses.
- **The layer can not hide a gamepad from the game:** read your own pad only when `!ui.isTakingInput()`.
- `ui.inputMode` (`"mouse"`, `"touch"`, `"keys"`, `"pad"`) and `ui.on("input", fn)`: a hint as "Press A" or "Tap".
- Sound from the first click on "Play": `window.addEventListener("pointerdown", unlock, true)` before `GameUI.attach()`.

## Looks

- `theme: "dark"` (default) or `"light"`; `colors: { accent: "#4FC3F7" }` changes a token; `ui.theme` reads them.
  `font: "'Press Start 2P', monospace"`: the font of the layer (load it yourself).
- The built-in texts ("Resume", "Settings"...): `language: "tr"` (default: `<html lang>`), `texts: { resume:
  "Continue" }`, `ui.setLanguage("tr")`. The texts of the game are yours. A text is plain text, never HTML.

## A screen of your own

- `ui.screen("shop", (box, data) => { ... }, { label: "Shop" })`: the function makes the screen at every open, in a
  column, with the parts: `ui.title(text)`, `ui.text(text)`, `ui.button({ text, onClick, main })`, `ui.slider({ text,
  value, onChange })`, `ui.toggle({ text, value, onChange })`, `ui.choice({ text, options, onChange })`.
- `ui.refresh()` after a change (a shop after "Buy") makes the top screen again; the focus stays.
- More: `const { HGroup, endGroup, Label } = GameUI.kit;`. A thing to press is a `ui.button()` (it takes the focus).

## Mistakes to avoid

1. UI made of DOM elements, `innerHTML`, CSS or `fillText` on the canvas: no pad, no focus, no pause. Use the layer.
2. No `ui.onPause()`: the game runs under the menu. Stop the world and the music there (`scene.scene.pause()`).
3. Reading the pad, or a key state of your own, while a screen is open: check `ui.isTakingInput()`.
4. **New HUD parts every frame** (`ui.hud.bar()` in the loop). A `set()` every frame, or only sometimes, is fine.
5. With `fit: "contain"`, a design size of another shape than the canvas leaves bars (the console says it). With
   `fit: "expand"`, the default, any shape is fine.
6. `GameUI.attach(game.canvas)` right after `new Phaser.Game()`: it is still undefined, and attach throws. Pass `game`.
7. A button held when a menu closes: `onResume` waits for its release (500 ms at most); a game that reads its own pad
   acts on a new press (up, then down), not on a button that is down.
8. A wrong option: the console says `GameUI: ui.menu("title"): "titel" is not an option (title?)`. Read it.
9. Saying a screen is right without a look at it.

## Running and checking

- Serve the folder (`npx serve`, Vite, `python3 -m http.server`), not `file://`: modules and engine files fail there.
- **Look at it:** `npx ozdenui-game look index.html` opens the page in a headless Chrome, saves `index.png`, and prints
  every console error and warning with its line (a warning of the layer names the wrong option). Read the picture.
- A state first: `--click "Play"`, `--press Escape`, `--pad start` (in their order), `--wait 2`, `--mobile`:
  `npx ozdenui-game look index.html pause.png --click "Play" --press Escape`.
- `npx ozdenui-game agents` writes these rules again after an update of the package.
