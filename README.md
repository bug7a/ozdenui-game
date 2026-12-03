<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/bug7a/ozdenui-game/main/images/logo-dark.svg">
    <img src="https://raw.githubusercontent.com/bug7a/ozdenui-game/main/images/logo.svg" width="382" alt="OzdenUI Game">
  </picture>
</p>

# OzdenUI Game

**Gamepad-ready menus, pause and HUD for every web game: one script, no dependencies.**

A layer of [basic.js](https://bug7a.github.io/basic.js/) objects and [OzdenUI](https://bug7a.github.io/js-components/)
components over the canvas of your game: Phaser, PixiJS, three.js or a plain canvas. Title and pause menus, settings
that are saved, a HUD and dialogue boxes, and every screen works with the mouse, touch, the keyboard and a gamepad.
Your game draws its world as before; the layer tells it only when to stop and go on.

<p align="center">
  <a href="https://bug7a.github.io/ozdenui-game/demo/"><img src="https://bug7a.github.io/ozdenui-game/images/pause.jpg" width="800"
       alt="Star Courier, the demo: a ship among rocks and stars on a plain canvas, the pause menu over it (Resume, Settings, Restart, Quit to title) and the HUD in the corners (the hull bar, the time, the score, the Menu button, the dash ring)"></a>
</p>

Above: [Star Courier](https://bug7a.github.io/ozdenui-game/demo/), the demo, a plain canvas game whose whole UI is made
of the ready parts ([its code](https://github.com/bug7a/ozdenui-game/tree/main/examples/star-courier)). The site:
https://bug7a.github.io/ozdenui-game/

**v0.1.1** (0.1.0 was the first version; 0.1.1: `look` starts a Chrome without its sandbox when it can not).
The tests open every screen, every example and every page of the handbook in Chrome, with the mouse, touch, the
keyboard and a fake gamepad, and the demo was played with a real Xbox controller (see the limits below).

## The smallest page

A square crosses a canvas. The layer gives it a pause menu and a number in the corner.

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>My game</title>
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
const ui = GameUI.attach(canvas, { id: "my-game" }); // the layer over the canvas
ui.pauseMenu(); // Escape, Start on a gamepad or the Menu button open it
const laps = ui.hud.counter({ label: "Laps" }); // a number in the top-right corner

let x = 0;
const frame = function () {
    if (!ui.isPaused()) { // a screen is open: the game stands still
        x += 4;
        if (x > canvas.width) { x = 0; laps.add(); }
    }
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#22d3ee";
    context.fillRect(x, 320, 80, 80);
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

## Install

- **A script tag:** it defines one global, `GameUI`. `@0.1` is the newest 0.1 version.

  ```html
  <script src="https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui.min.js"></script>
  ```

- **npm**, for a game with a bundler (Vite, webpack, esbuild): `npm install ozdenui-game`, then
  `import GameUI from "ozdenui-game";` (CommonJS: `require("ozdenui-game")`). The types come with it.
- **The file:** copy `dist/game-ui.min.js` of the package next to your page. A game that runs without the internet
  (Steam with Electron, a download on itch.io) takes this way.

It is about 160 KB, 50 KB gzipped, and it needs nothing else. The files of `dist/`:

| File | What |
|---|---|
| `game-ui.min.js` | The bundle (basic.js, three components of the kit and the layer in one closure), minified |
| `game-ui.js` | The same, readable: a classic script, or CommonJS |
| `game-ui.mjs` | The same as an ES module (`export default GameUI`) |
| `game-ui-layer.js` | Only the layer, for a page that loads basic.js v26.11.10 or newer and the components itself |
| `game-ui.d.ts`, `game-ui.d.mts` | The types of the whole API, with a line about every option (the editor shows it); `.d.mts` for `import`, `.d.ts` for `require()` and a script tag |

## With an AI assistant

OzdenUI Game is new, so an AI assistant (Claude Code, Codex, Cursor, Copilot...) does not know it yet. One command
writes its rules (the API, a complete page, the mistakes to avoid) into a file of your project, between two marks:

```
npx ozdenui-game agents              # into AGENTS.md
npx ozdenui-game agents CLAUDE.md    # into the file Claude Code reads
```

Your own lines in that file stay; run it again after an update of the package. An assistant can not see the game it
made, so a second command opens the page in a headless Chrome (or Edge, Chromium), does the presses in order, saves a
picture and prints every console error and warning with its line:

```
npx ozdenui-game look index.html shot.png --press Escape --click "Settings"
```

Its options: `--size 1280x720`, `--wait 1`, `--press <key>`, `--click "<text>"`, `--pad <button>` (a fake gamepad:
`a`, `b`, `start`, `up`...), `--theme light`, `--mobile`. The exit code is 1 when the page had an error or no layer.
Node 18 or newer.

## Learn it step by step

[The handbook](https://github.com/bug7a/ozdenui-game/blob/main/handbook/README.md): ten short chapters for people who
make games in JavaScript and have never used basic.js. Every complete page in it is run by the tests. On the site:
https://bug7a.github.io/ozdenui-game/handbook/. In Turkish:
[ozdenui-game — El Kitabı](https://github.com/bug7a/ozdenui-game/blob/main/handbook/turkce/README.md).

1. [The first layer](https://github.com/bug7a/ozdenui-game/blob/main/handbook/01-first-layer.md),
2. [Screens](https://github.com/bug7a/ozdenui-game/blob/main/handbook/02-screens.md),
3. [Settings](https://github.com/bug7a/ozdenui-game/blob/main/handbook/03-settings.md),
4. [The HUD](https://github.com/bug7a/ozdenui-game/blob/main/handbook/04-hud.md),
5. [Dialogue](https://github.com/bug7a/ozdenui-game/blob/main/handbook/05-dialogue.md),
6. [Every input](https://github.com/bug7a/ozdenui-game/blob/main/handbook/06-input.md),
7. [Looks](https://github.com/bug7a/ozdenui-game/blob/main/handbook/07-looks.md),
8. [Engines](https://github.com/bug7a/ozdenui-game/blob/main/handbook/08-engines.md),
9. [A screen of your own](https://github.com/bug7a/ozdenui-game/blob/main/handbook/09-your-own-screen.md),
10. [Going further](https://github.com/bug7a/ozdenui-game/blob/main/handbook/10-going-further.md).

## How it works

- **The layer** is one element over the rectangle of your canvas (a child of the body, `position: fixed`); it follows
  the canvas when it moves or changes its size. The stage in it has the design size (1280 x 720 by default): every
  size of the UI is in design px, scaled onto the canvas (`fit: "expand"`, or `fit: "contain"` letterboxed). On a
  phone the parts grow (`uiScale: "auto"`), so a button is never smaller than a finger.
- **Screens are a stack.** The top one takes the input; a screen pauses the game while it is open. Pause has named
  reasons: `"screen"`, `"hidden"` (a hidden tab), and your own with `ui.pause(reason)`. `ui.onPause` comes with the
  first reason, `ui.onResume` when the last one goes.
- **Who gets the input:** while a screen is open, the game gets no key (the key-ups go on, so no key stays down) and
  no press on the UI. While the game plays, it gets every key but Escape (the pause), and a click on an empty place of
  the layer goes to the game. While the game plays, the layer reads only Start of a gamepad.
- **It never breaks the page of the game.** The bundle defines one global, `GameUI`; basic.js and the components live
  inside it. It never calls a start() or a loop() of the page, never changes a global of the page or a style outside
  its layer, and its CSS goes into a constructable stylesheet, so it works under the Content-Security-Policy of
  Electron (`default-src 'self'`).
- **The HUD costs no frames:** `set()` writes to the page only when the value shown changes; call it every frame.
- **A mistake is told:** an unknown option is a `console.warn` that names the option it may be.

## The API

The whole API, with a line about every option: [`dist/game-ui.d.ts`](https://github.com/bug7a/ozdenui-game/blob/main/dist/game-ui.d.ts).
Every text option of a screen can be a function of the data of `ui.open(name, data)`.

### The layer

| Call | What |
|---|---|
| `GameUI.attach(target, options)` | Puts the layer over the game and returns `ui`. The target: an element, a CSS selector, a function, or an engine object (a Phaser game, a PixiJS application, a three.js renderer) |
| `GameUI.version`, `GameUI.TEXTS`, `GameUI.THEMES` | The version, the built-in texts (`en`, `tr`), the tokens of both themes |
| `GameUI.kit` | The objects of basic.js and the components, for a screen of your own |
| `GameUI.extend(fn)` | A maker of your own: `fn(ui, core)` runs at every attach |
| `ui.detach()` | Removes the layer and every listener |

| Option of attach | Default | What |
|---|---|---|
| `width`, `height` | 1280, 720 | The design size: every size of the UI is in these px |
| `fit` | `"expand"` | The stage takes the shape of the canvas; `"contain"`: the shape of the design, letterboxed |
| `uiScale` | `"auto"` | The parts grow on a small stage; a number: that factor |
| `theme`, `colors`, `font` | `"dark"` | The look (see Looks) |
| `language`, `texts` | `"en"` | The built-in texts (`"tr"` for a page with `lang="tr"`) |
| `id` | the title of the page | The name of the game in the saved data |
| `pauseWhenHidden` | `true` | A hidden tab pauses the game and opens the pause screen |
| `gamepad`, `pauseWhenPadLost` | `true`, `true` | Read the gamepads; the last pad unplugged during play opens the pause screen |
| `zIndex`, `hudMargin`, `nonce` | 1000, 24 | The z-index of the layer, the space around the HUD, the nonce of a Content-Security-Policy |

### Screens

| Call | What |
|---|---|
| `ui.screen(name, build, { label, cover, pauses, back, overlay, root, onOpen, onClose })` | A screen of your own: `build(box, data)` makes its objects at every open |
| `ui.open(name, data)`, `ui.close(name)`, `ui.back()`, `ui.closeAll()` | The stack: open a screen over the top one; close the top one (or that one and the ones over it); go back as Escape would; close every screen |
| `ui.top()`, `ui.isOpen(name)`, `ui.isTakingInput()`, `ui.refresh()` | The top screen; is a screen open (that one, any); the top screen made again (its functions of data asked again) |
| `ui.pause(reason)`, `ui.resume(reason)`, `ui.isPaused()`, `ui.pauseReasons()` | Pause with a reason of your own |
| `ui.onPause(fn)`, `ui.onResume(fn)`, `ui.on(name, fn)` | Listeners; each returns a remover |
| `ui.storage.load(key, fallback)`, `ui.storage.save(key, value)` | The saved data of the game (`localStorage`, never throws) |
| `ui.fullscreen.toggle()`, `ui.fullscreen.isOn()`, `ui.fullscreen.onChange(fn)` | Full screen of the page |
| `ui.toDesign(clientX, clientY)`, `ui.toScreen(x, y)` | A point of the window in design px, and back |

The options of a screen: `back` (Escape and B close it; `false`: they do nothing), `cover` (its color over the game),
`overlay` (the screen under it stays visible), `pauses` (default `true`), `root` (a title or a game over: it closes
the stack first), `onOpen(box, data)`, `onClose(box)`.

### Ready screens

| Call | What |
|---|---|
| `ui.menu(name, { title, text, items, width, align, root })` | A title, a line of text and a column of buttons |
| `ui.pauseMenu({ name, title, text, items, button, when })` | The pause screen: Escape, Start and the Menu button of the HUD (`button`: its corner, `false`: none) open it |
| `ui.settings({ name, title, items, onChange, save, storageKey, backButton })` | The settings, saved; `onChange(key, value)` runs for every value at the start (the saved ones), then at every change |
| `ui.confirm(text)` or `ui.confirm({ title, text, yes, no, danger })` | A question; a Promise of `true` or `false` (`no: false`: one OK button) |

`ui.settings()` returns `{ name, get, set, values, reset }`. A menu takes the options of a screen too.

| Item of a menu | What |
|---|---|
| `"resume"`, `"back"`, `"settings"`, `"fullscreen"` | Ready items: close the screen, go back, open the settings, full screen on or off |
| `{ text, onClick }` | A button; `onClick(data)` runs after its screen closed |
| `{ text, open }` | Opens that screen over this one, with the same data |
| `stay`, `confirm`, `disabled`, `visible` | Keep the screen (and make it again); ask first; not pressable; hidden |
| `main`, `danger`, `focus` | The accent color, the bad color, the focus starts on it |

### Settings rows

| Row | Keys (defaults) |
|---|---|
| A slider | `{ type: "slider", key, text, value: 5, min: 0, max: 10, step: 1, format }` |
| On / off | `{ type: "toggle", key, text, value: false }` |
| A choice | `{ type: "choice", key, text, options, value }` (`< Normal >`) |
| Full screen | `{ type: "fullscreen", text }` (hidden where the browser has none) |
| A button | `{ type: "button", text, onClick, confirm }` |
| A heading | `{ type: "heading", text }` |

### Parts for a screen of your own

`ui.title(text, options)` and `ui.text(text, options)` (labels: `{ fontSize, textColor, bold, textAlign, width }`),
`ui.button({ text, onClick, width, main, danger })`, `ui.slider({ text, value, min, max, step, onChange })`,
`ui.toggle({ text, value, onChange })` and `ui.choice({ text, options, value, onChange })` (rows with `value` and
`setValue(value)`). Every object of basic.js is in `GameUI.kit`: `Box`, `Label`, `HGroup`, `VGroup`, `endGroup`,
`SmartButton`... (see [chapter 9](https://github.com/bug7a/ozdenui-game/blob/main/handbook/09-your-own-screen.md)).

### The HUD

Every maker takes a `corner`: `"top-left"`, `"top"`, `"top-right"`, `"left"`, `"right"`, `"bottom-left"`, `"bottom"`
or `"bottom-right"`. `set()` writes only when the value shown changes: call it every frame.

| Maker | Defaults | Returns |
|---|---|---|
| `ui.hud.bar({ label, value, max, width, color, lowColor, low, showValue, format })` | top-left, max 100, low 0.25 | `{ set, setMax, value, max, box, remove }` |
| `ui.hud.counter({ label, value, format })` | top-right, 0 | `{ set, add, value, box, remove }` |
| `ui.hud.timer({ label, value, format })` | top, seconds, `"m:ss"` (`"mm:ss"`, `"s"` or a function) | `{ set, value, box, remove }` |
| `ui.hud.ring({ label, value, size, color, readyColor })` | bottom-left, 0 to 1 (1: ready) | `{ set, value, box, remove }` |
| `ui.hud.text({ text })` | top-left | `{ set, box, remove }` |
| `ui.hud.button({ text, onClick })` | top-right; it never keeps the focus | `{ box, remove }` |
| `ui.hud.notice(text, { time, tone })` | top, 1600 ms, `"info"` (`"good"`, `"bad"`) | |

`ui.hud.clear()` removes every part (the Menu button of the pause menu stays); `ui.hud.visible = 0` hides them all.

### Dialogue

```js
const answer = await ui.dialogue({
    name: "Mira", portrait: "mira.png",
    text: ["The gate is closed.", { name: "Gate", side: "right", text: "Who goes there?" }],
    choices: ["A friend", { text: "Run", value: "run" }],
});
```

`text` is a text or an array of pages (a page may have its own `name`, `portrait`, `side`), `speed` is in letters per
second (45; 0: at once), `onType(letter)` plays a sound per letter, `pauses` (default `true`). It returns the value of
the choice (or its text), `undefined` without choices, `null` when the code closed it. The choices come when the last
page is whole; a long page scrolls.

### Input

| | Keyboard | Gamepad (the standard mapping) | Mouse, touch |
|---|---|---|---|
| Move the focus | The arrows, Tab | The D-pad, the left stick (repeats after 400 ms) | |
| Press | Enter, Space | A | A click, a tap |
| Back | Escape | B | |
| Pause | Escape | Start | The Menu button |

The arrows go to the nearest item in that direction; a slider and a choice keep left and right. The focus ring shows
only after a key or a pad button. `ui.inputMode` is `"mouse"`, `"touch"`, `"keys"` or `"pad"` (the `"input"` event
tells a change): show "Press A" or "Press Enter" with it. The Gamepad API needs `https://` or `localhost`.

### Looks

- `theme: "dark"` (the look of the demo) or `"light"`. `colors` changes any token: `text`, `textSoft`, `panel`,
  `panelEdge`, `cover`, `hud`, `accent`, `accentText`, `good`, `bad`, `track`, `button`, `buttonText`
  (Ex: `{ accent: "#4FC3F7" }`). `font`: a CSS font family (default: the system font).
- The built-in texts are English and Turkish (`language`); `texts` changes any of them (`{ resume: "Continue" }`),
  `ui.setLanguage(language, texts)` changes them while the game runs.
- A screen fades in (0.15 s), none with reduced motion. A screen is a dialog for a screen reader, named by its
  title; every text of the game is plain text.

### Events

`ui.on(name, fn)` returns a remover.

| Event | `fn` gets | Event | `fn` gets |
|---|---|---|---|
| `"pause"` | the reasons | `"press"` | the item, the screen |
| `"resume"` | | `"focus"` | the element |
| `"open"`, `"close"`, `"back"` | the screen | `"input"` | the input mode |
| `"resize"` | the width, the height | `"padconnect"`, `"paddisconnect"` | the gamepad |

## Engines

`GameUI.attach()` takes the engine object as it is, also before its canvas exists (the layer waits for it).

| Engine | Target | `ui.onPause` | `ui.onResume` |
|---|---|---|---|
| Phaser 3, 4 | `game` | `scene.scene.pause()` | `scene.scene.resume()`, `scene.input.keyboard.resetKeys()` |
| PixiJS 8 | `app` | `app.ticker.stop()` | `app.ticker.start()` |
| three.js | `renderer` | `renderer.setAnimationLoop(null)` | `renderer.setAnimationLoop(draw)` |
| A plain canvas | the canvas | the loop asks `ui.isPaused()` | |

On the desktop (Electron, Tauri, NW.js) load the file next to your page; on itch.io give the `id` option (the path of
the game changes at every upload). The details: [chapter 8](https://github.com/bug7a/ozdenui-game/blob/main/handbook/08-engines.md).

## Examples

| Example | Engine | What it shows |
|---|---|---|
| [hello](https://github.com/bug7a/ozdenui-game/tree/main/examples/hello) | A plain canvas | The smallest game: a pause menu and a counter |
| [star-courier](https://github.com/bug7a/ozdenui-game/tree/main/examples/star-courier) | A plain canvas | The demo: every ready part (a title, a dialogue, the HUD, the pause menu, saved settings, questions, a game over) |
| [phaser](https://github.com/bug7a/ozdenui-game/tree/main/examples/phaser) | Phaser 4 | Glowseed Garden, a complete game: a shop screen of its own between the nights |
| [pixi](https://github.com/bug7a/ozdenui-game/tree/main/examples/pixi) | PixiJS 8 | Moving shapes: the pause menu, the settings and the HUD; the ticker stops |
| [three](https://github.com/bug7a/ozdenui-game/tree/main/examples/three) | three.js | A low-poly knot: the pause menu, the settings and a timer; the animation loop stops |

To run them: clone the repository, `node test/server.js 8080`, then open `http://127.0.0.1:8080/examples/hello/`
(`?theme=light`, `?lang=tr`). Each is played by the tests with the keyboard, the mouse and a fake gamepad.

## Limits of v0.1

Not in this version:

- a screen to change the keys and the buttons of the pad;
- an inventory with drag and drop;
- labels that follow the objects of a 3D world;
- a virtual joystick for touch;
- a pixel-art theme, and the pictures of pad buttons in prompts (write "Press A" as text);
- a change of the theme while the game runs, and more than one layer on a page.

Tried with a real pad: an Xbox Wireless Controller in Chrome on Windows 11 (the menus with the D-pad and the stick, A
and B, the pause with Start, the settings, the pause when the pad is turned off). Not tried yet: PlayStation pads and
the Steam Deck (the tests use a fake pad with the "standard" mapping), and Firefox and Safari (the tests run in Chrome).

## Development

```
npm install                            # the tools of the tests and the build (puppeteer-core, terser, typescript)
npm test                               # builds dist/ from kit/ and src/, then every test group
node test/run.js unit static --no-build   # some groups, without the build
npm run build                          # dist/ only
```

The tests open real pages in a headless Chrome (`CHROME_PATH` names another one). The groups: `unit`, `hygiene`,
`layer`, `csp`, `node`, `static`, `cli`, `types`, `examples`, `handbook`, `agents`, `pack`, `versions`. GitHub Actions
runs them on Linux, Windows and macOS.

| Folder | What |
|---|---|
| `src/` | The layer: `game-ui.js` (the core), `screens.js`, `hud.js`, `dialogue.js`, and the types `game-ui.d.ts` |
| `kit/` | A copy of basic.js and of the components the bundle uses, made by `update-kit.sh` from the OzdenUI repository; never edited by hand |
| `tools/` | `build.js`: makes `dist/` (one closure, one global) |
| `dist/` | What the build makes: never edited by hand |
| `bin/` | The command line: `agents`, `look` |
| `handbook/` | The handbook, in English and in Turkish (`turkce/`) |
| `examples/`, `vendor/` | The examples, and the engines they load (with their licenses) |
| `test/` | The tests (`test/run.js`) |

## License

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0 (see
[LICENSE](https://github.com/bug7a/ozdenui-game/blob/main/LICENSE) and
[NOTICE](https://github.com/bug7a/ozdenui-game/blob/main/NOTICE)), the same as basic.js. The engines in `vendor/` are
only for the examples and keep their own licenses.

Developed with the help of Claude Code (Anthropic).
