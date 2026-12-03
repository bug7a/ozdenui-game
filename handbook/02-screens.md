# 2. Screens

A screen is a page of the UI over the game: a title, a pause menu, a game over, the settings. Every screen has a
name. You make it once, at the start, and open it by its name when the game needs it.

## A title, a run and a game over

A small game: hit the circle as often as you can in 10 seconds. It has a title screen, a pause menu and a game over
that shows the score of the run.

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Click Rush</title>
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
const RUN_SECONDS = 10;
const TARGET_RADIUS = 48;
const run = { timeLeft: 0, x: 640, y: 360 };

const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "click-rush" });
const score = ui.hud.counter({ label: "Score" }); // the HUD: chapter 4
const clock = ui.hud.timer({ format: "s" });

const moveTarget = function () {
    run.x = TARGET_RADIUS + Math.random() * (canvas.width - 2 * TARGET_RADIUS);
    run.y = TARGET_RADIUS + Math.random() * (canvas.height - 2 * TARGET_RADIUS);
};

const startRun = function () {
    run.timeLeft = RUN_SECONDS;
    score.set(0);
    moveTarget();
};

// The end of a run: the best score is saved, and the game over gets both as its data
const endRun = function () {
    const best = Math.max(score.value, ui.storage.load("best", 0));
    ui.storage.save("best", best);
    ui.open("gameover", { score: score.value, best: best });
};

// *** THE SCREENS: made once, opened by their names

ui.menu("title", {
    title: "Click Rush",
    text: "Hit the circle as often as you can in 10 seconds.",
    root: true, // a title: it closes every screen under it, and Escape does nothing here
    items: [{ text: "Play", main: true, onClick: startRun }],
});

ui.menu("gameover", {
    title: "Time is up",
    text: function (data) { return "Score: " + data.score + "   Best: " + data.best; },
    root: true,
    items: [
        { text: "Play again", main: true, onClick: startRun },
        { text: "Title", open: "title" },
    ],
});

ui.pauseMenu({
    items: ["resume", { text: "Quit the run", danger: true, confirm: "Quit this run?", open: "title" }],
});

// *** THE GAME

// A click on the circle scores. A click on the UI (a menu, the Menu button) never comes here.
canvas.addEventListener("pointerdown", function (event) {
    if (ui.isPaused()) return;
    const point = ui.toDesign(event.clientX, event.clientY); // design px: the canvas has the design size
    if (Math.hypot(point.x - run.x, point.y - run.y) > TARGET_RADIUS) return;
    score.add();
    moveTarget();
});

const draw = function () {
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, canvas.width, canvas.height);
    if (run.timeLeft === 0) return; // no run: no circle under the title and the game over
    context.fillStyle = "#f1c74a";
    context.beginPath();
    context.arc(run.x, run.y, TARGET_RADIUS, 0, Math.PI * 2);
    context.fill();
};

let lastTime = performance.now();
const frame = function (now) {
    const seconds = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (!ui.isPaused() && run.timeLeft > 0) {
        run.timeLeft = Math.max(run.timeLeft - seconds, 0);
        if (run.timeLeft === 0) endRun();
    }
    clock.set(run.timeLeft);
    draw();
    requestAnimationFrame(frame);
};

ui.open("title");
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

Read it from the bottom:

- **`ui.open("title")`** opens the title when the page starts. While it is open, the game is paused.
- **The loop** counts the time only while the game is not paused. At 0 it calls `endRun()`.
- **`ui.toDesign(clientX, clientY)`** turns a point of the window into design px (chapter 6). The canvas has the design
  size, so they are the px of the canvas too.
- **`ui.pauseMenu({ items: [...] })`**: "Quit the run" asks first (`confirm`), then opens the title.
- **`ui.open("gameover", { score, best })`** in `endRun()` gives the game over its **data**. Its `text` is a function
  of that data, asked at every open.
- **`ui.menu("gameover", {...})`** and **`ui.menu("title", {...})`** make the two screens. `root: true` makes them the
  bottom of the stack: opening one closes every other screen.
- **`{ text: "Play", onClick: startRun }`**: an item with `onClick` closes its screen first, then calls `onClick`.
  The title is closed, nothing pauses the game, the run begins: "Play" needs nothing more.
- **`ui.storage.load("best", 0)`** and **`ui.storage.save("best", best)`** keep the best score for the next visit,
  under the `id` of the game.

## ui.menu

`ui.menu(name, options)` makes a menu: a title, a line of text and a column of buttons. It returns `ui`.

| Option | Default | What |
|---|---|---|
| `title` | `""` | The title, or a function of the data |
| `text` | `""` | A line under the title (the score of the run), or a function of the data |
| `items` | `[]` | The buttons (below) |
| `width` | `340` | The width of the buttons in design px; a longer text makes the column wider, up to 80 % of the stage |
| `align` | `"center"` | `"center"`, or `"left"`: the column in the left third (a title screen over the art of the game) |
| `root` | `false` | `true` for a title or a game over: it closes the stack first; Escape and B do nothing there |
| `back` | `true` | What Escape and B do (below) |
| `cover` | the theme's | The color over the game; `"transparent"`: the game is seen, but it still gets no click |
| `overlay` | `false` | `true`: the screen under it stays visible under its cover |
| `pauses` | `true` | It pauses the game while it is open |
| `onOpen`, `onClose` | | Called when it opens (`box`, `data`) and when it closes (`box`) |

A text is shown as plain text, never as HTML, and it is never cut: a long text wraps.

## The items

An item is a word or an object.

| Word | The button |
|---|---|
| `"resume"` | Resume: closes this screen |
| `"back"` | Back: closes this screen |
| `"settings"` | Settings: opens the settings screen (chapter 3) |
| `"fullscreen"` | Full screen on and off; hidden where the browser can not (an iPhone) |

| Key | What |
|---|---|
| `text` | Its text, or a function of the data |
| `onClick(data)` | Runs on a press |
| `open` | The name of a screen to open over this one, with the same data |
| `stay` | `true`: the screen stays open after `onClick`, and it is made again |
| `confirm` | A question first: a text, the options of `ui.confirm`, or `true` ("Are you sure?"); the item acts only on yes |
| `disabled` | Not pressable: `true`, or a function of the data |
| `visible` | Shown: `false` hides it; or a function of the data |
| `main` | The look of the main action |
| `danger` | The bad color (Quit, Delete) |
| `focus` | The focus starts on it (else on the first item) |

What a press does:

- `onClick` without `open`: the screen closes, then `onClick` runs. "Play", "Restart", "Quit" need nothing more.
- `open`: `onClick` runs first (when there is one), then the screen named by `open` opens over this one.
- `stay: true`: `onClick` runs, the screen stays and is made again, so its texts show the new values.

A shop that stays open while the player buys:

```js
let coins = 120;

ui.menu("shop", {
    title: "Shop",
    text: function () { return "Coins: " + coins; },
    items: [
        {
            text: "Shield (50 coins)",
            stay: true,
            disabled: function () { return coins < 50; },
            onClick: function () { coins -= 50; },
        },
        "back",
    ],
});

ui.open("shop");
```

The functions of a menu are asked at every open, after a press with `stay: true`, after `ui.refresh()`, and when a
screen over it closes.

## The stack

Screens open over each other. The top one takes the input; the ones under it wait.

```js
ui.open("pause");    // the stack: pause
ui.open("settings"); // pause, settings (the "settings" item does this)
ui.back();           // pause: as Escape or B
ui.close("pause");   // empty: that screen and every one over it
```

| Call | What |
|---|---|
| `ui.open(name, data)` | Opens a screen with its data; a screen already in the stack becomes the top one. Returns the screen. |
| `ui.close(name)` | Closes that screen and the ones over it; without a name, the top one |
| `ui.back()` | The top screen goes back, as Escape would; `true` when it did |
| `ui.closeAll()` | Closes every screen |
| `ui.top()` | The top screen (`{ name, box, data, options }`), or `null` |
| `ui.isOpen(name)` | `true` when that screen is open; without a name, any |

- The focus goes to the first item of a new screen. When it closes, the focus comes back to the item that opened it.
- The screen under the top one is hidden; with `overlay: true` on the top one, it stays visible under the cover.
- A `root` screen closes every screen when it opens, with no resume in between: the game never runs for a frame
  between the game over and the title.
- For a moment after it opens (200 ms), a screen ignores presses: the button held to open it does not press its
  first item.

## Escape and B

Escape on the keyboard and B on a gamepad go back: they close the top screen.

| `back` | Escape and B |
|---|---|
| `true` (the default) | Close the screen |
| `false` | Do nothing: the player must choose an item |
| a function | It is called with `box` and `data`; the screen closes unless it returns `false` |

On a `root` screen they do nothing, and the pause screen never opens over it. While the game plays, Escape and Start
open the pause screen.

## ui.confirm

`ui.confirm()` asks a question over the top screen. It returns a promise: `true` for yes, `false` for no, Escape or B.

```js
const isSold = await ui.confirm({ title: "Sell the ship?", text: "You get 300 coins.", yes: "Sell", no: "Keep", danger: true });
if (isSold) coins += 300;

await ui.confirm({ text: "The game is saved.", no: false }); // one OK button: a message
```

| Option | Default | What |
|---|---|---|
| `title` | `""` | The title |
| `text` | the built-in text (`texts.sure`: "Are you sure?") | The question |
| `yes` | `"Yes"` | The text of yes |
| `no` | `"No"` | The text of no; `false`: one OK button |
| `danger` | `false` | Yes in the bad color, and the focus starts on no |

`ui.confirm("Quit the run?")` is the short form. A `confirm` key on an item does the same before the item acts. The
question is a screen too (its name is `"game-ui-confirm"`): while it is open, the game stays paused.

## Next

[Chapter 3: Settings](03-settings.md): sliders, switches and choices that are saved.
