# 9. A screen of your own

The ready screens cover the usual needs: a menu, the pause, the settings, a question, a dialogue. For the rest (a
shop, a level select, a ship to choose) you make a screen of your own. It is a screen like the others: it pauses the
game, takes the keys and the pad, and goes back with Escape or B.

## A shop

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>A shop</title>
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
const player = { coins: 150, levels: { engine: 0, shield: 0 } };
const OFFERS = [
    { key: "engine", name: "Engine", prices: [40, 80, 160] },
    { key: "shield", name: "Shield", prices: [60, 120] },
];
let shopLine = "";

const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "shop-chapter" });
ui.pauseMenu();
const coins = ui.hud.counter({ label: "Coins", value: player.coins });
ui.hud.button({ corner: "bottom-right", text: "Shop", onClick: function () { ui.open("shop", { day: 1 }); } });

// The price of the next level, or null at the top level
const priceOf = function (offer) {
    const level = player.levels[offer.key];
    return (level < offer.prices.length) ? offer.prices[level] : null;
};

const offerText = function (offer) {
    const price = priceOf(offer);
    if (price === null) return offer.name + ": top level";
    return offer.name + " " + (player.levels[offer.key] + 1) + " for " + price + " coins";
};

const buy = function (offer) {
    const price = priceOf(offer);
    if (price === null) return;
    if (player.coins < price) {
        shopLine = "Not enough coins.";
    } else {
        player.coins -= price;
        player.levels[offer.key] += 1;
        shopLine = offer.name + " bought.";
    }
    coins.set(player.coins);
    ui.refresh(); // the shop again, with the new prices; the focus stays on the same button
};

// THE SHOP: build makes its objects at every open and at every ui.refresh()
ui.screen("shop", function (box, data) {
    ui.title("Shop of day " + data.day);
    ui.text(shopLine || "You have " + player.coins + " coins.");
    OFFERS.forEach(function (offer) {
        ui.button({ text: offerText(offer), width: 420, onClick: function () { buy(offer); } });
    });
    ui.button({ text: "Leave", main: true, width: 420, onClick: function () { ui.close("shop"); } });
}, {
    label: "Shop",
    onClose: function () { shopLine = ""; },
});
ui.open("shop", { day: 1 });

const draw = function () {
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, 1280, 720);
    context.fillStyle = "#22d3ee";
    context.fillRect(560, 330, 160 + player.levels.engine * 40, 60); // the ship grows with its engine
    requestAnimationFrame(draw);
};
requestAnimationFrame(draw);
    </script>
</body>
</html>
```

Read it from the bottom:

- **`ui.open("shop", { day: 1 })`** opens the screen with its data. The Shop button of the HUD opens it again.
- **`ui.screen("shop", build, options)`** gives the screen a name and a `build(box, data)` function. `build` runs at
  every open, so the shop always shows the coins of now.
- **`ui.title()`, `ui.text()`, `ui.button()`** are the parts of the ready screens. In `build` they go into the screen,
  one under the other, in the middle, 16 px apart.
- **`ui.refresh()`** in `buy()` makes the top screen again: new prices, a new line. The focus stays on the button the
  player pressed.
- **`onClose`** runs when the screen closes (Leave, Escape, B): the line of the last purchase is forgotten.

## ui.screen

`ui.screen(name, build, options)` returns `ui`. `build(box, data)`:

- `box` is the content box of the screen: a column over the whole stage, its objects in the middle, 16 px apart
  (`GameUI.CONTENT_GAP`). While `build` runs, every part and every object of basic.js goes into it.
- `data` is what `ui.open(name, data)` gave.
- An error in `build` is written to the console, and that screen closes. The game goes on.

The options:

| Option | Default | What |
|---|---|---|
| `label` | `""` | Its name for a screen reader (the ready screens use their title) |
| `pauses` | `true` | It pauses the game while it is open |
| `back` | `true` | Escape and B close it. `false`: they do nothing. A function `(box, data)`: it is called, and the screen closes unless it returns `false`. |
| `cover` | the `cover` of the theme | Its color over the game. `"transparent"`: none, but it still keeps the clicks. |
| `overlay` | `false` | `true`: the screen under it stays visible under its cover |
| `root` | `false` | `true` for a title or a game over: it closes every screen first; Escape and B do nothing there |
| `onOpen` | | `(box, data)`, after it opened |
| `onClose` | | `(box)`, when it closes |

The screens are a stack. `ui.open(name, data)` puts one on top; opening one that is already open closes the screens
over it. `ui.close()` closes the top screen, `ui.close(name)` that screen and the ones over it. `ui.closeAll()` closes
them all. `ui.top()` gives the top screen (`{ name, box, data, options }`), `ui.isOpen(name)` tells whether one is
open.

## The parts

They are made in the current container, in the look of the ready screens. Each returns its object.

| Part | What | Returns |
|---|---|---|
| `ui.title(text, options)` | A title, 56 px, bold | a Label |
| `ui.text(text, options)` | A line, 22 px, the soft color | a Label |
| `ui.button({ text, onClick, width, main, danger })` | A button of the theme (340 px wide) | a SmartButton |
| `ui.slider({ text, value, min, max, step, format, onChange })` | A slider row | a row with `value` and `setValue(v)` |
| `ui.toggle({ text, value, onChange })` | An on / off row | a row with `value` and `setValue(v)` |
| `ui.choice({ text, options, value, onChange })` | A `< Normal >` row | a row with `value` and `setValue(v)` |

- The `options` of `ui.title()` and `ui.text()`: `fontSize`, `textColor`, `bold`, `textAlign`, `width`, `left`, `top`,
  `css`, `visible`, `opacity`, `position`.
- `onChange(value)` of a row is called when the player changes it. `setValue(v)` changes it from your code, without
  `onChange`.
- `ui.button()` calls `onClick(button)` and sends the `"press"` event (a sound, chapter 6).
- Make the parts inside `build`: outside it they have no screen to go into.

```js
const music = new Audio("music.mp3");
let subtitles = true;
let gameSpeed = "Normal";

ui.screen("options", function () {
    ui.title("Options");
    const volume = ui.slider({ text: "Volume", value: 7, onChange: function (value) { music.volume = value / 10; } });
    ui.toggle({ text: "Subtitles", value: true, onChange: function (isOn) { subtitles = isOn; } });
    ui.choice({ text: "Speed", options: ["Slow", "Normal", "Fast"], value: "Normal", onChange: function (speed) { gameSpeed = speed; } });
    ui.button({ text: "Loud", onClick: function () { volume.setValue(10); music.volume = 1; } });
    ui.button({ text: "Done", main: true, onClick: function () { ui.close(); } });
}, { label: "Options" });
```

Saved values and a Back button come with `ui.settings()` (chapter 3). A screen of your own saves nothing by itself:
`ui.storage.save(key, value)` and `ui.storage.load(key, fallback)` keep what you need.

## The objects of basic.js

The layer is made of [basic.js](https://bug7a.github.io/basic.js-handbook/) objects. `GameUI.kit` gives them to you,
for a screen the parts can not draw: cards, a grid, a picture, a free layout.

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Choose a ship</title>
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
const { Box, Label, HGroup, VGroup, endGroup } = GameUI.kit;
const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
const SHIPS = [
    { name: "Swift", line: "Fast, a thin hull", color: "#22d3ee" },
    { name: "Bulwark", line: "Slow, a thick hull", color: "#f472b6" },
    { name: "Comet", line: "A long dash", color: "#fbbf24" },
];
let ship = SHIPS[0];

const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "ships-chapter" });
ui.pauseMenu({ items: ["resume", { text: "Change the ship", open: "ships" }] });

const choose = function (chosen) {
    ship = chosen;
    ui.closeAll(); // also the pause menu under it: the game goes on
    ui.hud.notice(chosen.name + " is ready", { tone: "good" });
};

// A card: a column of basic.js with a picture, two lines and a button of the layer
const makeCard = function (card) {
    const column = VGroup({ width: 300, height: 340, gap: 14, padding: 20, color: ui.theme.panel, round: 16,
        border: 1, borderColor: ui.theme.panelEdge, clipContent: 0 });
    Box({ width: 96, height: 96, round: 48, color: card.color });
    Label({ text: card.name, fontSize: 30, bold: 1, textColor: ui.theme.text });
    Label({ text: card.line, fontSize: 18, textColor: ui.theme.textSoft });
    ui.button({ text: "Choose", width: 200, main: (card === ship), onClick: function () { choose(card); } });
    endGroup();
    return column;
};

ui.screen("ships", function () {
    ui.title("Choose a ship");
    HGroup({ hug: 1, gap: 24, clipContent: 0 });
    SHIPS.forEach(makeCard);
    endGroup();
}, { label: "Choose a ship", back: false });
ui.open("ships");

const draw = function () {
    context.fillStyle = "#0b1020";
    context.fillRect(0, 0, 1280, 720);
    context.fillStyle = ship.color;
    context.beginPath();
    context.moveTo(640, 300);
    context.lineTo(690, 420);
    context.lineTo(590, 420);
    context.fill();
    requestAnimationFrame(draw);
};
requestAnimationFrame(draw);
    </script>
</body>
</html>
```

Read it from the bottom:

- **`ui.screen("ships", ...)`**: `back: false`, so Escape and B do not leave it: the player must choose. The pause
  menu opens it again with `open: "ships"`.
- **`HGroup({ hug: 1, gap: 24 })` ... `endGroup()`** is a row of basic.js. The objects made between the two go into
  it, side by side. `hug: 1` makes it as large as its cards.
- **`makeCard()`** makes a `VGroup`, a column. A `Box` with a `round` is the picture, two `Label`s are the texts,
  and `ui.button()` is a button of the layer. The arrows move between the three buttons, as on every screen.
- **`ui.theme.panel`**, **`ui.theme.text`**: the colors of the theme, so the card fits the dark and the light theme.
- **`const { Box, Label, HGroup, VGroup, endGroup } = GameUI.kit;`** takes the objects out of the kit.

Five rules of basic.js for a screen:

- An object takes its values in an object: `Label({ text: "Hi", fontSize: 18 })`. Outside a group it needs a place:
  `Box(40, 40, 200, 120, { color: "red" })` (left, top, width, height, then the values). In a group its size is
  enough.
- `HGroup()` and `VGroup()` end with `endGroup()`, `startBox()` with `endBox()`. Every start needs its end.
- A group is as large as its box; `hug: 1` makes it as large as its objects. A group cuts what goes out of its edge:
  `clipContent: 0` keeps the focus ring of a button in it whole.
- Keep what a call returns: `const card = VGroup({ ... })`. The `that` of basic.js (the last object made) is not
  shared with your page.
- A `Label` reads its `text` as HTML. A text of the player goes into `plainText`: `label.plainText = playerName`.

`GameUI.kit` has:

| Name | What |
|---|---|
| `Box`, `startBox` / `endBox` | A box; the only object that holds others |
| `Label` | A text |
| `HGroup`, `VGroup`, `endGroup` | A row, a column (flexbox) |
| `Button`, `Icon`, `Input` | The plain objects of basic.js: a button, a picture, a field to write in |
| `createIn(box, fn)` | Makes objects in that box: `fn` runs with the box as the container |
| `Black(alpha)`, `White(alpha)`, `Alpha(color, alpha)` | Colors with an alpha |
| `basic` | The `basic` object of basic.js |
| `SmartButton`, `Slider`, `Toggle` | The components of the kit, with `SmartButtonDefaults`, `SliderDefaults`, `ToggleDefaults` (their param names) |

The pad and the keys reach what can take the focus: the buttons of the layer, the rows, a `SmartButton`, a
`Slider`, a `Toggle`. A `Box` or a `Label` can not: give the player a button for every action.

## Your own objects on the HUD

`ui.hud` is a box of basic.js over the whole stage, under the screens. `createIn()` puts your own objects in it, in
design px:

```js
const { Box, createIn } = GameUI.kit;
const minimap = createIn(ui.hud, function () {
    return Box(ui.width - 220, ui.height - 160, 196, 136, { color: ui.theme.hud, round: 10 });
});
ui.on("resize", function (width, height) {
    minimap.left = width - 220;
    minimap.top = height - 160;
});
```

Your objects let the clicks through to the game. They do not grow with `uiScale` on a phone (chapter 10): only the
parts of the HUD makers do.

## GameUI.extend: a maker of your own

`GameUI.extend(fn)` adds to every layer: `fn(ui, core)` runs in every `GameUI.attach()`, after the layer is ready.
The ready screens, the HUD and the dialogue are made this way. Call it before `GameUI.attach()`.

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Hearts</title>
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
// A HUD part of your own: ui.hud.hearts({ corner, max, value }) -> { set, value, box, remove }
GameUI.extend(function (ui, core) {
    ui.hud.hearts = function (options) {
        const given = core.check("ui.hud.hearts()", options || {}, ["corner", "max", "value"]);
        const max = given.max || 3;
        const part = ui.hud.text({ corner: given.corner || "top-left", text: "" });
        let value = 0;
        const set = function (hearts) {
            value = Math.max(0, Math.min(max, Math.round(hearts)));
            part.set("♥".repeat(value) + "♡".repeat(max - value));
        };
        set((given.value === undefined) ? max : given.value);
        return {
            set: set,
            get value() { return value; },
            box: part.box,
            remove: function () { part.remove(); },
        };
    };
});

const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
const ui = GameUI.attach(canvas, { width: 1280, height: 720, id: "hearts-chapter" });
ui.pauseMenu();
const lives = ui.hud.hearts({ max: 5, value: 3 });

// A click on the canvas costs a heart; at zero they come back
canvas.addEventListener("pointerdown", function () {
    lives.set(lives.value - 1);
    if (lives.value === 0) {
        ui.hud.notice("No hearts left", { tone: "bad" });
        lives.set(5);
    }
});

context.fillStyle = "#0b1020";
context.fillRect(0, 0, 1280, 720);
    </script>
</body>
</html>
```

- **`core.check(where, given, known)`** warns about a name that is not an option: `ui.hud.hearts({ maks: 5 })` writes
  `GameUI: ui.hud.hearts(): "maks" is not an option (max?)` in the console, once.
- **The maker uses the makers of the layer** (`ui.hud.text()`): its part sits in the corner, on the chip of the theme,
  and grows on a phone like the others.
- **It returns an object** with the shape of the HUD parts: `set`, `value`, `box`, `remove`.

A whole screen can be a maker too:

```js
GameUI.extend(function (ui, core) {
    ui.credits = function (lines) {
        ui.screen("credits", function () {
            ui.title("Credits");
            lines.forEach(function (line) { ui.text(line); });
            ui.button({ text: core.texts.back, onClick: function () { ui.close("credits"); } });
        }, { label: "Credits" });
        return ui;
    };
});
```

`core` is the toolbox of an extension:

| Name | What |
|---|---|
| `core.options`, `core.theme`, `core.texts` | The options of `attach()`, the colors, the built-in texts |
| `core.check(where, given, known)` | Warns once about every unknown name; returns `given` |
| `core.warn(where, message)`, `core.fail(where, message)` | A warning once; an `Error` (`"GameUI: where: message"`) |
| `core.call(where, fn, ...args)` | Calls a function of the game in a `try` / `catch` (an error is a `console.error`) |
| `core.value(value, data)` | `value(data)` when it is a function, else `value` |
| `core.emit(name, ...args)` | Calls the listeners of an event |
| `core.storage`, `core.fullscreen` | The same as `ui.storage`, `ui.fullscreen` |
| `core.focus(target)`, `core.focusFirst(box)` | The focus and the ring, as a key or the pad give them |
| `core.setPauseScreen(name, when)` | The screen Escape and Start open while the game plays |
| `core.safeArea`, `core.onPlace(fn)` | The safe area of a phone in design px; a call after every new place of the stage |
| `core.after(ms, fn)`, `core.every(ms, fn)`, `core.onDetach(fn)` | Timers and a cleanup that `ui.detach()` ends |
| `core.make(Component, Defaults, params)` | Makes a component of the kit after it checks every param name |
| `core.buttonParams(options)` | The params of a SmartButton in the look of the theme |
| `core.reducedMotion()`, `core.uiFactor()` | Less motion asked; the factor of the parts now (`uiScale`) |

## Next

[Chapter 10: Going further](10-going-further.md): phones, speed, accessibility, an AI assistant, the limits of v0.1,
finding a mistake.
