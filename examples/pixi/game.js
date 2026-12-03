/* Bismillah */

// A field of moving shapes made with PixiJS 8, with the pause menu, the settings and the HUD of OzdenUI Game.
// Click, tap, Space or A on a gamepad adds shapes. Escape, Start or the Menu button pause: the ticker of PixiJS
// stops, so the shapes stand still and nothing is drawn until the game goes on.

"use strict";

const query = new URLSearchParams(location.search);
const LANGUAGE = (query.get("lang") === "tr") ? "tr" : "en";
const THEME = (query.get("theme") === "light") ? "light" : "dark";
const TEXTS = {
    en: {
        shapes: "Shapes", speed: "Speed", colors: "Many colors", milestone: "{n} shapes!", full: "The field is full",
        hintMouse: "Click or press Space to add shapes", hintTouch: "Tap to add shapes", hintPad: "Press A to add shapes",
    },
    tr: {
        shapes: "Şekiller", speed: "Hız", colors: "Renkli", milestone: "{n} şekil!", full: "Alan doldu",
        hintMouse: "Şekil eklemek için tıkla ya da Boşluk'a bas", hintTouch: "Şekil eklemek için dokun", hintPad: "Şekil eklemek için A'ya bas",
    },
}[LANGUAGE];

const BACKGROUND = (THEME === "light") ? 0xe8edf5 : 0x0b1020;
const COLORS = [0xf472b6, 0xfbbf24, 0x34d399, 0x60a5fa, 0xa78bfa, 0xfb7185, 0x22d3ee];
const ONE_COLOR = 0x22d3ee; // every shape when "Many colors" is off
const START_SHAPES = 40;
const ADD_SHAPES = 10;
const MAX_SHAPES = 400;
const MILESTONE = 100; // a notice at every 100 shapes
const STEP_SPEED = 24; // px per second for one step of the speed slider
const SHAPE_SIZE = 18;
const PAD_A = 0; // the "standard" mapping of the Gamepad API

const field = { shapes: [], speed: 5, isManyColors: true, frames: 0, wasPadA: false };

// *** THE SHAPES (Graphics drawn in white once, colored by their tint)

const drawShape = function (kind) {
    const shape = new PIXI.Graphics();
    if (kind === 0) shape.circle(0, 0, SHAPE_SIZE);
    if (kind === 1) shape.star(0, 0, 5, SHAPE_SIZE * 1.2, SHAPE_SIZE * 0.55);
    if (kind === 2) shape.roundRect(-SHAPE_SIZE, -SHAPE_SIZE, SHAPE_SIZE * 2, SHAPE_SIZE * 2, 6);
    if (kind === 3) shape.poly([0, -SHAPE_SIZE * 1.2, SHAPE_SIZE, SHAPE_SIZE * 0.8, -SHAPE_SIZE, SHAPE_SIZE * 0.8]);
    return shape.fill(0xffffff);
};

const colorShape = function (shape) {
    shape.tint = field.isManyColors ? shape.color : ONE_COLOR;
};

const addShape = function (app, x, y) {
    const shape = drawShape(Math.floor(Math.random() * 4));
    const angle = Math.random() * Math.PI * 2;
    shape.position.set(x, y);
    shape.direction = { x: Math.cos(angle), y: Math.sin(angle) };
    shape.spin = (Math.random() - 0.5) * 2;
    shape.color = COLORS[Math.floor(Math.random() * COLORS.length)];
    colorShape(shape);
    app.stage.addChild(shape);
    field.shapes.push(shape);
};

const moveShape = function (shape, seconds, width, height) {
    const distance = field.speed * STEP_SPEED * seconds;
    shape.x += shape.direction.x * distance;
    shape.y += shape.direction.y * distance;
    shape.rotation += shape.spin * seconds;
    if (shape.x < 0 || shape.x > width) shape.direction.x = -shape.direction.x;
    if (shape.y < 0 || shape.y > height) shape.direction.y = -shape.direction.y;
    shape.x = Math.min(Math.max(shape.x, 0), width);
    shape.y = Math.min(Math.max(shape.y, 0), height);
};

// *** THE GAME

const startGame = async function () {
    const app = new PIXI.Application();
    await app.init({ resizeTo: window, background: BACKGROUND, antialias: true, resolution: window.devicePixelRatio, autoDensity: true });
    document.body.appendChild(app.canvas);

    // The layer over the canvas of the app (app.canvas works too, after init). 1280 x 720 is the design size of the
    // UI: the canvas takes the window, and fit "expand" (the default) lets the stage take the shape of the window.
    const ui = GameUI.attach(app, { width: 1280, height: 720, theme: THEME, language: LANGUAGE, id: "pixi-example" });
    ui.onPause(function () { app.ticker.stop(); });
    ui.onResume(function () { app.ticker.start(); });
    ui.pauseMenu(); // Resume and Settings; Escape, Start and the Menu button open it

    const counter = ui.hud.counter({ corner: "top-left", label: TEXTS.shapes });
    const hint = ui.hud.text({ corner: "bottom", text: TEXTS.hintMouse });

    const applySetting = function (key, value) {
        if (key === "speed") field.speed = value;
        if (key === "manyColors") {
            field.isManyColors = Boolean(value);
            field.shapes.forEach(colorShape);
        }
        // WHY: the ticker is stopped under the settings; one frame shows the change behind the menu
        if (ui.isPaused()) app.render();
    };
    ui.settings({
        items: [
            { type: "slider", key: "speed", text: TEXTS.speed, value: 5, min: 1, max: 10 },
            { type: "toggle", key: "manyColors", text: TEXTS.colors, value: true },
        ],
        onChange: applySetting,
    });

    const addShapes = function (x, y) {
        const before = field.shapes.length;
        if (before >= MAX_SHAPES) {
            ui.hud.notice(TEXTS.full, { tone: "bad" });
            return;
        }
        const count = Math.min(ADD_SHAPES, MAX_SHAPES - before);
        for (let i = 0; i < count; i++) addShape(app, x, y);
        counter.set(field.shapes.length);
        const milestone = Math.floor(field.shapes.length / MILESTONE) * MILESTONE;
        if (milestone > before) ui.hud.notice(TEXTS.milestone.replace("{n}", milestone), { tone: "good" });
    };

    const hintOf = function (mode) {
        if (mode === "touch") return TEXTS.hintTouch;
        if (mode === "pad") return TEXTS.hintPad;
        return TEXTS.hintMouse;
    };
    ui.on("input", function (mode) { hint.set(hintOf(mode)); });

    // The pointer: the empty places of the layer let it through to the canvas (a press on a button of the UI never)
    app.stage.eventMode = "static";
    app.stage.hitArea = app.screen;
    app.stage.on("pointerdown", function (event) { addShapes(event.global.x, event.global.y); });

    // The keys: while a screen is open the layer keeps them, so Space adds nothing under the pause menu
    window.addEventListener("keydown", function (event) {
        if (event.code !== "Space" || event.repeat) return;
        event.preventDefault();
        addShapes(app.screen.width / 2, app.screen.height / 2);
    });

    // The gamepad: the game reads A itself while it plays (Start is the layer's)
    const readPad = function () {
        const pad = Array.from(navigator.getGamepads ? navigator.getGamepads() : []).find(function (found) { return found && found.mapping === "standard"; });
        const isPadA = Boolean(pad && pad.buttons[PAD_A].pressed);
        if (isPadA && !field.wasPadA) addShapes(app.screen.width / 2, app.screen.height / 2);
        field.wasPadA = isPadA;
    };

    app.ticker.add(function (ticker) {
        const seconds = Math.min(ticker.deltaMS / 1000, 0.05); // WHY: a slow frame must not throw the shapes out
        field.shapes.forEach(function (shape) { moveShape(shape, seconds, app.screen.width, app.screen.height); });
        readPad();
        field.frames++;
    });

    for (let i = 0; i < START_SHAPES; i++) addShape(app, Math.random() * app.screen.width, Math.random() * app.screen.height);
    counter.set(field.shapes.length);

    // The state for the play check (test/examples/pixi.js)
    window.__example = {
        get frames() { return field.frames; },
        get shapes() { return field.shapes.length; },
        get speed() { return field.speed; },
        get isManyColors() { return field.isManyColors; },
        get tints() { return field.shapes.slice(0, 5).map(function (shape) { return shape.tint; }); },
        get firstX() { return field.shapes[0].x; },
        get isTickerOn() { return app.ticker.started; },
        get paused() { return ui.isPaused(); },
        get screen() { return ui.top() ? ui.top().name : null; },
        get inputMode() { return ui.inputMode; },
        get hint() { return hintOf(ui.inputMode); },
    };
};

startGame();
