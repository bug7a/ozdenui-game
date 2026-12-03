# 6. Every input

Every screen of the layer works with the mouse, touch, the keyboard and a gamepad. You write nothing for it. Your
game keeps its own input as it is. This chapter tells what the layer takes, what your game gets, and how to use the
rest: prompts, a click in design px, sounds.

## A ship for every hand

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Every input</title>
    <style>
        body { margin: 0; height: 100vh; display: grid; place-items: center; background: #05070c; }
        canvas { width: min(100vw, 100vh * 16 / 9); aspect-ratio: 16 / 9; touch-action: none; }
    </style>
</head>
<body>
    <canvas id="game" width="1280" height="720"></canvas>
    <script src="https://cdn.jsdelivr.net/npm/ozdenui-game@0.1/dist/game-ui.min.js"></script>
    <script>
/* Bismillah */
const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
const ship = { x: 640, y: 360, speed: 420, target: null }; // speed: px per second
const keysDown = new Set();
const HINTS = {
    mouse: "Click where the ship should go. Escape pauses.",
    touch: "Tap where the ship should go.",
    keys: "Arrows or WASD move the ship. Escape pauses.",
    pad: "The left stick moves the ship. Start pauses.",
};

// A short beep for the menus (Web Audio). The browser plays nothing before the first click or key.
let audio = null;
const unlockAudio = function () {
    if (!audio) audio = new AudioContext();
};
window.addEventListener("pointerdown", unlockAudio, true);
window.addEventListener("keydown", unlockAudio, true);
const beep = function (frequency) {
    if (!audio) return;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0.05, audio.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.1);
    tone.connect(volume).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + 0.1);
};

// THE LAYER
const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "input-chapter" });
ui.pauseMenu();
ui.settings({
    items: [{ type: "slider", key: "speed", text: "Ship speed", value: 6, min: 1, max: 10 }],
    onChange: function (key, value) { ship.speed = value * 70; },
});
const hint = ui.hud.text({ corner: "bottom", text: HINTS[ui.inputMode] });
ui.on("input", function (mode) { hint.set(HINTS[mode]); });
ui.on("focus", function () { beep(660); });
ui.on("press", function () { beep(990); });

// THE KEYS: while a screen is open the game gets no keydown (the keyups still come)
window.addEventListener("keydown", function (event) { keysDown.add(event.code); });
window.addEventListener("keyup", function (event) { keysDown.delete(event.code); });
window.addEventListener("blur", function () { keysDown.clear(); });

// THE POINTER: a press on an empty place of the layer reaches the canvas
canvas.addEventListener("pointerdown", function (event) {
    ship.target = ui.toDesign(event.clientX, event.clientY);
});

// THE PAD: the game reads it itself while it plays (Start is the layer's)
const readStick = function () {
    const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
    const pad = pads.find(function (found) { return found && found.mapping === "standard"; });
    if (!pad || ui.isTakingInput()) return { x: 0, y: 0 };
    const deadZone = 0.2;
    return {
        x: (Math.abs(pad.axes[0]) > deadZone) ? pad.axes[0] : 0,
        y: (Math.abs(pad.axes[1]) > deadZone) ? pad.axes[1] : 0,
    };
};

const isDown = function (...codes) {
    return codes.some(function (code) { return keysDown.has(code); });
};

const move = function (seconds) {
    const stick = readStick();
    let dx = stick.x;
    let dy = stick.y;
    if (isDown("ArrowLeft", "KeyA")) dx -= 1;
    if (isDown("ArrowRight", "KeyD")) dx += 1;
    if (isDown("ArrowUp", "KeyW")) dy -= 1;
    if (isDown("ArrowDown", "KeyS")) dy += 1;
    if (dx || dy) ship.target = null; // the keys and the stick win over a click
    if (ship.target) {
        const distance = Math.hypot(ship.target.x - ship.x, ship.target.y - ship.y);
        if (distance < 4) ship.target = null;
        else {
            dx = (ship.target.x - ship.x) / distance;
            dy = (ship.target.y - ship.y) / distance;
        }
    }
    ship.x = Math.min(Math.max(ship.x + dx * ship.speed * seconds, 20), 1260);
    ship.y = Math.min(Math.max(ship.y + dy * ship.speed * seconds, 20), 700);
};

const draw = function () {
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, 1280, 720);
    context.fillStyle = "#22d3ee";
    context.beginPath();
    context.arc(ship.x, ship.y, 20, 0, Math.PI * 2);
    context.fill();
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

- **The loop** moves the ship only when `ui.isPaused()` is false. The pause menu and the settings pause the game.
- **`readStick()`** reads the pad with the Gamepad API of the browser, as any game does. `ui.isTakingInput()` is true
  while a screen is open: then the stick of the game does nothing (a screen with `pauses: false`, as a title, does
  not pause the game, so this line matters there).
- **`canvas.addEventListener("pointerdown", ...)`**: a click on an empty place goes through the layer to the canvas.
  A click on a button of the layer never does. `ui.toDesign()` turns the point of the window into design px: here
  the px of the canvas, because the canvas has the design size.
- **The keys** go into a `Set` on `keydown` and leave it on `keyup`. While a screen is open, the layer keeps every
  keydown, but lets the keyups through: a key held when the pause opened is not stuck down after it.
- **`ui.on("focus", ...)` and `ui.on("press", ...)`** play a beep when the focus moves (an arrow, the stick) and
  when a button is pressed.
- **`ui.on("input", ...)`** changes the hint at the bottom when the player takes another input. `ui.inputMode` is
  the input used last.

## Who gets what

| Input | While the game plays | While a screen is open |
|---|---|---|
| Keys | Every key goes to the game. Only Escape opens the pause screen, when there is one (`ui.pauseMenu()`). | The layer keeps every keydown. The keyups go to the game. |
| Mouse, touch | The empty places of the layer let the pointer through. A press on a HUD button stays in the layer. | The cover of the screen keeps the pointer, also a `"transparent"` one. |
| Gamepad | The game reads it. The layer uses only Start. | The layer moves the focus and presses. The game should not act: check `ui.isTakingInput()`. |

Two details for the keys:

- The layer stops the keys of a screen before the **bubble phase** of `window` and `document`, the default of
  `addEventListener` and of every engine. A listener with `capture: true` on `window` may still see them; keep such
  a listener for things like unlocking the audio.
- A press on the UI (`pointerdown`, `mousedown`, `touchstart`, `click`, `dblclick`, `wheel`, `contextmenu`) stops at
  the root of the layer, so a tap-to-jump game does not jump on "Try again". The moves and the releases go on: a drag
  of the game that ends over a button still ends.

## The keyboard

| Key | On a screen |
|---|---|
| Arrows | Move the focus to the nearest item in that direction. On a slider, a toggle or a choice, left and right change its value. |
| Enter, Space | Press the focused item |
| Escape | Back: the screen closes. Nothing on a screen with `root: true` or `back: false`, nor in a dialogue. |
| Tab, Shift+Tab | The next or the previous item, round the screen |

A held key does not press twice: a repeated keydown is never a press. Only the arrows repeat. For 200 ms after a
screen opens it ignores presses (`GameUI.PRESS_GUARD_MS`): the Enter that opened it, held a moment, does not pick its
first item.

A key or a direction held in the game never moves the focus of a screen that opens over it (an arrow that steered the
ship does not run down the pause menu); a new press does. The arrows skip an item that a scrolling list has hidden,
and the focused item is scrolled into view inside its list (the page itself never scrolls).

## The gamepad

Every connected pad works, with the "standard" mapping of the browser.

| Button (standard mapping) | On a screen | While the game plays |
|---|---|---|
| D-pad, left stick | Move the focus. A held direction repeats after 400 ms, then every 120 ms. | The game's |
| A (button 0) | Press, as Enter | The game's |
| B (button 1) | Back, as Escape | The game's |
| Start (button 9) | Closes the pause screen. On a `root` screen it presses the focused item. | Opens the pause screen |
| Every other button | Nothing | The game's |

- The Gamepad API needs a secure page: `https://` or `http://localhost`. A page on `http://` from another computer
  of your network gets no pad.
- The browser shows a pad to the page only after its first press. A pad plugged in during the game works at once.
- `ui.on("padconnect", fn)` and `ui.on("paddisconnect", fn)` tell you when a pad comes and goes (`fn(gamepad)`).
- When the last pad is unplugged while the game plays, the pause screen opens. `pauseWhenPadLost: false` in
  `GameUI.attach()` turns that off.
- `gamepad: false` in `GameUI.attach()`: the layer never reads a pad.
- The browser does not count a pad press as a click of the player. So full screen can not start from a pad: the layer
  shows a notice ("Full screen needs a click or a key").

## Mouse and touch

A button shows the hover of the mouse. A tap is a click. A settings list taller than the screen scrolls with the
wheel or a drag. The root of the layer has `touch-action: manipulation` and no text selection: no double-tap zoom and
no long-press menu on a phone. Your canvas still needs its own CSS for its own touch (`touch-action: none` above, so a
drag of the game does not scroll the page).

## The focus ring

The focused item has a ring: 3 px, outside it, in the `accent` color of the theme (chapter 7). The ring shows only
after a key or a pad button. A click or a tap hides it, and the next arrow brings it back. There is exactly one ring,
the layer's.

The focus starts on the first item of a new screen, or on the item with `focus: true`. When a screen closes, the
focus goes back to the item that opened it. When the last screen closes, it goes back to what had it before (the
canvas, the page), never to a button of the HUD.

## Prompts that fit the input

`ui.inputMode` is `"mouse"`, `"touch"`, `"keys"` or `"pad"`: the input used last. It follows the pad also while the
game plays. At the start it is `"touch"` on a touch screen, else `"mouse"`. The `"input"` event tells every change:

```js
const PROMPTS = { mouse: "Click to start", touch: "Tap to start", keys: "Press Enter", pad: "Press A" };
const prompt = ui.hud.text({ corner: "bottom", text: PROMPTS[ui.inputMode] });
ui.on("input", function (mode) { prompt.set(PROMPTS[mode]); });
```

A text of a screen can follow it too. A function of data is asked at every open:

```js
ui.menu("help", {
    title: "How to play",
    text: function () { return (ui.inputMode === "pad") ? "The stick moves, A jumps." : "Arrows move, Space jumps."; },
    items: ["back"],
});
```

## A key or a button held when a menu closes

The player presses Enter or A on "Resume". The game would see that key or button still down in its next frame. So
the layer waits: the game goes on only after the key or the button that closed the last screen is let go (at most
500 ms, `GameUI.RELEASE_WAIT_MS`).

Two habits keep a game clean after a pause:

```js
// Phaser (scene is your scene): a paused scene reads no key, so a key let go during the pause would stay down in it
ui.onResume(function () {
    scene.scene.resume();
    scene.input.keyboard.resetKeys();
});
```

```js
// A game that acts on "A is down now and was not down before": count A as down at the resume
let wasPadA = false;
ui.onResume(function () { wasPadA = true; });

const readJump = function (pad) {
    const isPadA = pad.buttons[0].pressed;
    const isNewPress = isPadA && !wasPadA;
    wasPadA = isPadA;
    return isNewPress;
};
```

## Where the player clicked

The layer works in design px (chapter 8). Your game often does too: a canvas of 1280 x 720 shown at any size.
`ui.toDesign(clientX, clientY)` turns a point of the window into design px; `ui.toScreen(x, y)` turns it back:

```js
canvas.addEventListener("pointerdown", function (event) {
    const point = ui.toDesign(event.clientX, event.clientY);
    console.log("design px:", point.x, point.y);
});
const corner = ui.toScreen(1280, 720); // the bottom right of the design, in px of the window
console.log(corner.x, corner.y);
```

With `fit: "contain"` (the letterbox) a point outside the design gives a value under 0 or over the design size.

## Sounds for the menus

The layer plays no sound: you choose them. These events are made for it:

| Event | When | A sound of |
|---|---|---|
| `"focus"` | The focus moved by a key or the pad (`fn(element)`) | a tick |
| `"press"` | An item was pressed (`fn(item, screen)`) | a click |
| `"open"` | A screen opened (`fn(screen)`) | a whoosh |
| `"back"` | A screen went back by Escape, B or a Back item (`fn(screen)`) | a soft click |
| `"pause"`, `"resume"` | The game stops, the game goes on | the music down, up |

`ui.on()` returns a function that removes the listener:

```js
const stopTicks = ui.on("focus", function () { tick.play(); });
stopTicks(); // no more ticks
```

Unlock the audio of the browser in a capture listener, as the program above does: the layer stops a press on its
buttons at its root, so a listener in the bubble phase never hears the first click on "Play".

## Next

[Chapter 7: Looks](07-looks.md): the two themes, your colors, a font, the texts and the language.
