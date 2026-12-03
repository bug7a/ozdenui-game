/* Bismillah */

/*

pixi.js - OzdenUI Game v0.1 (the play check of examples/pixi: PixiJS 8 under the layer)

A player at the field of shapes: a click on the empty field, Space and A of a gamepad add shapes (the HUD counter
counts, a notice at 100); Escape pauses and the ticker of PixiJS really stops (its frames and the shapes stand still,
then go on); the settings by keys and by the pad change the scene (the speed, one color); the Menu button by the
mouse (a click on the UI adds no shape); the saved settings come back in the light theme in Turkish. No console error
or warning. Chrome needs WebGL: play-tools.js WEBGL_ARGS.
Pictures: _screens/pixi-play.png, pixi-settings.png, pixi-pause-light-tr.png.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const tools = require("./_tools/play-tools.js");

const NAME = "pixi";
const STILL_MS = 400;
const ONE_COLOR = 0x22d3ee;

const read = function (page, key) {
    return page.evaluate(function (name) { return window.__example[name]; }, key);
};

const waitFor = function (page, key, value, what) {
    return tools.until(page, function (wanted) { return window.__example[wanted.key] === wanted.value; }, { key: key, value: value }, what);
};

// The ticker is stopped and nothing moves under a screen
const standsStill = async function (page) {
    tools.check(await read(page, "isTickerOn") === false, "the ticker of PixiJS runs under the pause menu");
    const before = await tools.state(page);
    await tools.pause(STILL_MS);
    const after = await tools.state(page);
    tools.check(after.frames === before.frames, "PixiJS drew " + (after.frames - before.frames) + " frames under the pause menu");
    tools.check(after.firstX === before.firstX, "a shape moved under the pause menu");
};

const runsAgain = async function (page) {
    await waitFor(page, "paused", false, "the game playing again");
    const before = await read(page, "frames");
    await tools.until(page, function (count) { return window.__example.frames > count + 5; }, before, "the frames of PixiJS again");
};

const play = async function (page) {
    const log = await tools.open(page);
    await tools.until(page, function () { return window.__example && window.__example.frames > 10; }, null, "the ticker of PixiJS");
    tools.check(await read(page, "shapes") === 40, "40 shapes at the start");

    // Adding shapes: a click on the empty field, Space, A of the pad
    await page.mouse.click(640, 420);
    await waitFor(page, "shapes", 50, "10 shapes by a click");
    await page.keyboard.press("Space");
    await waitFor(page, "shapes", 60, "10 shapes by Space");
    await page.evaluate(function () { window.__fakePad.connect(); });
    await tools.tap(page, "a");
    await waitFor(page, "shapes", 70, "10 shapes by A of the pad");
    tools.check(await read(page, "inputMode") === "pad", "the input mode is pad after A");
    await page.keyboard.press("Space");
    await page.keyboard.press("Space");
    await page.keyboard.press("Space");
    await waitFor(page, "shapes", 100, "100 shapes");
    const text = await page.evaluate(function () { return document.body.innerText; });
    tools.check(/100 shapes!/.test(text), "the notice of 100 shapes: " + text);
    tools.check(/Shapes\s*100/.test(text), "the counter shows 100: " + text);
    await tools.shot(page, NAME, "play");

    // Keys: Escape pauses (the ticker stops), Down + Enter opens Settings
    await page.keyboard.press("Escape");
    await tools.screen(page, "pause", "the pause menu");
    await standsStill(page);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await tools.screen(page, "settings", "the settings by keys");
    await page.keyboard.press("ArrowRight");
    await waitFor(page, "speed", 6, "the speed 6 by the Right key");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowLeft");
    await waitFor(page, "isManyColors", false, "Many colors off by the Left key");
    const tints = await read(page, "tints");
    tools.check(tints.every(function (tint) { return tint === ONE_COLOR; }), "the shapes have one color: " + tints);
    await standsStill(page);
    await tools.shot(page, NAME, "settings");

    // The pad: up to the speed, right, then B twice (back to the pause menu, then the game)
    await tools.tap(page, "up");
    await tools.tap(page, "right");
    await waitFor(page, "speed", 7, "the speed 7 by the pad");
    await tools.tap(page, "b");
    await tools.screen(page, "pause", "back to the pause menu by B");
    await tools.tap(page, "b");
    await tools.screen(page, null, "the game by B");
    await runsAgain(page);
    tools.check(await read(page, "isTickerOn") === true, "the ticker runs again");

    // The mouse: the Menu button (no shape is added under it), then Resume
    await tools.clickText(page, "Menu");
    await tools.screen(page, "pause", "the pause menu by the Menu button");
    await standsStill(page);
    await tools.clickText(page, "Resume");
    await runsAgain(page);
    tools.check(await read(page, "shapes") === 100, "a click on the UI added shapes");

    // The light theme in Turkish: the settings were saved
    await tools.reopen(page, "?theme=light&lang=tr");
    await tools.until(page, function () { return window.__example && window.__example.frames > 10; }, null, "the ticker of PixiJS (light, tr)");
    tools.check(await read(page, "speed") === 7 && await read(page, "isManyColors") === false, "the saved settings came back");
    await page.evaluate(function () { window.__fakePad.connect(); });
    await tools.tap(page, "start");
    await tools.screen(page, "pause", "the pause menu by Start");
    await standsStill(page);
    const turkish = await page.evaluate(function () { return document.body.innerText; });
    tools.check(/Şekiller/.test(turkish) && /Duraklatıldı/.test(turkish) && /Ayarlar/.test(turkish), "the Turkish texts: " + turkish);
    await tools.shot(page, NAME, "pause-light-tr");

    tools.noProblems(log);
};

module.exports = { play };
