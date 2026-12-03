# ozdenui-game — The Handbook

Menus, a pause screen, settings, a HUD and dialogue boxes over the canvas of your web game. One script, no
dependencies. It works with Phaser, PixiJS, three.js or a plain canvas, and every screen works with the mouse, touch,
the keyboard and a gamepad. This handbook teaches it step by step, for people who make games in JavaScript and have
never used basic.js.

*Türkçe: [ozdenui-game — El Kitabı](turkce/README.md)*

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
const ui = GameUI.attach(canvas, { id: "my-game" });
ui.pauseMenu(); // Escape, Start on a gamepad or the Menu button open it

let x = 0;
const frame = function () {
    if (!ui.isPaused()) x = (x + 4) % canvas.width; // the game stands still while a screen is open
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

## The chapters

| | Chapter | You learn |
|---|---|---|
| 1 | [The first layer](01-first-layer.md) | install, `GameUI.attach()`, `onPause` and `onResume`, the pause menu, how the layer works |
| 2 | [Screens](02-screens.md) | `ui.menu()`, the items, a title, a run and a game over with data, the stack, Escape and B, `ui.confirm()` |
| 3 | [Settings](03-settings.md) | the rows, `onChange` at the start and after a change, saved values, a volume on Web Audio |
| 4 | [The HUD](04-hud.md) | the corners, a bar, a counter, a timer, a ring, a text, a button, a notice; `set()` every frame |
| 5 | [Dialogue](05-dialogue.md) | a speaker and a portrait, pages, choices with `await`, the speed, a sound per letter, a branching talk |
| 6 | [Every input](06-input.md) | the keyboard, the mouse, touch, the gamepad, the focus ring, `ui.inputMode` for prompts, `ui.toDesign()`, UI sounds |
| 7 | [Looks](07-looks.md) | dark and light, the color tokens, a font of your own, the texts and the language, reduced motion |
| 8 | [Engines](08-engines.md) | Phaser, PixiJS, three.js, a plain canvas; the design size and the letterbox; Electron, Tauri, NW.js; itch.io |
| 9 | [A screen of your own](09-your-own-screen.md) | `ui.screen()`, the parts, `GameUI.kit`, a shop screen, `GameUI.extend()` |
| 10 | [Going further](10-going-further.md) | phones, the safe area, speed, accessibility, an AI assistant, `game-ui-layer.js`, the limits of v0.1, finding a mistake |

Read 1 and 2 in order: they are the whole idea. Then take the chapters you need.

## How to read it

- Every program that starts with `<!DOCTYPE html>` is a complete page: save it as a `.html` file and open it in a
  browser. It loads the script from the jsDelivr CDN, so it needs the internet the first time. The tests of the
  package run every one of them, so they stay true.
- A short piece of code (a call, a few lines) is a part of such a page.
- The examples of the package are longer games:
  [hello](https://github.com/bug7a/ozdenui-game/tree/main/examples/hello) (the first page of chapter 1),
  [star-courier](https://github.com/bug7a/ozdenui-game/tree/main/examples/star-courier) (a whole game on a plain canvas),
  [phaser](https://github.com/bug7a/ozdenui-game/tree/main/examples/phaser),
  [pixi](https://github.com/bug7a/ozdenui-game/tree/main/examples/pixi) and
  [three](https://github.com/bug7a/ozdenui-game/tree/main/examples/three). The chapters name them where they fit.
- A name in `code` is a name in JavaScript: `ui.menu`, `onClick`. The layer is made with
  [basic.js](https://bug7a.github.io/basic.js/), a small library of UI objects; you never need to learn it for the
  ready screens, and chapter 9 shows how to use it for a screen of your own.

## In one minute

- `const ui = GameUI.attach(canvas)` puts the layer over your canvas. Every size of the UI is in design px (1280 x 720
  by default), scaled to the canvas on the screen.
- A screen has a name. Make it once (`ui.menu("title", {...})`), open it when you need it (`ui.open("title")`).
- While a screen is open, the game is paused: `ui.onPause` and `ui.onResume` tell you, `ui.isPaused()` answers, and
  the game gets no key.
- Escape and the Start button of a gamepad open the pause menu (`ui.pauseMenu()`); Escape and B go back.
- A HUD part is made once and set every frame: it writes to the page only when what it shows changes.
- `await ui.dialogue({...})` gives the choice of the player.
- The mouse, touch, the keyboard and a gamepad work on every screen, with nothing to write.
