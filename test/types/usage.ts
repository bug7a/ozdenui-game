/* Bismillah */

/*

usage.ts - OzdenUI Game v0.1 (every part of the API as a module would use it: tsc --noEmit checks it against the d.ts)

test/types/types.test.js runs tsc over this file (test/types/tsconfig.json, strict). Nothing here runs: it must only
compile. The lines under // @ts-expect-error are mistakes the types must catch (an unknown option, a wrong corner,
a wrong event...); tsc fails when one of them compiles.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

import GameUI, { GameUI as NamedGameUI } from "../../src/game-ui";
import type { GameUICore } from "../../src/game-ui";

// *** GAMEUI

const sameObject: typeof GameUI = NamedGameUI;
const version: string = GameUI.version;
const isBundled: boolean = GameUI.bundled;
const guardMs: number = GameUI.PRESS_GUARD_MS;
const english: GameUI.Texts = GameUI.TEXTS.en;
const turkish: GameUI.Texts = GameUI.TEXTS.tr;
const darkTokens: GameUI.Theme = GameUI.THEMES.dark;
const lightAccent: string = GameUI.THEMES.light.accent;
const eventNames: GameUI.EventName[] = GameUI.EVENTS;
const defaults: GameUI.AttachOptions = GameUI.OPTIONS;
const screenDefaults: GameUI.ScreenOptions = GameUI.SCREEN_OPTIONS;
const sizes: number[] = [GameUI.DESIGN_WIDTH, GameUI.DESIGN_HEIGHT, GameUI.Z_LAYER, GameUI.HUD_MARGIN, GameUI.CONTENT_GAP, GameUI.FADE_SECONDS,
    GameUI.RELEASE_WAIT_MS, GameUI.STICK_DEAD_ZONE, GameUI.REPEAT_DELAY_MS, GameUI.REPEAT_EVERY_MS, GameUI.MIN_BUTTON_PX,
    GameUI.DESIGN_BUTTON_PX, GameUI.MAX_UI_FACTOR, GameUI.ASPECT_TOLERANCE, GameUI.RECT_CHECK_FRAMES, GameUI.FAR_SCORE,
    GameUI.NEAR_ACROSS_WEIGHT, GameUI.FAR_ACROSS_WEIGHT, GameUI.HOVER_MIX, GameUI.DARK_LUMINANCE, GameUI.PAD_BUTTONS.start];
const names: string[] = [GameUI.ROOT_CLASS, GameUI.FONT, GameUI.FOCUSABLE, GameUI.NATIVE_PRESSABLE, GameUI.LAYER_CSS, GameUI.BUTTON_STYLES.dark,
    GameUI.PAD_KEYS.a, GameUI.OPPOSITE.ArrowUp, ...GameUI.FITS, ...GameUI.BOX_PARAMS, ...GameUI.PRESS_EVENTS, ...GameUI.NO_CHILDREN,
    ...GameUI.HORIZONTAL_ROLES, ...GameUI.NOT_WRITABLE_INPUTS, ...GameUI.INPUT_MODES];
const step: [number, number] = GameUI.DIRECTIONS.ArrowUp;

// *** ATTACH: every kind of target and every option

const canvas = document.createElement("canvas");
const phaserLike = { canvas: canvas as HTMLCanvasElement | null };
const threeLike = { domElement: canvas };
GameUI.attach(phaserLike);
GameUI.attach(threeLike);
GameUI.attach("#game");
GameUI.attach(function () { return document.querySelector("canvas"); });
const ui: GameUI.UI = GameUI.attach(canvas, {
    width: 1280,
    height: 720,
    fit: "contain",
    uiScale: "auto",
    theme: "light",
    colors: { accent: "#4FC3F7", accentText: "#000000" },
    font: "Georgia, serif",
    language: "tr",
    texts: { resume: "Continue" },
    id: "space-rocks",
    pauseWhenHidden: true,
    nonce: "abc",
    gamepad: true,
    pauseWhenPadLost: false,
    zIndex: 20,
    hudMargin: 16,
});
// @ts-expect-error: an unknown option
GameUI.attach(canvas, { widht: 1280 });
// @ts-expect-error: fit is "expand" or "contain"
GameUI.attach(canvas, { fit: "cover" });
// @ts-expect-error: a target is needed
GameUI.attach();

// *** UI: properties and methods

const layer: GameUI.Box = ui.layer;
const stage: GameUI.Box = ui.stage;
const target: HTMLElement | null = ui.canvas;
const stageSize: number = ui.width + ui.height + ui.scale();
const tokens: GameUI.Theme = ui.theme;
const texts: GameUI.Texts = ui.texts;
const language: string = ui.language;
const mode: GameUI.InputMode = ui.inputMode;
ui.place();
const pointer: GameUI.Point = ui.toDesign(100, 200);
const onScreen: GameUI.Point = ui.toScreen(pointer.x, pointer.y);
ui.setLanguage("en", { back: "Return" });
ui.refresh();

// *** PAUSE AND EVENTS

ui.pause();
ui.pause("cutscene");
ui.resume("cutscene");
const isPaused: boolean = ui.isPaused();
const reasons: string[] = ui.pauseReasons();
const removers: GameUI.Remover[] = [
    ui.onPause(function (pauseReasons) { console.log(pauseReasons.join()); }),
    ui.onResume(function () { console.log("go on"); }),
    ui.on("pause", function (pauseReasons) { console.log(pauseReasons.length); }),
    ui.on("resume", function () { console.log("resume"); }),
    ui.on("open", function (screen) { console.log(screen.name, screen.box.elem, screen.data, screen.options.pauses); }),
    ui.on("close", function (screen) { console.log(screen.name); }),
    ui.on("back", function (screen) { console.log(screen.name); }),
    ui.on("focus", function (element) { console.log(element.tagName); }),
    ui.on("press", function (item, screen) { console.log(typeof item === "string" ? item : item.text, screen && screen.name); }),
    ui.on("input", function (inputMode) { console.log(inputMode === "pad"); }),
    ui.on("padconnect", function (gamepad) { console.log(gamepad.id); }),
    ui.on("paddisconnect", function (gamepad) { console.log(gamepad.index); }),
    ui.on("resize", function (width, height) { console.log(width * height); }),
];
removers.forEach(function (remove) { remove(); });
// @ts-expect-error: not an event
ui.on("paused", function () {});
// @ts-expect-error: resize tells numbers
ui.on("resize", function (width: string) { console.log(width); });

// *** SAVED DATA AND FULL SCREEN

const best: number = ui.storage.load("best", 0);
const isSaved: boolean = ui.storage.save("best", best + 1);
const canFullscreen: boolean = ui.fullscreen.isAvailable() && !ui.fullscreen.isOn();
const fullscreenOn: Promise<boolean> = ui.fullscreen.set(true);
const toggled: Promise<boolean> = ui.fullscreen.toggle();
const stopFollowing: GameUI.Remover = ui.fullscreen.onChange(function (isOn) { console.log(isOn); });

// *** SCREENS

type ShopData = { coins: number };
ui.screen<ShopData>("shop", function (box, data) {
    ui.title("Shop", { fontSize: 48, textColor: "#FFFFFF", bold: true, textAlign: "center", width: 400, css: { letterSpacing: "1px" } });
    ui.text("Coins: " + data.coins, { left: 0, top: 0, visible: 1, opacity: 0.8, position: "relative" });
    ui.text(function () { return "Asked at every open"; });
    const buy: GameUI.SmartButton = ui.button({ text: "Buy", width: 240, main: true, onClick: function (button) { console.log(button.elem); } });
    ui.button({ text: "Sell all", danger: true });
    const volume: GameUI.SliderPart = ui.slider({ text: "Volume", value: 3, min: 0, max: 5, step: 1, format: function (v) { return v * 20 + "%"; }, onChange: function (v) { console.log(v + 1); } });
    volume.setValue(4);
    const level: number = volume.value + volume.slider.value;
    const shake: GameUI.TogglePart = ui.toggle({ text: "Shake", value: 1, onChange: function (isOn) { console.log(isOn === true); } });
    shake.setValue(false);
    const speed: GameUI.ChoicePart = ui.choice({ text: "Speed", options: ["Slow", { value: 2, text: "Fast" }], value: 2, onChange: function (value) { console.log(value); } });
    speed.setValue("Slow");
    console.log(box.elem, buy, level, shake.value, speed.control, speed.lblText);
    const kit: GameUI.Kit = GameUI.kit;
    const row = kit.HGroup({ gap: 12 });
    kit.Label({ text: "Free layout" });
    kit.endGroup();
    kit.createIn(row, function () { return kit.Box(0, 0, 10, 10, { color: kit.Alpha(ui.theme.accent, 0.5) }); });
}, {
    label: "Shop",
    cover: "transparent",
    pauses: true,
    back: function (box, data) { return data.coins > 0; },
    overlay: false,
    root: false,
    onOpen: function (box, data) { console.log(box.elem, data.coins); },
    onClose: function (box) { console.log(box.elem); },
});
const opened: GameUI.Screen<ShopData> | null = ui.open<ShopData>("shop", { coins: 40 });
const top: GameUI.Screen | null = ui.top();
const anyOpen: boolean = ui.isOpen() || ui.isOpen("shop") || ui.isTakingInput();
const wentBack: boolean = ui.back();
ui.close("shop");
ui.close();
ui.closeAll();
// @ts-expect-error: build is a function
ui.screen("broken", "not a function");
// @ts-expect-error: an unknown screen option
ui.screen("broken", function () {}, { lable: "Broken" });

// *** READY SCREENS

type RunData = { score: number; best: number };
const chained: GameUI.UI = ui.menu<RunData>("over", {
    title: "Game over",
    text: function (data) { return "Score: " + data.score; },
    items: [
        { text: "Again", main: true, focus: true, onClick: function (data) { console.log(data.best); } },
        { text: "Shop", open: "shop", stay: false },
        { text: function (data) { return "Best: " + data.best; }, disabled: true, visible: function (data) { return data.best > 0; } },
        { text: "Quit", danger: true, confirm: { title: "Quit?", text: "The run is lost.", yes: "Quit", no: "Stay", danger: true } },
        { text: "Reset", confirm: true },
        { text: "Sure?", confirm: "Really?" },
        "settings",
        "fullscreen",
        "back",
        "resume",
    ],
    width: 300,
    align: "left",
    root: true,
    back: false,
    cover: "rgba(0, 0, 0, 0.8)",
    overlay: false,
    pauses: true,
    onOpen: function (box, data) { console.log(data.score); },
    onClose: function (box) { console.log(box); },
}).menu("title", { title: "Space Rocks", items: [{ text: "Play", onClick: function () {} }] });
// @ts-expect-error: not a word of a menu
ui.menu("bad", { items: ["quit"] });
// @ts-expect-error: label is not an option of a menu (its title is its label)
ui.menu("bad", { label: "Bad" });
// @ts-expect-error: an unknown option of an item
ui.menu("bad", { items: [{ text: "Play", onclick: function () {} }] });

ui.pauseMenu();
ui.pauseMenu({
    name: "pause",
    title: "Paused",
    text: "Take a breath",
    items: ["resume", "settings", { text: "Quit to title", danger: true, confirm: "Quit the run?", open: "title" }],
    width: 340,
    align: "center",
    button: "top-left",
    when: function () { return true; },
    back: true,
    cover: "rgba(0, 0, 0, 0.5)",
    overlay: false,
    pauses: true,
    onOpen: function (box) { console.log(box); },
    onClose: function (box) { console.log(box); },
});
ui.pauseMenu({ button: false });
// @ts-expect-error: root is not an option of the pause menu (Escape opens it)
ui.pauseMenu({ root: true });

const settings: GameUI.Settings = ui.settings({
    name: "settings",
    title: "Settings",
    items: [
        { type: "heading", text: "Sound" },
        { type: "slider", key: "music", text: "Music", value: 5, min: 0, max: 10, step: 1, format: function (v) { return v * 10 + "%"; } },
        { type: "toggle", key: "shake", text: "Screen shake", value: true },
        { type: "toggle", key: "hints", text: "Hints", value: 0 },
        { type: "choice", key: "difficulty", text: "Difficulty", options: ["Easy", "Normal", { value: "hard", text: "Hard" }], value: "Normal" },
        { type: "fullscreen" },
        { type: "button", text: "Reset the progress", onClick: function (data) { console.log(data); }, confirm: { text: "Sure?", danger: true } },
    ],
    onChange: function (key, value) { console.log(key, value); },
    save: true,
    storageKey: "settings-v1",
    backButton: true,
    back: true,
    cover: "transparent",
    overlay: true,
    pauses: true,
    onOpen: function (box) { console.log(box); },
    onClose: function (box) { console.log(box); },
});
const music = settings.get("music");
const setTo = settings.set("music", 7);
const allValues: { [key: string]: GameUI.SettingValue } = settings.values();
settings.reset();
console.log(settings.name, music, setTo, allValues);
// @ts-expect-error: a row needs its type
ui.settings({ items: [{ key: "music", text: "Music" }] });
// @ts-expect-error: a slider row needs its key
ui.settings({ items: [{ type: "slider", text: "Music" }] });
// @ts-expect-error: not a type of a row
ui.settings({ items: [{ type: "color", key: "tint" }] });

async function askThings(): Promise<void> {
    const isSure: boolean = await ui.confirm("Quit?");
    const isYes: boolean = await ui.confirm({ title: "Sell", text: "Sell the ship?", yes: "Sell", no: false, danger: true });
    const isOk: boolean = await ui.confirm();
    console.log(isSure, isYes, isOk);
}

// *** HUD

const hud: GameUI.Hud = ui.hud;
const hull: GameUI.HudBar = hud.bar({ corner: "top-left", label: "HULL", value: 80, max: 100, width: 240, color: "#7FE3B5", lowColor: "#E8796D", low: 0.25, showValue: true, format: function (value, max) { return value + " / " + max; } });
hull.set(50);
hull.setMax(120);
const hullNow: number = hull.value + hull.max;
const score: GameUI.HudCounter = hud.counter({ corner: "top-right", label: "Score", value: 0, format: function (value) { return value.toFixed(0); } });
score.set(10);
score.add();
score.add(5);
const clock: GameUI.HudTimer = hud.timer({ corner: "top", label: "Time", value: 90, format: "mm:ss" });
hud.timer({ format: function (seconds) { return seconds.toFixed(1) + " s"; } });
clock.set(89.5);
const dash: GameUI.HudRing = hud.ring({ corner: "bottom-left", label: "DASH", value: 0.5, size: 64, color: "#F1C74A", readyColor: "#7FE3B5" });
dash.set(1);
const wave: GameUI.HudText = hud.text({ corner: "bottom", text: "Wave 1" });
wave.set("Wave 2");
const menuButton: GameUI.HudButton = hud.button({ corner: "bottom-right", text: "Map", onClick: function () { console.log("map"); } });
hud.notice("Dash ready", { corner: "top", time: 1600, tone: "good" });
hud.notice(3);
hud.visible = 0;
hud.clear();
[hull.box, score.box, clock.box, dash.box, wave.box, menuButton.box].forEach(function (box) { console.log(box.elem); });
[hull, score, clock, dash, wave, menuButton].forEach(function (part) { part.remove(); });
console.log(hullNow, score.value, clock.value, dash.value);
// @ts-expect-error: not a corner
hud.bar({ corner: "middle" });
// @ts-expect-error: not a tone
hud.notice("Hi", { tone: "warning" });
// @ts-expect-error: not a format of the timer
hud.timer({ format: "hh:mm" });
// @ts-expect-error: a counter has no setMax
score.setMax(10);

// *** DIALOGUE

async function talk(): Promise<void> {
    const plan: string | undefined | null = await ui.dialogue({
        name: "Mira",
        portrait: "img/mira.png",
        text: ["The storm is coming.\nHold on.", { name: "Captain", portrait: "img/captain.png", side: "right", text: "Then we sail now." }],
        choices: [{ text: "Sail", value: "sail" }, "Wait"],
        speed: 45,
        side: "left",
        pauses: true,
        onType: function (letter) { console.log(letter); },
    });
    const level: number | string | undefined | null = await ui.dialogue({ text: "Pick a level", choices: [{ text: "One", value: 1 }, { text: "Two", value: 2 }] });
    const nothing = await ui.dialogue({ text: "Just a line", speed: 0 });
    console.log(plan, level, nothing);
}
// @ts-expect-error: not a side
ui.dialogue({ text: "Hi", side: "top" });

// *** AN EXTENSION

GameUI.extend(function (extendedUi: GameUI.UI, core: GameUICore) {
    const options: GameUI.ResolvedOptions = core.options;
    const area: number = core.safeArea.top + core.safeArea.right + core.safeArea.bottom + core.safeArea.left;
    const given = core.check("ui.hud.star()", { size: 3 }, ["size"]);
    const known = core.check("ui.hud.star()", { size: 3 }, { size: 1 });
    core.warn("ui.hud.star()", "a warning");
    const result: unknown = core.call("ui.hud.star(): onClick", function (a: number) { return a; }, 1);
    core.emit("press", "star", extendedUi.top());
    const text = core.value(function (data: { name: string }) { return data.name; }, { name: "Mira" });
    const plain = core.value("plain");
    const focused: HTMLElement | null = core.focus(extendedUi.stage) || core.focusFirst(extendedUi.stage) || core.focus(document.body);
    core.setPauseScreen("pause", function () { return true; });
    core.setPauseScreen(null);
    const stops: GameUI.Remover[] = [
        core.onPlace(function () {}),
        core.after(100, function () {}),
        core.every(100, function () {}),
        core.onDetach(function () {}),
        core.fullscreen.onChange(function () {}),
    ];
    const params: GameUI.KitParams = core.buttonParams({ text: "Star", main: true });
    const button: GameUI.KitObject = core.make(GameUI.kit.SmartButton, GameUI.kit.SmartButtonDefaults, params);
    const moves: boolean = core.reducedMotion();
    const factor: number = core.uiFactor();
    const saved: number = core.storage.load("stars", 0);
    console.log(options.width, area, given.size, known, result, text, plain, focused, stops, button, moves, factor, saved, core.theme.accent, core.texts.ok);
    const sizeOf = function (value: unknown): number {
        if (typeof value === "number") return value;
        return core.fail("ui.hud.star()", "the size is a number"); // never returns: no other return is needed
    };
    console.log(sizeOf(3));
});

ui.detach();

export { sameObject, version, isBundled, guardMs, english, turkish, darkTokens, lightAccent, eventNames, defaults, screenDefaults, sizes, names, step,
    layer, stage, target, stageSize, tokens, texts, language, mode, onScreen, isPaused, reasons, isSaved, canFullscreen, fullscreenOn, toggled,
    stopFollowing, opened, top, anyOpen, wentBack, chained, askThings, talk };
