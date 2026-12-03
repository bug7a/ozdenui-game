/* Bismillah */

/*

OzdenUI Game Website - Samples - v26.12 (2026-12-02)

The code of the page (shown, not run), with the API of v0.1 as ../ozdenui-game/src/game-ui.d.ts types it (checked
2026-12-02): the package must keep it, or this file changes with it. The samples of the screens and the HUD are short
forms of the demo (the example star-courier of the package, demo/game.js). webpage-game-ui/plan.md lists every call
the page shows.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const SAMPLES = {};

SAMPLES.phaser = [
    'const game = new Phaser.Game({ width: 1280, height: 720, scene: MainScene });',
    '',
    '// The layer over the canvas: pass the game (its canvas comes a moment later)',
    'const ui = GameUI.attach(game, { width: 1280, height: 720 });',
    '',
    '// The game stops while a screen is open, and gets no key',
    'ui.onPause(() => game.scene.pause("main"));',
    'ui.onResume(() => game.scene.resume("main"));',
    '',
    '// Esc, Start or the Menu button open it; "settings" opens ui.settings()',
    'ui.settings({ items: [{ type: "slider", key: "music", text: "Music" }] });',
    'ui.pauseMenu({',
    '    items: ["resume", "settings", { text: "Quit", confirm: "Quit to the title?", onClick: quit }],',
    '});',
].join("\n");

SAMPLES.canvas = [
    'const canvas = document.querySelector("#game");',
    'const ui = GameUI.attach(canvas, { width: 1280, height: 720 });',
    '',
    'let isPaused = false;',
    'ui.onPause(() => { isPaused = true; });',
    'ui.onResume(() => { isPaused = false; });',
    '',
    'function frame(time) {',
    '    if (!isPaused) update(time);',
    '    draw();',
    '    requestAnimationFrame(frame);',
    '}',
    'requestAnimationFrame(frame);',
].join("\n");

SAMPLES.screens = [
    'ui.menu("title", {',
    '    title: "Star Courier",',
    '    root: true, // a title closes every screen under it',
    '    items: [',
    '        { text: "Play", main: true, onClick: startRun },',
    '        { text: "Settings", open: "settings" },',
    '    ],',
    '});',
    '',
    'ui.settings({',
    '    items: [',
    '        { type: "slider", key: "effects", text: "Effects", value: 6 },',
    '        { type: "toggle", key: "shake", text: "Screen shake", value: true },',
    '        { type: "choice", key: "difficulty", text: "Difficulty", options: ["Easy", "Normal", "Hard"], value: "Normal" },',
    '        { type: "fullscreen" }, // where the browser can',
    '    ],',
    '    // Saved for the next visit: every value at the start, then every change',
    '    onChange: (key, value) => { options[key] = value; },',
    '});',
    '',
    'ui.open("title");',
].join("\n");

SAMPLES.hud = [
    'const hull = ui.hud.bar({ corner: "top-left", label: "HULL", max: 100 });',
    'const clock = ui.hud.timer({ corner: "top", format: "mm:ss" });',
    'const score = ui.hud.counter({ corner: "top-right", label: "Score" });',
    'const dash = ui.hud.ring({ corner: "bottom-left", label: "DASH" });',
    '',
    'function updateHud() {',
    '    // Call them every frame: they write only when what they show changes',
    '    hull.set(ship.hull);',
    '    clock.set(playTime / 1000); // seconds',
    '    score.set(points);',
    '    dash.set(dashCharge); // 0 ... 1',
    '}',
    '',
    'ui.hud.notice("Dash ready", { tone: "good" });',
].join("\n");

SAMPLES.dialogue = [
    'const choice = await ui.dialogue({',
    '    name: "Mission Control",',
    '    portrait: "images/control.png",',
    '    text: "Courier, the station needs those stars.",',
    '    choices: ["Ready!", "Tell me more"],',
    '});',
    '',
    'if (choice === "Tell me more") {',
    '    await ui.dialogue({ name: "Mission Control", text: "Your hull takes four hits." });',
    '}',
    'startRun();',
].join("\n");

SAMPLES.cdn = '<script src="' + CONFIG.cdnScript + '"><\/script>';
SAMPLES.npm = "npm install ozdenui-game";
SAMPLES.attach = 'const ui = GameUI.attach(canvas, { width: 1280, height: 720 });';
SAMPLES.describe = [
    'ui.onPause(() => (isPaused = true));',
    'ui.onResume(() => (isPaused = false));',
    'ui.settings({ items: [{ type: "slider", key: "volume", text: "Volume" }] });',
    'ui.pauseMenu({ items: ["resume", "settings"] });',
].join("\n");
