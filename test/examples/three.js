/* Bismillah */

/*

three.js - OzdenUI Game v0.1 (the play check of examples/three: three.js r187 under the layer)

A player at the knot: a click, a touch, Space and A of a gamepad spin it; Escape pauses and the animation loop of the
renderer really stops (its frames, the knot and the HUD timer stand still, then go on from the same time); the
settings by the mouse, the keys and the pad change the scene (wireframe, rotation speed) and draw one frame behind
the menu; a square window with devicePixelRatio 2 (the canvas in device pixels, the layer on its CSS rectangle, the
HUD in its corners); the saved settings in the light theme in Turkish. No console error or warning.
Chrome needs WebGL: play-tools.js WEBGL_ARGS.
Pictures: _screens/three-play.png, three-settings.png, three-play-light-tr.png.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const tools = require("./_tools/play-tools.js");

const NAME = "three";
const STILL_MS = 400;
const SQUARE = { width: 1000, height: 1000, deviceScaleFactor: 2 };

const read = function (page, key) {
    return page.evaluate(function (name) { return window.__example[name]; }, key);
};

const waitFor = function (page, key, value, what) {
    return tools.until(page, function (wanted) { return window.__example[wanted.key] === wanted.value; }, { key: key, value: value }, what);
};

const isRunning = function (page, what) {
    return tools.until(page, function () { return window.__example && window.__example.frames > 10; }, null, what);
};

// The loop of the renderer is stopped: no frame, the knot and the time stand still
const standsStill = async function (page) {
    const before = await tools.state(page);
    await tools.pause(STILL_MS);
    const after = await tools.state(page);
    tools.check(after.frames === before.frames, "three.js drew " + (after.frames - before.frames) + " loop frames under the pause menu");
    tools.check(after.rotationY === before.rotationY && after.seconds === before.seconds, "the knot or the timer moved under the pause menu");
};

const MAX_FRAME_SECONDS = 0.05; // examples/three/game.js: a frame counts at most this much

const runsAgain = async function (page, secondsAtPause) {
    await waitFor(page, "paused", false, "the game playing again");
    const before = await read(page, "frames");
    await tools.until(page, function (count) { return window.__example.frames > count + 5; }, before, "the loop of three.js again");
    // WHY by the frames: the game counts at most MAX_FRAME_SECONDS a frame; a slow machine (a runner of CI) draws many
    // frames before this check comes, so a fixed second was too little; the pause itself would be far more
    const now = await page.evaluate(function () { return { seconds: window.__example.seconds, frames: window.__example.frames }; });
    const most = secondsAtPause + (now.frames - before) * MAX_FRAME_SECONDS + 0.1;
    tools.check(now.seconds <= most, "the timer counted the pause: " + secondsAtPause + " -> " + now.seconds + " in " + (now.frames - before) + " frames");
};

// The rectangle of the visible element of the layer with that text
const rectOf = function (page, text) {
    return page.evaluate(function (wanted) {
        const found = Array.from(document.body.querySelectorAll("*")).reverse().find(function (element) {
            const box = element.getBoundingClientRect();
            return element.textContent.trim() === wanted && box.width > 0;
        });
        if (!found) return null;
        const box = found.getBoundingClientRect();
        return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
    }, text);
};

const play = async function (page) {
    const log = await tools.open(page);
    await isRunning(page, "the loop of three.js");

    // Spins: a click on the empty canvas, Space, A of the pad (and the timer counts)
    await page.mouse.click(300, 500);
    await waitFor(page, "spins", 1, "a spin by a click");
    await page.keyboard.press("Space");
    await waitFor(page, "spins", 2, "a spin by Space");
    await page.evaluate(function () { window.__fakePad.connect(); });
    await tools.tap(page, "a");
    await waitFor(page, "spins", 3, "a spin by A of the pad");
    await tools.until(page, function () { return window.__example.seconds > 1.2; }, null, "the timer past 1 s");
    const text = await page.evaluate(function () { return document.body.innerText; });
    tools.check(/Time\s*0:01/.test(text), "the HUD timer shows 0:01: " + text);
    await tools.shot(page, NAME, "play");

    // Escape pauses: the loop stops
    await page.keyboard.press("Escape");
    await tools.screen(page, "pause", "the pause menu");
    await standsStill(page);
    const secondsAtPause = await read(page, "seconds");

    // The mouse opens Settings; the pad turns the wireframe on; the keys raise the speed
    await tools.clickText(page, "Settings");
    await tools.screen(page, "settings", "the settings by a click");
    await tools.tap(page, "down");
    await tools.tap(page, "a");
    await waitFor(page, "wireframe", true, "the wireframe by the pad");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowRight");
    await waitFor(page, "speed", 5, "the speed 5 by the Right key");
    await standsStill(page);
    await tools.shot(page, NAME, "settings");

    // Escape twice: back to the pause menu, then the game (the timer goes on from the same time)
    await page.keyboard.press("Escape");
    await tools.screen(page, "pause", "back to the pause menu by Escape");
    await page.keyboard.press("Escape");
    await runsAgain(page, secondsAtPause);

    // A touch on the canvas spins it; the Menu button by a touch pauses
    await page.touchscreen.tap(300, 500);
    await waitFor(page, "spins", 4, "a spin by a touch");
    tools.check(await read(page, "inputMode") === "touch", "the input mode is touch");
    const menu = await rectOf(page, "Menu");
    await page.touchscreen.tap((menu.left + menu.right) / 2, (menu.top + menu.bottom) / 2);
    await tools.screen(page, "pause", "the pause menu by a touch on Menu");
    tools.check(await read(page, "spins") === 4, "a touch on the UI reached the game");
    await tools.tap(page, "start");
    await runsAgain(page, await read(page, "seconds"));

    // A square window at devicePixelRatio 2: the canvas has device pixels, the layer its CSS rectangle
    await page.setViewport(SQUARE);
    await tools.reopen(page, "?theme=light&lang=tr");
    await isRunning(page, "the loop of three.js (square, light, tr)");
    const canvasSize = await page.evaluate(function () { return { width: document.querySelector("canvas").width, css: document.querySelector("canvas").clientWidth }; });
    tools.check(canvasSize.width === SQUARE.width * 2 && canvasSize.css === SQUARE.width, "the canvas in device pixels: " + JSON.stringify(canvasSize));
    const squareMenu = await rectOf(page, "Menü");
    tools.check(squareMenu && squareMenu.right <= SQUARE.width && squareMenu.right > SQUARE.width - 80 && squareMenu.top < 80, "the Menu button in the top-right corner of a square window: " + JSON.stringify(squareMenu));
    tools.check(await read(page, "wireframe") === true && await read(page, "speed") === 5, "the saved settings came back");

    // Back to 1280 x 720: the camera, the canvas and the layer follow the window
    await page.setViewport(tools.VIEWPORT);
    await tools.until(page, function () { return document.querySelector("canvas").clientWidth === 1280; }, null, "the canvas follows the window");
    await tools.until(page, function () { return window.__example.seconds > 1.2; }, null, "the timer past 1 s (light, tr)");
    const turkish = await page.evaluate(function () { return document.body.innerText; });
    tools.check(/Süre/.test(turkish) && /Döndürmek/.test(turkish) && /Menü/.test(turkish), "the Turkish texts: " + turkish);
    const wideMenu = await rectOf(page, "Menü");
    tools.check(wideMenu.right > 1180 && wideMenu.right <= 1280, "the Menu button follows the window: " + JSON.stringify(wideMenu));
    await tools.shot(page, NAME, "play-light-tr");

    tools.noProblems(log);
};

module.exports = { play };
