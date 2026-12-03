# 7. Looks

The layer has two themes, dark and light. You can change any of their colors, the font, and every built-in text
("Resume", "Settings", "Back"...). The texts come in English and Turkish, and the player can switch at run time.

## A light game in two languages

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Looks</title>
    <style>
        body { margin: 0; height: 100vh; display: grid; place-items: center; background: #dfe5ee; }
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
const ball = { x: 640, y: 360, speedX: 300, speedY: 220, bounces: 0 }; // speeds: px per second

// The texts of the game. The layer has its own (Resume, Settings, Back...) in both languages.
const WORDS = {
    en: { title: "Moon Garden", play: "Play", language: "Language", bounces: "Bounces", hello: "Good luck!" },
    tr: { title: "Ay Bahçesi", play: "Oyna", language: "Dil", bounces: "Sekme", hello: "Bol şans!" },
};
const say = function (key) {
    return WORDS[ui.language][key];
};

const ui = GameUI.attach(canvas, {
    width: 1280,
    height: 720,
    theme: "light",
    colors: { accent: "#2563EB" }, // the main button and the focus ring; the text on it is chosen by contrast
    font: "Georgia, 'Times New Roman', serif",
    id: "looks-chapter",
});

// A part of the HUD keeps the label it was made with: it is made again in the new language
let counter = null;
const makeHud = function () {
    if (counter) counter.remove();
    counter = ui.hud.counter({ label: say("bounces"), value: ball.bounces });
};

ui.menu("title", {
    title: function () { return say("title"); },
    items: [
        { text: function () { return say("play"); }, main: true, onClick: function () { ui.hud.notice(say("hello"), { tone: "good" }); } },
        "settings",
    ],
    root: true,
    pauses: false,
});
ui.pauseMenu();
ui.settings({
    items: [
        {
            type: "choice",
            key: "language",
            text: function () { return say("language"); },
            options: [{ value: "en", text: "English" }, { value: "tr", text: "Türkçe" }],
            value: ui.language, // the first time: the language of the page (<html lang>)
        },
    ],
    onChange: function (key, value) {
        if (key !== "language" || value === ui.language) return;
        ui.setLanguage(value); // the built-in texts, and the open screens made again
        makeHud();
    },
});
makeHud();
ui.open("title");

const move = function (seconds) {
    ball.x += ball.speedX * seconds;
    ball.y += ball.speedY * seconds;
    if (ball.x < 30 || ball.x > 1250) { ball.speedX = -ball.speedX; counter.add(); ball.bounces++; }
    if (ball.y < 30 || ball.y > 690) { ball.speedY = -ball.speedY; counter.add(); ball.bounces++; }
    ball.x = Math.min(Math.max(ball.x, 30), 1250);
    ball.y = Math.min(Math.max(ball.y, 30), 690);
};

let lastTime = performance.now();
const frame = function (now) {
    const seconds = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    if (!ui.isPaused()) move(seconds); // the title does not pause (pauses: false); the pause menu does
    context.fillStyle = "#e8edf5";
    context.fillRect(0, 0, 1280, 720);
    context.fillStyle = ui.theme.accent; // the colors of the layer are there for your drawing too
    context.beginPath();
    context.arc(ball.x, ball.y, 30, 0, Math.PI * 2);
    context.fill();
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
    </script>
</body>
</html>
```

Read it from the bottom:

- **`ui.theme.accent`** is a color of the theme, after your `colors`. The ball has the color of the focus ring. It
  moves behind the title (`pauses: false`) and stops under the pause menu.
- **`onChange`** of the settings is called once at the start with the saved language, then at every change. It calls
  `ui.setLanguage(value)`: the built-in texts change ("Ayarlar", "Geri"), and every open screen is made again.
- **The texts as functions** (`title: function () { ... }`) are asked again when a screen is made. So the title and
  the Play button follow the language too.
- **`makeHud()`** makes the counter again. A label of the HUD is a text, not a function: a new language needs a new
  part (`remove()`, then the maker again).
- **`GameUI.attach()`** chooses the look: `theme: "light"`, one color of your own, and a font.

## Dark and light

`theme: "dark"` (the default) or `theme: "light"` in `GameUI.attach()`. The theme is chosen at attach: there is no
switch at run time. The buttons are SmartButtons of OzdenUI: the dark theme takes its `ozdenDark` look, the light one
its `ozden` look (`GameUI.BUTTON_STYLES`).

## The colors

`colors` changes any token of the theme. `ui.theme` gives every token after your changes; `GameUI.THEMES.dark` and
`GameUI.THEMES.light` give the defaults.

| Token | What it colors | Dark | Light |
|---|---|---|---|
| `text` | The text of the screens | `#E8EEF5` | `#1A1F29` |
| `textSoft` | The line under a title, a label of the HUD | `rgba(232, 238, 245, 0.7)` | `rgba(26, 31, 41, 0.72)` |
| `panel` | The card of the settings, a confirm, the dialogue box | `rgba(14, 19, 30, 0.94)` | `rgba(255, 255, 255, 0.96)` |
| `panelEdge` | The edge of a panel | `rgba(255, 255, 255, 0.12)` | `rgba(0, 0, 0, 0.12)` |
| `cover` | The cover of a screen over the game | `rgba(5, 7, 12, 0.72)` | `rgba(238, 241, 246, 0.72)` |
| `hud` | The soft chip under a part of the HUD | `rgba(8, 12, 20, 0.55)` | `rgba(255, 255, 255, 0.7)` |
| `accent` | The main button, the focus ring, a slider, a selected item | `#F1C74A` | `#9A6400` |
| `accentText` | A text on the accent | `#17120A` | `#FFFFFF` |
| `good` | A full bar, a good notice | `#7FE3B5` | `#1E7F52` |
| `bad` | A low bar, a bad notice, a `danger` button | `#E8796D` | `#B3261E` |
| `track` | The empty part of a bar or a ring | `rgba(255, 255, 255, 0.14)` | `rgba(0, 0, 0, 0.12)` |
| `button` | A button | `#2E2E2C` | `#E3E3E3` |
| `buttonText` | The text of a button | `rgba(255, 255, 255, 0.85)` | `rgba(0, 0, 0, 0.7)` |

- Any CSS color works: `"#4FC3F7"`, `"rgb(79, 195, 247)"`, `"hsl(199 90% 64%)"`, `"tomato"`.
- An `accent` without an `accentText` gets black or white text, whichever reads better on it.
- The two themes pass the contrast rules of the web: the text on the panel at least 4.5:1, the accent against the
  panel 3:1 (the ring is seen). When you change `text`, `panel` or `accent`, keep them so.
- A name that is not a token is a warning in the console, with the token it may be.
- One screen can have a cover of its own: `cover` in the options of the screen (`"transparent"`: none).

```js
const ui = GameUI.attach(canvas, {
    colors: { accent: "#4FC3F7", cover: "rgba(2, 10, 30, 0.8)", hud: "rgba(0, 0, 0, 0.35)" },
});
```

## A font of your own

`font` is a CSS font family, as in `font-family`. The default is the UI font of the system. A web font must be
loaded by your page, as any font of a web page: a `<link>` of Google Fonts in the `<head>`, or an `@font-face` in
your CSS.

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap">
```

```js
const ui = GameUI.attach(canvas, { font: "'Press Start 2P', monospace" });
```

The font changes only the layer. The page of your game and its canvas keep their own.

## The texts and the language

The layer writes a few texts of its own. `language` chooses them: `"en"` or `"tr"`. Without it, the layer takes
`"tr"` when `<html lang>` starts with `tr`, else `"en"`.

| Key | English | Turkish | Where |
|---|---|---|---|
| `resume` | Resume | Devam et | The item `"resume"` |
| `settings` | Settings | Ayarlar | The item `"settings"`, the title of the settings |
| `back` | Back | Geri | The item `"back"`, the end of the settings |
| `paused` | Paused | Duraklatıldı | The title of the pause menu |
| `yes`, `no` | Yes, No | Evet, Hayır | `ui.confirm()` |
| `ok` | OK | Tamam | `ui.confirm()` with `no: false` |
| `on`, `off` | On, Off | Açık, Kapalı | A toggle row |
| `fullscreen` | Full screen | Tam ekran | The item and the row `"fullscreen"` |
| `menu` | Menu | Menü | The Menu button of the pause menu on the HUD |
| `sure` | Are you sure? | Emin misin? | A confirm without a text |
| `next` | Next | Devam | The hint of the dialogue |
| `fullscreenRefused` | Full screen needs a click or a key | Tam ekran için tıkla ya da bir tuşa bas | The notice when the browser refused full screen |

`texts` changes any of them. `ui.texts` gives them all, as they are now:

```js
const ui = GameUI.attach(canvas, { language: "en", texts: { resume: "Continue", paused: "Take a breath" } });
console.log(ui.texts.resume); // "Continue"
```

`ui.setLanguage(language, texts)` changes the language at run time. The open screens are made again: the stack, the
data of every screen and the focused item stay. Give the `texts` of your own again with it; they belong to one
language:

```js
ui.setLanguage("tr", { resume: "Devam" });
```

The root of the layer has the `lang` of its language, so a screen reader reads "Devam et" as Turkish, also on an
English page.

### A third language

`GameUI.TEXTS` holds the texts of every language. Add one before `GameUI.attach()`; a key you leave out comes from
English:

```js
GameUI.TEXTS.de = {
    resume: "Weiter",
    settings: "Einstellungen",
    back: "Zurück",
    paused: "Pause",
    yes: "Ja",
    no: "Nein",
    on: "An",
    off: "Aus",
    fullscreen: "Vollbild",
    menu: "Menü",
    sure: "Bist du sicher?",
    next: "Weiter",
};
const ui = GameUI.attach(canvas, { language: "de" });
```

A language that is not in `GameUI.TEXTS` is a warning, and the layer takes English.

## Texts of the player

Every text you give the layer is shown as plain text: a title, an item, a notice, a line of the dialogue. A name the
player typed is never read as HTML, so `<b>` stays `<b>` on the screen. A `\n` breaks a line on a screen and in the
dialogue (not on the HUD: its parts are one line).

## Less motion

A screen fades in (0.15 s, `GameUI.FADE_SECONDS`) and a notice fades in and out. When the player asked the system for
less motion (`prefers-reduced-motion`), they do not. Your game can ask the same question for its own shakes and
flashes:

```js
const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const shakeStrength = isCalm ? 0 : 8;
```

A "Screen shake" toggle in the settings lets the player choose too (chapter 3).

## Next

[Chapter 8: Engines](08-engines.md): Phaser, PixiJS, three.js and a plain canvas; the design size; desktop builds
and itch.io.
