# 10. Going further

## A game for a phone

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <title>On a phone</title>
    <style>
        html, body { margin: 0; height: 100%; overflow: hidden; background: #0b1020; }
        canvas { display: block; width: 100vw; height: 100vh; height: 100dvh; touch-action: none; }
    </style>
</head>
<body>
    <canvas id="game"></canvas>
    <script src="https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui.min.js"></script>
    <script>
/* Bismillah */
const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
const ball = { y: 0, speed: 0 }; // y: design px over the ground
const GRAVITY = 2400; // design px per second per second
const JUMP_SPEED = 1000;

// uiScale "auto" (the default): on a small screen the HUD and the screens grow, so a finger can press them
const ui = GameUI.attach(canvas, { width: 1280, height: 720, uiScale: "auto", id: "phone-chapter" });
ui.pauseMenu();
const jumps = ui.hud.counter({ label: "Jumps" });

const jump = function () {
    if (ball.y > 0) return;
    ball.speed = JUMP_SPEED;
    jumps.add();
};

// The Jump button sits where the thumb of the player is
let jumpButton = null;
const placeJumpButton = function (isLeftHanded) {
    if (jumpButton) jumpButton.remove();
    jumpButton = ui.hud.button({ corner: isLeftHanded ? "bottom-left" : "bottom-right", text: "Jump", onClick: jump });
};
ui.settings({
    items: [{ type: "toggle", key: "leftHanded", text: "Jump button at the left", value: false }],
    onChange: function (key, value) {
        if (key === "leftHanded") placeJumpButton(value);
    },
});

canvas.addEventListener("pointerdown", jump); // a tap anywhere on the game jumps too
window.addEventListener("keydown", function (event) {
    if (event.code === "Space" && !event.repeat) jump();
});

const fitCanvas = function () {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
};
window.addEventListener("resize", fitCanvas);
fitCanvas();

const draw = function () {
    const pixels = canvas.width / ui.width; // canvas px in one design px
    const ground = ui.height - 120;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(pixels, 0, 0, pixels, 0, 0);
    context.fillStyle = "#1e293b";
    context.fillRect(0, ground, ui.width, 120);
    context.fillStyle = "#22d3ee";
    context.beginPath();
    context.arc(ui.width / 2, ground - 40 - ball.y, 40, 0, Math.PI * 2);
    context.fill();
};

let lastTime = performance.now();
const frame = function (now) {
    const seconds = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (!ui.isPaused()) {
        ball.speed -= GRAVITY * seconds;
        ball.y = Math.max(0, ball.y + ball.speed * seconds);
        if (ball.y === 0) ball.speed = 0;
    }
    draw();
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

Read it from the bottom:

- **The loop and `draw()`** work in design px, as in chapter 8. The ground is always 120 design px high, at the bottom
  of the stage.
- **The keys, the canvas and the Jump button** all call `jump()`. A tap on the button stays in the layer: it does not
  jump twice.
- **`placeJumpButton()`** makes the button again in the other corner when the setting changes. `onChange` is called
  once at the start too, so the button is made there.
- **`uiScale: "auto"`** is the default; it is written here to be seen.
- **The `<meta name="viewport">`** has `viewport-fit=cover`: the page takes the whole screen of a phone, also behind
  the notch, and the layer keeps its parts out of it (below). The canvas has `touch-action: none`: a drag on the game
  does not scroll or zoom the page.

## Phones and uiScale

A game of 1280 x 720 on a phone of 844 x 390 CSS px is shown at a scale of about 0.54. A button of 52 design px
would be 28 px high: too small for a finger. `uiScale` grows the parts:

| `uiScale` | What |
|---|---|
| `"auto"` (the default) | On a small stage, the corners of the HUD and the content of the screens grow, so a button of 52 design px is at least 40 CSS px. The factor is `40 / (52 x scale)`, between 1 and 2.5, and smaller when the content would not fit the stage. On a computer it is 1. |
| A number | That factor always (still made smaller when the content would not fit) |
| `1` | The design size: nothing grows |

A HUD corner grows from its corner, a screen from its middle, the dialogue from the bottom. The picture of your game
does not change: only the layer. Your own objects in `ui.hud` (chapter 9) do not grow.

Four habits for a phone:

- Give every action a button or a tap: a phone has no Escape. The pause menu has its Menu button in a corner of the
  HUD (`button: "top-right"`, the default).
- Hold the screen sideways for a wide game. The browser can not lock the turn of the screen on every phone: a line on
  the title ("Turn your phone") helps.
- Full screen does not exist on an iPhone (the browser gives it only to a video): the item and the row `"fullscreen"`
  hide themselves there.
- Try the page on a phone in your network (`http://<your computer>:8080/`). The Gamepad API needs `https` or
  `localhost`, but touch and the screens work on `http` too.

## The safe area

A phone has a notch, round corners and a bar at the bottom. With `viewport-fit=cover` in the `<meta name="viewport">`,
the browser tells the page the safe area, and the layer keeps the HUD, the dialogue and the screens out of it, where
it covers the stage. Your canvas still goes to the edges.

`hudMargin` (default 24 design px) is the space between the HUD and the edges of the stage. The safe area is added to
it.

Without `viewport-fit=cover` the browser keeps the whole page in the safe area: nothing is under the notch, and
nothing needs to be.

## Speed

The layer is made so that a game loses no frame to it:

- **The HUD writes only on a change.** `set()` compares what it would show (the rounded number, the text of the
  format, the bar in design px, the ring in steps of 1 %) with what is shown, and returns. Call it every frame.
- **The screens are made when they open.** Nothing of a closed screen is on the page. `build` runs at every open,
  so keep it to making objects; load your data before.
- **One frame of its own.** The layer runs one `requestAnimationFrame`: it reads the pads and checks the place of the
  canvas (every 30 frames, `GameUI.RECT_CHECK_FRAMES`). It never draws on your canvas.

Measured in a headless Chrome on a Mac:

| | |
|---|---|
| the bundle, `game-ui.min.js` | 160 KB, about 50 KB gzipped |
| loading it | about 25 ms |
| `GameUI.attach()` | about 10 ms |
| a `set()` of the HUD with nothing to change | well under 1 µs |
| a `set()` that changes the HUD | under 1 µs (the browser draws it in its next frame) |
| opening the pause menu, the settings | about 1 to 2 ms (10 ms the first time) |

## Accessibility

- Every screen works with the keyboard alone, and with a pad alone.
- A screen is a `role="dialog"` with `aria-modal`, named by its title; a screen of your own by its `label`.
- The focus goes into a new screen and comes back to the item that opened it. Tab stays inside the top screen.
- A choice row is a `role="slider"` with its text as its value. A toggle row is a switch with its name.
- A notice is a `role="status"`: a screen reader says it. The numbers of the HUD are not read at every change.
- The dialogue gives a screen reader the whole page at once, not letter by letter.
- The root of the layer has the `lang` of its language (chapter 7).
- The two themes pass the contrast rules (chapter 7). The fades stop with `prefers-reduced-motion`.
- Every text is plain text.

## With an AI assistant

Two commands of the package help an AI assistant (Claude Code, Codex, Cursor, Copilot...) write and check your
game.

```
npx ozdenui-game agents
```

It writes the rules of ozdenui-game for an assistant into `AGENTS.md` of your project: the API, the rules, the
mistakes to avoid. A file you have keeps every line of its own: the rules go between two marks, and the next run
writes only that part again. `npx ozdenui-game agents CLAUDE.md` writes into `CLAUDE.md` (Claude Code reads it).
`--print` prints the part instead. Run it again after an update of the package.

```
npx ozdenui-game look index.html shot.png --press Escape --click "Settings"
```

It opens the page in a headless Chrome (or Edge, Chromium), does the presses in their order, saves a picture, and
prints every error and warning of the console with the line it came from. Then "the layer: found" or "not found".
The exit code is 1 when the page had an error or no layer. So an assistant can see what it made, and you can too.

| Option | What |
|---|---|
| `--size 1280x720` | The size of the window |
| `--wait 1` | Seconds after the load |
| `--press <key>` | A key: `Escape`, `Enter`, `Space`, `ArrowDown`, `Tab`, a letter... Any number, in order. |
| `--click "<text>"` | Clicks what shows that text (the layer first) |
| `--pad <button>` | A press of a fake gamepad: `a`, `b`, `start`, `up`, `down`, `left`, `right` |
| `--theme light` | Adds `?theme=light` to the address |
| `--mobile` | A phone: 390 x 844, touch, device scale 3 |

`look` needs Node 18 or newer and a Chrome, Edge or Chromium on the computer (`CHROME_PATH` names another one).
A Chrome that stops at its start (its sandbox in Docker or WSL) is started once more with `--no-sandbox`, and a line
says so. A page address works too: `npx ozdenui-game look https://example.com/my-game/`.

## A game made with basic.js

The bundle carries its own basic.js, closed inside it: your page never sees it. A game made with basic.js has its
own, and `dist/game-ui-layer.js` is the layer without it. Load basic.js (v26.11.10 or newer) and three components
of OzdenUI first:

```html
<link rel="stylesheet" href="basic/basic.css">
<script src="basic/basic.js"></script>
<script src="comp/smart-button.js"></script>
<script src="comp/slider.js"></script>
<script src="comp/toggle.js"></script>
<script src="https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui-layer.js"></script>
```

Then attach in `start()`, which basic.js calls when the page is ready:

```js
const start = function () {
    const ui = GameUI.attach("#game", { width: 1280, height: 720, id: "my-basic-game" });
    ui.pauseMenu();
};
```

`GameUI.bundled` is `false` there, and `GameUI.kit` gives the objects of your page. The rest is the same.

## The limits of v0.1

Not in this version:

- a screen to change the keys and the buttons of the pad
- an inventory with drag and drop
- labels that follow the objects of a 3D world
- a virtual joystick for touch
- a pixel-art theme, and the pictures of pad buttons in prompts (write "Press A" as text)
- a change of the theme at run time (it is chosen at attach)
- more than one layer on a page (a second `GameUI.attach()` detaches the first)

The built-in texts are English and Turkish; another language is a few lines (chapter 7).

The layer reads the "standard" mapping of the Gamepad API, as the browser gives it. The tests use a fake pad; v0.1
was tried with an Xbox Wireless Controller in Chrome on Windows 11, not with every real pad. A pad that the browser does not give in the "standard" mapping has its buttons
in another order: A, B and Start may be other buttons there.

## Finding a mistake

Open the console of the browser (F12). The layer writes every mistake there, in words, once.

**A warning** is a name or a value the layer does not know. It goes on with the default:

```
GameUI: ui.menu("title"): "titel" is not an option (title?)
GameUI: GameUI.attach(): "colours" is not an option (colors?)
GameUI: ui.menu("title"): the item "settings" is hidden: there is no settings screen (ui.settings() makes one)
GameUI: ui.hud.counter(): the corner "top-right" has a part "Score" already: call ui.hud.clear() before the HUD is made again (Ex: a new run of the game)
```

**An error that stops your code** is a value that would break the layer: a screen that does not exist, a settings row
without a key, a missing target:

```
GameUI: ui.open(): there is no screen "shpo" (ui.screen() makes one)
GameUI.attach(): the target is undefined: pass the game object or a function that returns the canvas (game.canvas is undefined right after new Phaser.Game(); pass game)
```

**An error in your function** (an event, an `onClick`, `onChange`, `build`) is a `console.error` that names the
place. The layer finishes its own step, so a mistake in `onPause` never leaves the game half paused. An error in
`build` closes that screen.

```
GameUI: the "pause" event: Cannot read properties of undefined (reading 'pause')
GameUI: ui.screen("shop"): build: offers is not defined
```

The first one is the usual `this` in `ui.onPause(function () { this.scene.pause(); })`: keep your scene in a
variable (chapter 8).

Three more places to look:

- `ui.top()` is the top screen and its data, `ui.pauseReasons()` tells why the game is paused (`"screen"`,
  `"hidden"`, or a reason of your own from `ui.pause(reason)`).
- `ui.isTakingInput()` tells whether the layer keeps the keys now.
- `npx ozdenui-game look` (above) prints the same warnings and errors without a browser window.

The [examples](https://github.com/bug7a/ozdenui-game/tree/main/examples) are whole games that pass their checks:
when your code does not work, put it next to theirs.
