# 1. The first layer

The layer is a sheet of HTML over the canvas of your game. Your game draws on its canvas as before; the menus, the
pause screen, the HUD and the dialogue boxes are on the layer.

## Install

Take one of the three:

- **A script tag** (the quickest): it defines one global, `GameUI`. `@0.1` is the newest 0.1 version.

  ```html
  <script src="https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui.min.js"></script>
  ```

- **npm**, for a game with a bundler (Vite, webpack, esbuild): `npm install ozdenui-game`, then

  ```js
  import GameUI from "ozdenui-game";
  ```

  The types come with it (`dist/game-ui.d.ts`): the editor shows every option with a line about it.
- **The file**: copy `dist/game-ui.min.js` of the package next to your page and load it with
  `<script src="game-ui.min.js"></script>`. A game that must run without the internet (Steam with Electron, a
  download on itch.io) takes this way.

It is about 50 KB gzipped, and it needs nothing else.

## The first page

A square bounces on a canvas. The layer gives it a pause menu and a number in the corner.

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Hello</title>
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
const square = { x: 100, y: 100, size: 80, speedX: 320, speedY: 240, color: "#22d3ee" }; // speeds: px per second

// The layer over the canvas: 1280 x 720 is the design size of the UI
const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "hello" });
ui.pauseMenu(); // Escape, Start on a gamepad or the Menu button in the corner open it
const bounces = ui.hud.counter({ label: "Bounces" }); // a number in the top-right corner (chapter 4)

// The game is told when it stops and when it goes on (a real game stops its music here)
ui.onPause(function () { square.color = "#64748b"; });
ui.onResume(function () { square.color = "#22d3ee"; });

const move = function (seconds) {
    square.x += square.speedX * seconds;
    square.y += square.speedY * seconds;
    if (square.x < 0 || square.x > canvas.width - square.size) { square.speedX = -square.speedX; bounces.add(); }
    if (square.y < 0 || square.y > canvas.height - square.size) { square.speedY = -square.speedY; bounces.add(); }
    square.x = Math.min(Math.max(square.x, 0), canvas.width - square.size);
    square.y = Math.min(Math.max(square.y, 0), canvas.height - square.size);
};

const draw = function () {
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = square.color;
    context.fillRect(square.x, square.y, square.size, square.size);
};

let lastTime = performance.now();
const frame = function (now) {
    const seconds = Math.min((now - lastTime) / 1000, 0.05); // a slow frame must not throw the square out
    lastTime = now;
    if (!ui.isPaused()) move(seconds); // a screen is open: the game stands still, the picture stays
    draw();
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

Press Escape: the menu opens, the square stops and turns gray. Press Escape again, or Resume.

Read it from the bottom:

- **`requestAnimationFrame(frame)`** is your game loop, as before. The layer never runs your code every frame; it has
  its own work and leaves the loop to you.
- **`if (!ui.isPaused()) move(seconds)`** stops the game while a screen is open. The loop still draws, so the picture
  of the game stays under the menu.
- **`ui.onPause(fn)`** and **`ui.onResume(fn)`** are called when the game must stop and when it may go on. Stop the
  music, the physics and the timers of your engine there.
- **`ui.hud.counter({ label: "Bounces" })`** is a part of the HUD. `bounces.add()` adds one to it.
- **`ui.pauseMenu()`** makes the pause screen. Escape, the Start button of a gamepad and a Menu button in the
  top-right corner (for the mouse and touch) open it; Resume, Escape and Start close it.
- **`GameUI.attach(canvas, {...})`** puts the layer over the canvas. It returns `ui`, the object of every other call.

This page is [examples/hello](https://github.com/bug7a/ozdenui-game/tree/main/examples/hello) of the package.

## GameUI.attach

```js
const ui = GameUI.attach(canvas, {
    width: 1280,       // the design size: every size of the UI is in these px
    height: 720,
    id: "space-rocks", // the name of the game in saved data
});
```

- **The target** is the canvas. It may also be any element, a CSS selector (`"#game"`), a function that returns the
  element, or the object of an engine (a Phaser game, a PixiJS application, a three.js renderer): chapter 8.
- **The design size.** Every size of the layer is in design px: a button is 52 px high, a title 56 px. The layer
  scales the design size to the canvas as the canvas is on the screen: in a small window the menu is smaller, on a
  large screen larger. It is HTML, so its text is sharp at every size. Give it the size you draw your game in.
- **The shape.** The design size fits inside the canvas, and the stage grows on the other side: a canvas of 16:10 with
  a design size of 1280 x 720 gives a stage of 1280 x 800. The HUD stays in the corners of the canvas. `ui.width`
  and `ui.height` are the size of the stage now. (`fit: "contain"` keeps the shape of the design size instead, with
  bars at the sides: chapter 8.)
- **`id`** names the game in saved data: the settings and `ui.storage` are kept under it. Without it, the layer takes
  the title of the page. Give it: on itch.io every game has the same address, only the path changes with every upload.
- One layer for a page: a second `attach` removes the first one (with a warning). `ui.detach()` removes it.

| Option | Default | What |
|---|---|---|
| `width`, `height` | `1280`, `720` | The design size |
| `id` | the title of the page | The name of the game in saved data |
| `fit` | `"expand"` | `"expand"` or `"contain"` (chapter 8) |
| `uiScale` | `"auto"` | The parts grow on a phone (chapter 10) |
| `theme`, `colors`, `font` | `"dark"` | The look (chapter 7) |
| `language`, `texts` | `"en"` (`"tr"` for `<html lang="tr">`) | The built-in texts: Resume, Settings, Back... (chapter 7) |
| `pauseWhenHidden` | `true` | A hidden tab pauses the game, and the pause screen is open when the player comes back |
| `gamepad`, `pauseWhenPadLost` | `true`, `true` | The gamepad (chapter 6) |
| `zIndex`, `hudMargin`, `nonce` | `1000`, `24`, `""` | The z-index of the layer, the space around the HUD, the nonce of a Content-Security-Policy (chapter 8) |

A wrong option name is never silent: the console says `GameUI: GameUI.attach(): "colour" is not an option (colors?)`.

## Pause

The game is paused for a **reason**, and there may be more than one at a time:

- `"screen"`: a screen is open (a menu, the settings, a dialogue).
- `"hidden"`: the tab is hidden.
- your own: `ui.pause("loading")`, then `ui.resume("loading")`.

`onPause` is called when the first reason comes, `onResume` when the last one goes. A menu that closes while the tab
is still loading a level does not start the game too early.

```js
ui.pause("loading"); // the game waits; a menu opened now does not end the wait
await loadLevel(2);
ui.resume("loading");
console.log(ui.isPaused(), ui.pauseReasons()); // false, []
```

| Call | What |
|---|---|
| `ui.onPause(fn)` | `fn(reasons)` when the first reason comes; returns a function that removes it |
| `ui.onResume(fn)` | `fn()` when the last reason goes; returns a function that removes it |
| `ui.isPaused()` | `true` while there is a reason |
| `ui.pauseReasons()` | The reasons now (Ex: `["screen"]`) |
| `ui.pause(reason)`, `ui.resume(reason)` | Your own reason (default `"game"`) |

Two ways to stop your game, take the one your code likes: a flag set in `onPause` and `onResume`, or
`ui.isPaused()` in the loop. With an engine, pause the scene or the ticker in `onPause` (chapter 8).

When the last screen closes, the game goes on one frame later, and only after the key or the button that closed it
is up (at most half a second). The A button that pressed "Resume" never reaches the game as a jump.

## The pause menu

`ui.pauseMenu()` makes the pause screen with two buttons: Resume and Settings. Settings is shown only when the game
has a settings screen (chapter 3).

```js
ui.pauseMenu({
    items: ["resume", "settings", { text: "Quit", danger: true, confirm: "Quit the run?", open: "title" }],
    button: "top-left", // the Menu button in another corner; false: none
    when: function () { return !isCutScene; }, // Escape and Start do nothing while this is false
});
```

| Option | Default | What |
|---|---|---|
| `items` | `["resume", "settings"]` | The buttons (chapter 2) |
| `title` | the built-in text (`texts.paused`: "Paused") | The title; `text`: a line under it |
| `button` | `"top-right"` | The corner of the Menu button on the HUD; `false`: none |
| `when` | | A function: the pause screen opens only when it returns `true` |
| `name` | `"pause"` | The name of the screen |
| `width`, `align` | `340`, `"center"` | As a menu (chapter 2) |

It is a menu (chapter 2), so it takes the options of a screen too: `back`, `cover`, `overlay`, `pauses`, `onOpen`,
`onClose`.

While the game plays, Escape opens the pause screen and Escape alone: every other key goes to the game. The pause
screen also opens when the browser leaves full screen or the pointer lock, when the tab comes back after it was hidden,
and when the last gamepad is unplugged.

## How it works

```text
the page
├── your canvas       the game draws here, as before
└── the layer         an HTML element over the canvas (ui.layer)
    └── the stage     the design size, scaled to the canvas (ui.stage)
        ├── the HUD   the parts in the corners (ui.hud)
        └── screens   menus, settings, dialogue: a stack, the top one takes the input
```

- The layer is a child of `<body>`, `position: fixed`, over the rectangle of the canvas. It follows the canvas when the
  window changes its size, when the page scrolls and in full screen.
- The layer is made of HTML elements ([basic.js](https://bug7a.github.io/basic.js/) objects), not drawn on your
  canvas: the text is sharp, a screen reader reads it, and your engine draws nothing more.
- **Clicks:** a click on an empty place of the layer goes to your canvas; a click on a part of the UI stays in the UI.
  While a screen is open, it keeps every click.
- **Keys:** while the game plays, it gets every key (but Escape, when there is a pause screen). While a screen is
  open, the game gets no key; a key that goes up still reaches it, so a key held when the menu opened does not stay
  down in your game.
- **One global:** the script defines `GameUI` and nothing else. It never changes a global of your page or a style
  outside its layer, and it never calls a `start()` or a `loop()` of yours.

## Next

[Chapter 2: Screens](02-screens.md): a title, a run and a game over.
