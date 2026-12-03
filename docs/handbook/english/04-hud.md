# 4. The HUD

The HUD shows the state of the run over the game: the hull, the score, the time, a cooldown. Its parts sit in the
corners of the stage, on a soft chip that reads over any picture.

## Every part at once

A ship flies by itself. Its hull goes down, the time and the score go up, and Space makes it dash.

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>HUD</title>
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
const HULL_MAX = 100;
const HULL_LOSS = 6; // a second
const DASH_SECONDS = 3; // the time a dash needs to charge
const POINTS_PER_SECOND = 10;
const ship = { x: 640, time: 0, points: 0, hull: HULL_MAX, charge: 1 };

const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "hud-demo" });
ui.pauseMenu(); // its Menu button is a part of the HUD too: top-right

// *** THE PARTS: made once
const hull = ui.hud.bar({ label: "HULL", max: HULL_MAX }); // top-left
const clock = ui.hud.timer({ format: "m:ss" }); // top
const score = ui.hud.counter({ label: "Score" }); // top-right, under the Menu button
const dash = ui.hud.ring({ label: "DASH" }); // bottom-left
ui.hud.text({ corner: "bottom", text: "Space: dash" });
ui.hud.button({
    corner: "bottom-right",
    text: "Repair",
    onClick: function () {
        ship.hull = HULL_MAX;
        ui.hud.notice("Hull repaired", { tone: "good" });
    },
});

// While a screen is open, this listener gets no key: the layer keeps it
window.addEventListener("keydown", function (event) {
    if (event.code !== "Space" || event.repeat || ship.charge < 1) return;
    ship.charge = 0;
    ship.points += 50;
    ui.hud.notice("Dash! +50");
});

const update = function (seconds) {
    ship.time += seconds;
    ship.points += POINTS_PER_SECOND * seconds;
    ship.hull = Math.max(ship.hull - HULL_LOSS * seconds, 0);
    ship.charge = Math.min(ship.charge + seconds / DASH_SECONDS, 1);
    ship.x = 640 + Math.sin(ship.time) * 440;
    if (ship.hull === 0) {
        ship.hull = HULL_MAX;
        ui.hud.notice("Hull lost: a new ship", { tone: "bad" });
    }
};

// Every frame: a part writes to the page only when what it shows changes
const updateHud = function () {
    hull.set(ship.hull);
    clock.set(ship.time);
    score.set(Math.floor(ship.points));
    dash.set(ship.charge);
};

const draw = function () {
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = (ship.charge < 0.2) ? "#ffffff" : "#f1c74a"; // white just after a dash
    context.beginPath();
    context.moveTo(ship.x, 330);
    context.lineTo(ship.x + 40, 410);
    context.lineTo(ship.x - 40, 410);
    context.fill();
};

let lastTime = performance.now();
const frame = function (now) {
    const seconds = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (!ui.isPaused()) update(seconds);
    updateHud();
    draw();
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

Read it from the bottom:

- **`updateHud()`** runs every frame and sets every part. A part compares what it would show with what it shows,
  and writes to the page only when it changes: the timer once a second, the bar when its fill moves by a whole pixel.
  Your code does not need to know when something changed.
- **`window.addEventListener("keydown", ...)`** is the game's own key. While the pause menu is open, the layer keeps
  the keys, so Space does not dash under the menu.
- **`ui.hud.notice(text, { tone })`** shows a short message at the top for 1.6 seconds. A new notice takes the place of
  the one on the screen.
- **`ui.hud.button({...})`** is the only part that takes a click (and the Menu button of the pause menu). A click on
  any other part, or on an empty place, goes to the game.
- **`ui.hud.bar()`, `timer()`, `counter()`, `ring()`, `text()`** make the parts, once, at the start. Each returns an
  object with `set()`.

The ship of [examples/star-courier](https://github.com/bug7a/ozdenui-game/tree/main/examples/star-courier) has the same
HUD in a whole game.

## The corners

```text
top-left              top              top-right
left                                       right
bottom-left          bottom          bottom-right
```

- Every maker takes a `corner`; each has its own default (below).
- The parts of one corner stack: in a top corner the next part goes under the first, in a bottom corner over it, 12 px
  apart. The counter above is under the Menu button of the pause menu.
- The HUD keeps 24 design px from the edges of the stage (the `hudMargin` option of `GameUI.attach`), and on a phone
  it keeps clear of the notch (chapter 10).
- With the default `fit: "expand"`, the corners are the corners of the canvas, whatever its shape.

## The parts

| Maker | Corner | Options | Returns |
|---|---|---|---|
| `ui.hud.bar(o)` | `"top-left"` | `label`, `value` (= `max`), `max` (`100`), `width` (`240`), `color`, `lowColor`, `low` (`0.25`), `showValue` (`true`), `format(value, max)` | `{ set(value), setMax(max), value, max, box, remove() }` |
| `ui.hud.counter(o)` | `"top-right"` | `label`, `value` (`0`), `format(value)` | `{ set(value), add(amount), value, box, remove() }` |
| `ui.hud.timer(o)` | `"top"` | `label`, `value` (seconds, `0`), `format` (`"m:ss"`, `"mm:ss"`, `"s"` or a function) | `{ set(seconds), value, box, remove() }` |
| `ui.hud.ring(o)` | `"bottom-left"` | `label`, `value` (`0` ... `1`), `size` (`64`), `color`, `readyColor` | `{ set(value), value, box, remove() }` |
| `ui.hud.text(o)` | `"top-left"` | `text` | `{ set(text), box, remove() }` |
| `ui.hud.button(o)` | `"top-right"` | `text`, `onClick` | `{ box, remove() }` |
| `ui.hud.notice(text, o)` | `"top"` | `time` (`1600` ms), `tone` (`"info"`, `"good"`, `"bad"`) | nothing |

Every maker takes `corner` too.

- **bar**: a value out of `max`. Under `low` (a part of `max`: 0.25 is a quarter) it takes `lowColor`, the bad color
  of the theme. `showValue: false` hides the number next to it; `format` writes it
  (`function (value, max) { return Math.round(value) + " / " + max; }`). `setMax()` changes the max (an upgrade).
- **counter**: a number, rounded. `add()` adds one, `add(10)` adds ten. `format` writes it: `"x" + value`.
- **timer**: the game counts the time and sets it, in seconds; the timer only writes it. `"m:ss"` is `1:05`,
  `"mm:ss"` is `01:05`, `"s"` is `65`. A function writes it as you like. It counts down as well as up: set the
  seconds that are left.
- **ring**: how full a thing is, from 0 to 1: a cooldown, a charge. At 1 it takes `readyColor`, the good color of the
  theme. It is drawn again in steps of 1 %.
- **text**: one line (a `\n` is not a new line on the HUD): a hint of the controls, the name of the level.
- **button**: for the mouse and touch. It never keeps the focus, so the next Space or Enter goes to the game, not to
  it.
- **notice**: a short message that goes away by itself. It is not an object: call `ui.hud.notice()` again for the next
  one.

Every text of the HUD is plain text, never HTML.

## set() every frame

```js
// every frame
hull.set(ship.hull);
clock.set(level.seconds);
dash.set(1 - ship.cooldown / COOLDOWN);
```

This is the way to use the HUD: one `set()` for every part in your loop. A call that changes nothing costs almost
nothing, so there is no need for "if it changed" code. Make the parts once; never make a part in the loop.

## Hiding, removing, clearing

| Call | What |
|---|---|
| `ui.hud.visible = 0` | Hides the whole HUD (`1` shows it): a title screen, a cut scene |
| `part.box.visible = 0` | Hides one part (`box` is its chip, a basic.js Box) |
| `part.remove()` | Takes one part off the HUD |
| `ui.hud.clear()` | Removes every part and the notice; the Menu button of the pause menu stays |

A new run that makes its parts again calls `ui.hud.clear()` first. Phaser runs `create()` again when a scene restarts:
without `clear()`, a second HULL bar would stack under the first one. (A part made with the label of a part still in
the same corner is a warning in the console.)

```js
const startRun = function () {
    ui.hud.clear();
    hull = ui.hud.bar({ label: "HULL" });
    score = ui.hud.counter({ label: "Score" });
};
```

`ui.hud` is a basic.js Box over the stage, under the screens: chapter 9 puts objects of your own on it.

## Next

[Chapter 5: Dialogue](05-dialogue.md): a talk with a portrait, pages and choices.
