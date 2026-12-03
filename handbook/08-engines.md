# 8. Engines

The layer needs one thing of your game: the element it draws in. It follows the rectangle of that element on the
page and asks the engine for nothing else. This chapter shows the four usual ways, the design size of the layer, and
where a game goes after it: a desktop build and itch.io.

## A canvas of any shape

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Any shape</title>
    <style>
        html, body { margin: 0; height: 100%; overflow: hidden; background: #0b1020; }
        canvas { display: block; width: 100vw; height: 100vh; }
    </style>
</head>
<body>
    <canvas id="game"></canvas>
    <script src="https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui.min.js"></script>
    <script>
/* Bismillah */
const DESIGN = { width: 1280, height: 720 };
const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
let angle = 0;

// fit "expand" (the default): 1280 x 720 fits in the window, and the other side grows
const ui = GameUI.attach(canvas, { width: DESIGN.width, height: DESIGN.height, id: "engines-chapter" });
ui.pauseMenu();
ui.hud.counter({ corner: "top-left", label: "Score", value: 120 });
ui.hud.bar({ corner: "bottom-right", label: "Fuel", value: 70 });
const sizeText = ui.hud.text({ corner: "bottom-left", text: "" });

// The canvas in device px (sharp on any screen)
const fitCanvas = function () {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
};
window.addEventListener("resize", fitCanvas);
fitCanvas();

const showSize = function () {
    sizeText.set("The stage: " + Math.round(ui.width) + " x " + Math.round(ui.height) + " design px");
};
ui.on("resize", showSize);
showSize();

// The game draws in design px too: one design px is canvas.width / ui.width px of the canvas
const draw = function () {
    const pixels = canvas.width / ui.width;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(pixels, 0, 0, pixels, 0, 0);
    // The design size in the middle of the stage: the part every shape of window shows
    context.strokeStyle = "rgba(255, 255, 255, 0.25)";
    context.lineWidth = 2;
    context.strokeRect((ui.width - DESIGN.width) / 2, (ui.height - DESIGN.height) / 2, DESIGN.width, DESIGN.height);
    context.fillStyle = "#22d3ee";
    context.beginPath();
    context.arc(ui.width / 2 + Math.cos(angle) * 200, ui.height / 2 + Math.sin(angle) * 200, 24, 0, Math.PI * 2);
    context.fill();
};

const frame = function () {
    if (!ui.isPaused()) angle += 0.02;
    draw();
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

Make the window wide, then tall. The HUD stays in the corners of the window, and the frame of 1280 x 720 stays whole
in the middle.

Read it from the bottom:

- **`draw()`** works in design px, as the layer does: `canvas.width / ui.width` is the number of canvas px in one
  design px. The frame is the design size; the stage around it is what a wider or a taller window adds.
- **`ui.on("resize", showSize)`**: the stage got another size in design px. `ui.width` and `ui.height` are the stage
  now.
- **`fitCanvas()`** gives the canvas as many pixels as the screen shows. The layer does not care: it follows the
  rectangle of the canvas on the page, not its pixels.
- **`GameUI.attach(canvas, { width: 1280, height: 720 })`**: the design size. Every size of the UI is in these px.

## The target

`GameUI.attach(target, options)` takes the element of your game in one of these forms:

| Target | Example | When |
|---|---|---|
| An element | `GameUI.attach(canvas)` | A canvas you made, a `<div>` of the game |
| A CSS selector | `GameUI.attach("#game")` | The element is in the HTML |
| A function | `GameUI.attach(function () { return game.canvas; })` | The element comes later |
| An engine object | `GameUI.attach(game)`, `GameUI.attach(app)`, `GameUI.attach(renderer)` | A Phaser game, a PixiJS application, a three.js renderer |

A selector, a function or an engine object is asked again every frame until it gives an element. Until then the
layer is hidden, but you can already make the screens and the HUD. `undefined` or `null` throws at once: the usual
mistake is `GameUI.attach(game.canvas)` right after `new Phaser.Game()`.

The layer follows the element when it moves or changes its size (a resize, a scroll, full screen). After you move it
by code, `ui.place()` measures it again at once.

| Engine | Target | `ui.onPause` | `ui.onResume` |
|---|---|---|---|
| Phaser 3, 4 | `game` | `scene.scene.pause()` | `scene.scene.resume()` and `scene.input.keyboard.resetKeys()` |
| PixiJS 8 | `app` (after or before `await app.init()`) | `app.ticker.stop()` | `app.ticker.start()` |
| three.js | `renderer.domElement` or `renderer` | `renderer.setAnimationLoop(null)` | `renderer.setAnimationLoop(draw)` |
| A plain canvas | the canvas | your loop asks `ui.isPaused()` | |

## Phaser

```js
let play = null; // the scene, when Phaser made it

class PlayScene extends Phaser.Scene {
    create() {
        play = this;
        // ... your game
    }
}

const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game",
    width: 1280,
    height: 720,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: PlayScene,
});

// The game object, not game.canvas: Phaser makes its canvas when the page is ready
const ui = GameUI.attach(game, { width: 1280, height: 720, id: "my-phaser-game" });
ui.onPause(function () {
    if (play) play.scene.pause();
});
ui.onResume(function () {
    if (!play) return;
    play.scene.resume();
    play.input.keyboard.resetKeys(); // a key let go during the pause must not stay down
});
ui.pauseMenu();
```

- **The canvas timing.** In a classic `<script>`, Phaser makes its canvas when the page is ready
  (`DOMContentLoaded`). Right after `new Phaser.Game()`, `game.canvas` is still `undefined`. Pass `game`: the layer
  asks it for its canvas every frame until it is there.
- **No `this` in `onPause`.** `ui.onPause(function () { this.scene.pause(); })` does not work: `this` is not your
  scene. Keep the scene in a variable, as above.
- **Pause the scene, not the game.** A paused scene stops its update, its physics, its tweens and its timers. The
  layer keeps working: it has its own frame.
- **Size.** `Phaser.Scale.FIT` keeps the canvas in the shape of 1280 x 720; `Phaser.Scale.RESIZE` gives it the
  window. The layer follows both (with `fit: "expand"`).
- **Full screen.** The item and the row `"fullscreen"` put the page in full screen, and the layer goes with it.
  Phaser's `scale.startFullscreen()` puts its parent element in full screen; the layer moves into that element.
- **The pad.** While a screen is open your scene is paused, so it reads no pad. A screen that does not pause (a
  title with `pauses: false`) needs `if (ui.isTakingInput()) return;` before the pad code of the scene.

The example [Glowseed Garden](https://github.com/bug7a/ozdenui-game/tree/main/examples/phaser) is a whole Phaser 4
game with every part of the layer: a title over the living garden, a briefing, a HUD, a shop, saved settings.

## PixiJS 8

```js
let speed = 5;
const app = new PIXI.Application();
await app.init({ resizeTo: window, background: 0x0b1020, resolution: window.devicePixelRatio, autoDensity: true });
document.body.appendChild(app.canvas);

const ui = GameUI.attach(app, { width: 1280, height: 720, id: "my-pixi-game" });
ui.onPause(function () { app.ticker.stop(); });
ui.onResume(function () { app.ticker.start(); });
ui.pauseMenu();
ui.settings({
    items: [{ type: "slider", key: "speed", text: "Speed", value: 5 }],
    onChange: function (key, value) {
        speed = value;
        if (ui.isPaused()) app.render(); // the ticker stands still: one frame shows the change under the menu
    },
});
```

- PixiJS 8 has its canvas only after `await app.init()`. `GameUI.attach(app)` works before it too: the layer waits.
- `resizeTo: window` gives the canvas the window: `fit: "expand"` (the default) keeps the HUD in its corners.
- A stopped ticker draws nothing. A setting changed under the pause menu shows after `app.render()`.

Example: [pixi](https://github.com/bug7a/ozdenui-game/tree/main/examples/pixi), shapes that move; a click, Space or
A adds more.

## three.js

In a module script (`<script type="module">`, with an import map or a bundler):

```js
import * as THREE from "three";

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);

// The design size, never renderer.domElement.width (the window times devicePixelRatio)
const ui = GameUI.attach(renderer.domElement, { width: 1280, height: 720, id: "my-three-game" });
const timer = ui.hud.timer({ label: "Time" });
let seconds = 0;
let lastTime = null;

const draw = function (time) {
    if (lastTime !== null) seconds += (time - lastTime) / 1000;
    lastTime = time;
    timer.set(seconds);
    renderer.render(scene, camera);
};
ui.onPause(function () { renderer.setAnimationLoop(null); });
ui.onResume(function () {
    lastTime = null; // the time of the pause is not time of the game
    renderer.setAnimationLoop(draw);
});
renderer.setAnimationLoop(draw);
ui.pauseMenu();
```

- `renderer.domElement` has as many pixels as the screen shows (2560 x 1440 for a window of 1280 x 720 on a Retina
  screen). The layer follows its rectangle on the page, so the design size stays 1280 x 720.
- `GameUI.attach(renderer)` works too: the layer takes its `domElement`.
- `renderer.setAnimationLoop(null)` stops the loop. Under the menu the last picture stays.

Example: [three](https://github.com/bug7a/ozdenui-game/tree/main/examples/three), a knot that spins, with a timer
on the HUD.

## A plain canvas

Your loop asks the layer, as in the program at the top of this chapter:

```js
const frame = function (now) {
    if (!ui.isPaused()) update(now);
    draw();
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
```

The picture is drawn on every frame, so a setting changed under the menu shows at once. Example:
[star-courier](https://github.com/bug7a/ozdenui-game/tree/main/examples/star-courier), a whole game on a plain
canvas: a title, a briefing, a HUD, a game over with the best score.

## The design size and the letterbox

`width` and `height` are the **design size**: the size you draw your UI in. A button is 52 design px high, a title 56.
The layer scales the design size onto the element. They are not the pixels of the canvas, and they need not be its
size: they are the size you think in.

`fit` tells what happens when the element has another shape:

| | `fit: "expand"` (the default) | `fit: "contain"` |
|---|---|---|
| The stage | The shape of the element. The design size fits in it, the other side grows. | The shape of the design size, in the middle of the element |
| On a wider window | The stage is wider than 1280: the HUD goes to the real corners | Bars at the sides (a letterbox): the stage stays 1280 x 720 |
| `ui.width`, `ui.height` | Change; the `"resize"` event tells | Always the design size |
| The design size | Any shape works | Give it the shape of your canvas |
| For | A game that takes the window (Phaser RESIZE, PixiJS `resizeTo`, three.js) and most games | A field of a fixed shape, with the HUD on the field, not in the bars |

With `fit: "contain"`, width and height are the **shape** of the canvas, not its pixels. A 4:3 game:

```js
const ui = GameUI.attach(canvas, { width: 1024, height: 768, fit: "contain" });
```

When the element differs from that shape by more than 2 %, the console says so once (`GameUI.ASPECT_TOLERANCE`).

`ui.scale()` is the size of one design px in CSS px now. `ui.toDesign()` and `ui.toScreen()` turn points between the
window and the design (chapter 6).

## Desktop: Electron, Tauri, NW.js

A game for Steam or a desktop store is a web page in a window. The layer works there as on the web. Four things to
know:

**Ship the file.** A desktop game must start without the internet. Put `dist/game-ui.min.js` of the package next to
your game, or load it from `node_modules`:

```
npm install ozdenui-game
```

```html
<script src="node_modules/ozdenui-game/dist/game-ui.min.js"></script>
```

With a bundler (Vite, webpack, esbuild): `import GameUI from "ozdenui-game";`.

**The Content-Security-Policy.** The page of the Electron quick start has `default-src 'self'`: no script from
another address (the CDN), no inline `<script>`, no inline `<style>`, no `data:` picture. The layer needs none of
them: its CSS goes into the adopted style sheets of the document. Put your own code in a `.js` file. The `nonce`
option is only for an old engine without adopted style sheets, when your policy gives a nonce.

**Full screen.** The item and the row `"fullscreen"` use the Fullscreen API of the page; they hide themselves where
the web view can not (`ui.fullscreen.isAvailable()`). A desktop game often uses the window of its shell instead. A
toggle row of your own does it:

```js
ui.settings({
    items: [{ type: "toggle", key: "fullWindow", text: "Full screen", value: true }],
    onChange: function (key, value) {
        if (key === "fullWindow") window.shell.setFullScreen(value); // your bridge to the window of Electron or Tauri
    },
});
```

A "Quit" item closes the window: `window.close()` in Electron and NW.js, the window API of Tauri there.

**The gamepad.** Electron and NW.js are Chromium: the Gamepad API is there. Tauri uses the web view of the system
(WebView2 on Windows, WebKit on a Mac and on Linux): try a pad on every system you ship to.

Saved data (`ui.storage`, the settings) lives in the `localStorage` of the app. Give an `id` (below): the folder of
an install can change, the `id` does not.

## itch.io

An HTML game on itch.io is a zip with `index.html` at its root. Put `game-ui.min.js` in the zip too, or keep the CDN
line.

**The `id` option.** Every HTML game on itch.io runs on the same origin, and its address changes at every upload. The
saved data of the layer is under the `id` of the game. Without it, the `id` is the title of the page: a title with a
version in it loses the settings at the next upload. Give a fixed name:

```js
const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "moon-garden" });
```

**The frame.** itch.io shows the game in an `<iframe>` of another origin. Chrome gives a pad to such a frame.
Firefox gives it only when the frame has `allow="gamepad"`. In a page of your own that embeds the game, write it,
with full screen:

```html
<iframe src="https://example.com/my-game/" width="1280" height="720" allow="gamepad; fullscreen"></iframe>
```

On itch.io the frame is theirs: try your game there in Firefox before a jam ends.

**Keys.** The frame gets the keys after the player clicked in it. A title screen with a Play button asks for that
click by itself.

**Full screen.** A frame that does not allow full screen has no "fullscreen" item and row: they hide themselves.
The embed options of itch.io have a full screen button of their own.

## Next

[Chapter 9: A screen of your own](09-your-own-screen.md): `ui.screen`, the parts, the objects of basic.js, a shop.
