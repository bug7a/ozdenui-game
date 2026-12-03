/* Bismillah */

/*

hello.js - OzdenUI Game v0.1 (the play check of examples/hello: the smallest page)

A player at the page: the square moves and bounces (the counter of the HUD counts), Escape pauses (the game's
updates stop while the pause menu is open, then go on), Enter resumes, the Menu button of the HUD by the mouse and by
a touch, Start and A of a gamepad; the light theme in Turkish. No console error or warning.
Pictures: _screens/hello-play.png, hello-pause.png, hello-pause-light-tr.png.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const tools = require("./_tools/play-tools.js");

const NAME = "hello";
const STILL_MS = 400; // the time the game must stand still under a screen

const updates = function (page) {
    return page.evaluate(function () { return window.__example.updates; });
};

const isPausedWith = async function (page, screen) {
    await tools.screen(page, screen, "the screen " + screen);
    tools.check(await page.evaluate(function () { return window.__example.paused; }), "the game is paused under " + screen);
};

const isPlaying = async function (page) {
    await tools.until(page, function () { return window.__example.screen === null && !window.__example.paused; }, null, "the game playing again");
};

// The game's updates stop while a screen is open
const standsStill = async function (page) {
    const before = await updates(page);
    await tools.pause(STILL_MS);
    const after = await updates(page);
    tools.check(after === before, "the game updated " + (after - before) + " times under the pause menu");
};

const runsAgain = async function (page) {
    const before = await updates(page);
    await tools.until(page, function (count) { return window.__example.updates > count + 5; }, before, "the game's updates again");
};

const play = async function (page) {
    const log = await tools.open(page);
    await tools.until(page, function () { return window.__example && window.__example.updates > 10; }, null, "the game loop");

    // It moves and the HUD counts a bounce
    const start = await tools.state(page);
    await page.evaluate(function () { window.__example.square.x = 1199; window.__example.square.speedX = 320; });
    await tools.until(page, function () { return window.__example.bounces >= 1; }, null, "a bounce counted");
    const moved = await tools.state(page);
    tools.check(moved.square.y !== start.square.y, "the square moves");
    const hudText = await page.evaluate(function () { return document.body.innerText; });
    tools.check(/Bounces/.test(hudText), "the HUD shows Bounces: " + hudText);
    await tools.shot(page, NAME, "play");

    // Keys: Escape pauses, Enter on Resume resumes
    await page.keyboard.press("Escape");
    await isPausedWith(page, "pause");
    await standsStill(page);
    await tools.shot(page, NAME, "pause");
    await page.keyboard.press("Enter");
    await isPlaying(page);
    await runsAgain(page);

    // The mouse: the Menu button of the HUD, then Resume
    await tools.clickText(page, "Menu");
    await isPausedWith(page, "pause");
    await standsStill(page);
    await tools.clickText(page, "Resume");
    await isPlaying(page);

    // A touch on the Menu button
    const menu = await page.evaluate(function () {
        const found = Array.from(document.querySelectorAll("button, [role=button]")).find(function (element) { return element.textContent.trim() === "Menu"; });
        const box = found.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    });
    await page.touchscreen.tap(menu.x, menu.y);
    await isPausedWith(page, "pause");
    await page.keyboard.press("Escape");
    await isPlaying(page);

    // A gamepad: Start pauses, A presses Resume
    await page.evaluate(function () { window.__fakePad.connect(); });
    await tools.tap(page, "start");
    await isPausedWith(page, "pause");
    await standsStill(page);
    await tools.tap(page, "a");
    await isPlaying(page);
    await runsAgain(page);

    // The light theme in Turkish
    await tools.reopen(page, "?theme=light&lang=tr");
    await tools.until(page, function () { return window.__example && window.__example.updates > 10; }, null, "the game loop (light, tr)");
    await page.keyboard.press("Escape");
    await isPausedWith(page, "pause");
    const turkish = await page.evaluate(function () { return document.body.innerText; });
    tools.check(/Sekme/.test(turkish) && /Duraklatıldı/.test(turkish) && /Devam et/.test(turkish), "the Turkish texts: " + turkish);
    await tools.shot(page, NAME, "pause-light-tr");

    tools.noProblems(log);
};

module.exports = { play };
