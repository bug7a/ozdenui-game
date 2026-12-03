/* Bismillah */

/*

play-tools.js - OzdenUI Game v0.1 (the shared tools of the play checks of hello, pixi and three)

A play check (test/examples/<name>.js) gets a puppeteer Page at its example. These tools make that page again the
way the play needs it, then drive it as a player:
- open(page, query): a 1280 x 720 window, the fake gamepad (window.__fakePad, before the scripts of the page), every
  console error / warning and page error of the page from its first line on, then the example again with that
  query ("?theme=light&lang=tr"). -> { problems } (call noProblems(log) at the end)
- until(page, fn, arg, what): waits for fn(arg) in the page to be true (a clear error after TIMEOUT_MS)
- screen(page, name, what): waits for window.__example.screen to be name (null: no screen), then PRESS_GUARD_MS more
  when a screen came (WHY: a new screen ignores presses for GameUI.PRESS_GUARD_MS; a player is never that quick)
- state(page): a copy of window.__example (its getters read)
- clickText(page, text): a real mouse click on the middle of the visible element of the layer with that text
- tap(page, button): the fake pad's button pressed for two frames, then released ("a", "b", "start", "up"...)
- shot(page, name, state): the picture GU/_screens/<name>-<state>.png (the window, 1280 x 720)
- check(value, message): throws when value is not true
- WEBGL_ARGS: the flags of Chrome for the WebGL of three.js and PixiJS (headless Chrome on a machine without a GPU)
WHY a fake pad of its own (not test/harness.js): the harness has top-level names (pad, key, click...) that an
example's own script may use too.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "..", "..");
const SCREENS_FOLDER = path.join(ROOT, "_screens");
const VIEWPORT = { width: 1280, height: 720 };
const TIMEOUT_MS = 15000;
const POLL_MS = 50;
const PRESS_GUARD_MS = 250; // GameUI.PRESS_GUARD_MS (200) and a little
const SETTLE_MS = 300; // WHY: a screen fades in (GameUI.FADE_SECONDS) and a button eases its look: a picture waits for them
// WHY: Chrome 137+ gives no software WebGL by itself; a machine without a GPU (CI, a VM) needs SwiftShader allowed
const WEBGL_ARGS = ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"];
// WHY: messages of the browser's GPU process, not of the page (a software GL tells that a screenshot read its pixels)
const BROWSER_NOISE = /GL Driver Message|GPU stall due to ReadPixels|Automatic fallback to software WebGL|glBlitFramebuffer(ANGLE)?: Blit feedback loop/;

// The fake pad of the page: navigator.getGamepads gives it (the "standard" mapping, 17 buttons, 4 axes)
const installFakePad = function () {
    const BUTTONS = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, back: 8, start: 9, ls: 10, rs: 11, up: 12, down: 13, left: 14, right: 15, home: 16 };
    const slots = [null, null, null, null];
    let reads = 0;
    const makePad = function (index) {
        const buttons = [];
        for (let i = 0; i < 17; i++) buttons.push({ pressed: false, touched: false, value: 0 });
        return { id: "Fake pad (STANDARD GAMEPAD)", index: index, connected: true, mapping: "standard", timestamp: performance.now(), axes: [0, 0, 0, 0], buttons: buttons };
    };
    const announce = function (type, gamepad) {
        const event = new Event(type);
        Object.defineProperty(event, "gamepad", { value: gamepad });
        window.dispatchEvent(event);
    };
    const setButton = function (button, isPressed) {
        if (!slots[0]) throw new Error("__fakePad: connect() first");
        const state = slots[0].buttons[(typeof button === "number") ? button : BUTTONS[button]];
        state.pressed = isPressed;
        state.touched = isPressed;
        state.value = isPressed ? 1 : 0;
        slots[0].timestamp = performance.now();
    };
    // WHY two frames, not one read: the layer and the game both read the pads once a frame, and each must see a tap
    // (short of the 400 ms after which a held direction repeats); the time is the fallback of a hidden page
    const nextFrames = function () {
        return new Promise(function (resolve) {
            requestAnimationFrame(function () { requestAnimationFrame(resolve); });
            setTimeout(resolve, 500);
        });
    };
    Object.defineProperty(navigator, "getGamepads", {
        configurable: true,
        value: function () {
            reads++;
            return slots.slice();
        },
    });
    window.__fakePad = {
        connect: function () {
            if (!slots[0]) {
                slots[0] = makePad(0);
                announce("gamepadconnected", slots[0]);
            }
        },
        press: function (button) { setButton(button, true); },
        release: function (button) { setButton(button, false); },
        tap: async function (button) {
            setButton(button, true);
            await nextFrames();
            setButton(button, false);
            await nextFrames();
        },
        reads: function () { return reads; },
    };
};

const check = function (value, message) {
    if (!value) throw new Error(message);
};

const open = async function (page, query = "") {
    const log = { problems: [] };
    await page.setViewport(VIEWPORT);
    await page.evaluateOnNewDocument(installFakePad);
    page.on("console", function (message) {
        const type = message.type();
        if (type !== "error" && type !== "warn" && type !== "warning") return;
        if (BROWSER_NOISE.test(message.text())) return;
        log.problems.push(type + ": " + message.text());
    });
    page.on("pageerror", function (error) { log.problems.push("page error: " + error.message); });
    page.on("requestfailed", function (request) { log.problems.push("not loaded: " + request.url()); });
    page.on("response", function (response) {
        if (response.status() >= 400) log.problems.push(response.status() + " " + response.url());
    });
    const address = page.url().split("?")[0].split("#")[0];
    await page.goto(address + query, { waitUntil: "load" });
    return log;
};

// Another query in the same page (the listeners of open() stay)
const reopen = async function (page, query = "") {
    const address = page.url().split("?")[0].split("#")[0];
    await page.goto(address + query, { waitUntil: "load" });
};

const until = async function (page, fn, arg, what) {
    try {
        await page.waitForFunction(fn, { timeout: TIMEOUT_MS, polling: POLL_MS }, arg);
    } catch (error) {
        throw new Error("never came: " + what);
    }
};

const screen = async function (page, name, what) {
    await until(page, function (wanted) { return window.__example.screen === wanted; }, name, what);
    if (name !== null) await pause(PRESS_GUARD_MS);
};

const state = function (page) {
    return page.evaluate(function () {
        return JSON.parse(JSON.stringify(window.__example, function (key, value) { return (typeof value === "function") ? undefined : value; }));
    });
};

// The middle of the visible element of the layer whose own text is that text (a button, an item, a row)
const clickText = async function (page, text) {
    const point = await page.evaluate(function (wanted) {
        const all = Array.from(document.body.querySelectorAll("*")).filter(function (element) {
            if (element.textContent.trim() !== wanted) return false;
            const box = element.getBoundingClientRect();
            return box.width > 0 && box.height > 0 && getComputedStyle(element).visibility !== "hidden";
        });
        // WHY the last one: the innermost element with that text, on the top screen
        const found = all[all.length - 1];
        if (!found) return null;
        const box = found.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    }, text);
    check(point, "nothing of the layer shows the text \"" + text + "\"");
    await page.mouse.click(point.x, point.y);
};

const tap = async function (page, button) {
    await page.evaluate(function (name) { return window.__fakePad.tap(name); }, button);
};

const shot = async function (page, name, stateName) {
    fs.mkdirSync(SCREENS_FOLDER, { recursive: true });
    const file = path.join(SCREENS_FOLDER, name + "-" + stateName + ".png");
    await pause(SETTLE_MS);
    await page.screenshot({ path: file });
    return file;
};

const noProblems = function (log) {
    check(!log.problems.length, "the console: " + log.problems.slice(0, 5).join(" | "));
};

const pause = function (ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
};

module.exports = { open, reopen, until, screen, state, clickText, tap, shot, check, noProblems, pause, WEBGL_ARGS, VIEWPORT };
