/* Bismillah */

/*

star-courier.js - OzdenUI Game v0.1 (the play check of examples/star-courier)

play(page, h): a player plays the demo of the site. The title by keys -> the briefing (Enter shows the whole page,
"Tell me more", the second page) -> play: the arrows move, Space dashes (the ring empties), a tap on a star flies
there and takes it (the score and the timer of the HUD change) -> the Menu button and Start of the pad open the pause
(a press on a button never reaches the canvas, a press on the empty field does) -> Escape, pause -> settings: Effects
by the arrows and by the D-pad -> a reload keeps it -> game over (the hook sets the hull to 1 and drops a meteor) ->
Try again -> Restart and Quit ask first -> the same in Turkish (?lang=tr) -> the light theme -> taps of a phone.
No console error or warning. The pictures: _screens/star-courier-<state>.png (1280 x 720).
WHY its own tools (h is not used): the play runs the same under test/run.js (examples) and alone
(node test/examples/_tools/run-plays.js star-courier, which gives no helpers).

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const fs = require("fs");
const path = require("path");

const NAME = "star-courier";
const SCREENS_FOLDER = path.resolve(__dirname, "..", "..", "_screens");
const VIEWPORT = { width: 1280, height: 720 };
const TIMEOUT_MS = 15000;
const POLL_MS = 50;
const GUARD_MS = 260; // a new screen ignores presses for 200 ms (GameUI.PRESS_GUARD_MS)
const HOLD_MS = 400;
const PRESS_TRIES = 4;
const METEOR_TRIES = 8;
const METEOR_EVERY_MS = 1000;
const MOVE_PX = 80; // an arrow held until the ship went this far
const HINTS = { keys: "Arrows / WASD: move · Space: dash · Esc: pause", pad: "Stick: move · A: dash · Start: pause", pointer: "Tap or click to fly · Menu: pause" };

// *** THE FAKE PAD (in the page, before its scripts): navigator.getGamepads gives it. The "examples" group of
// test/run.js installs its own one first (the same connect() and tap()): then that one is used

const installFakePad = function () {
    if (window.__fakePad) return;
    const BUTTONS = { a: 0, b: 1, start: 9, up: 12, down: 13, left: 14, right: 15 };
    const slots = [null, null, null, null];
    const waiters = [];
    const makePad = function () {
        const buttons = [];
        for (let i = 0; i < 17; i++) buttons.push({ pressed: false, touched: false, value: 0 });
        return { id: "Fake pad (STANDARD GAMEPAD)", index: 0, connected: true, mapping: "standard", timestamp: performance.now(), axes: [0, 0, 0, 0], buttons: buttons };
    };
    const setButton = function (name, isPressed) {
        const state = slots[0].buttons[BUTTONS[name]];
        state.pressed = isPressed;
        state.touched = isPressed;
        state.value = isPressed ? 1 : 0;
        slots[0].timestamp = performance.now();
    };
    // WHY a read, with a time as the fallback: a tap must last one read of the pads (a held direction repeats)
    const nextRead = function () {
        return new Promise(function (resolve) {
            waiters.push(resolve);
            setTimeout(resolve, 500);
        });
    };
    Object.defineProperty(navigator, "getGamepads", {
        configurable: true,
        value: function () {
            waiters.splice(0).forEach(function (resolve) { queueMicrotask(resolve); });
            return slots.slice();
        },
    });
    window.__fakePad = {
        connect: function () {
            if (slots[0]) return;
            slots[0] = makePad();
            const event = new Event("gamepadconnected");
            Object.defineProperty(event, "gamepad", { value: slots[0] });
            window.dispatchEvent(event);
        },
        tap: async function (name) {
            setButton(name, true);
            await nextRead();
            setButton(name, false);
            await nextRead();
        },
    };
};

// *** TOOLS:

const check = function (value, message) {
    if (!value) throw new Error(message);
};

const wait = function (ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
};

const state = function (page) {
    return page.evaluate(function () {
        return JSON.parse(JSON.stringify(window.__example, function (key, value) { return (typeof value === "function") ? undefined : value; }));
    });
};

const until = async function (page, fn, arg, what) {
    try {
        await page.waitForFunction(fn, { timeout: TIMEOUT_MS, polling: POLL_MS }, arg);
    } catch (error) {
        const now = await state(page).catch(function () { return {}; });
        throw new Error("never came: " + what + " (screen \"" + now.screen + "\", mode \"" + now.mode + "\")");
    }
};

const untilScreen = function (page, name) {
    return until(page, function (wanted) { return window.__example && window.__example.screen === wanted; }, name, "the screen \"" + name + "\"");
};

// The state at the first look that sees the game playing is kept in window.__playSeen (the check of a new run reads it).
// WHY: on a slow machine (the macOS runner of CI) a meteor hit the ship before a later look came
const isPlayingKept = function () {
    const example = window.__example;
    const isPlaying = example.mode === "play" && !example.paused && example.screen === "";
    if (isPlaying && !window.__playSeen) {
        const timer = Array.from(document.querySelectorAll(".game-ui-root *")).find(function (element) {
            return !element.children.length && /^\d\d:\d\d$/.test(element.textContent.trim());
        });
        const timerText = timer ? timer.textContent.trim() : null;
        window.__playSeen = { hull: example.hull, score: example.score, starsTaken: example.starsTaken, timerText: timerText };
    }
    return isPlaying;
};

const forgetPlaySeen = function (page) {
    return page.evaluate(function () { window.__playSeen = null; });
};

const untilPlaying = async function (page) {
    await forgetPlaySeen(page);
    return until(page, isPlayingKept, null, "the game plays");
};

// The texts the player sees in the layer (its leaves, not under an inert screen), in the order of the page
const layerTexts = function (page) {
    return page.evaluate(function () {
        // WHY every root: the bundle's page of basic.js has the class too (empty), the layer is the other one
        return Array.from(document.querySelectorAll(".game-ui-root *")).filter(function (element) {
            if (element.children.length || !element.textContent.trim()) return false;
            const box = element.getBoundingClientRect();
            // WHY > 1: the copy of a dialogue page for a screen reader is 1 px (the letters seen are aria-hidden)
            return box.width > 1 && box.height > 1 && !element.closest("[inert]") && getComputedStyle(element).visibility !== "hidden";
        }).map(function (element) { return element.textContent.trim(); });
    });
};

const focusedText = function (page) {
    return page.evaluate(function () { return document.activeElement ? document.activeElement.textContent.trim() : ""; });
};

// Conditions in the page (for until and pressUntil)
const isScreen = function (wanted) { return window.__example.screen === wanted; };
const isFocused = function (wanted) { return Boolean(document.activeElement) && document.activeElement.textContent.trim() === wanted; };
const isPlaying = function () { return window.__example.mode === "play" && !window.__example.paused && window.__example.screen === ""; };

// A real mouse click on the middle of the visible element of the layer whose text is that text
const clickText = async function (page, text) {
    const point = await page.evaluate(function (wanted) {
        const all = Array.from(document.body.querySelectorAll(".game-ui-root *")).filter(function (element) {
            if (element.textContent.trim() !== wanted) return false;
            const box = element.getBoundingClientRect();
            return box.width > 1 && box.height > 1 && !element.closest("[inert]");
        });
        const found = all[all.length - 1]; // WHY the last: the innermost element with that text
        if (!found) return null;
        const box = found.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    }, text);
    check(point, "nothing of the layer shows the text \"" + text + "\"");
    await page.mouse.click(point.x, point.y);
};

const press = async function (page, key) {
    await page.keyboard.press(key);
    await wait(60);
};

// A key pressed again (at most PRESS_TRIES times) until fn(arg) is true in the page: a player presses again when
// nothing happened. WHY: with a software GPU a frame takes 100 ms, and a press in the first 200 ms of a screen is
// ignored on purpose (GameUI.PRESS_GUARD_MS)
const pressUntil = async function (page, key, fn, arg, what) {
    await watchKeys(page);
    // WHY: on a slow machine the page may be there already (a dialogue typed its page to the end by itself before
    // Enter came); a press then went one step too far (Enter on Ready!: the run started). A player would not press.
    if (await page.evaluate(fn, arg)) return;
    const timeout = await answerTimeOf(page);
    for (let i = 0; i < PRESS_TRIES; i++) {
        // WHY again before each try: the answer to the last press may come just after its wait
        if (i > 0 && await page.evaluate(fn, arg)) return;
        await page.keyboard.press(key);
        try {
            await page.waitForFunction(fn, { timeout: timeout, polling: POLL_MS }, arg);
            return;
        } catch (error) {
            // WHY: nothing happened yet; the player presses again
        }
    }
    throw new Error("never came after " + PRESS_TRIES + " presses of " + key + ": " + what + " " + (await pageReport(page)));
};

// How long a press may take to show, from the frames of the page now: ANSWER_FRAMES frames, at least GUARD_MS * 2.
// WHY: the Windows runner of CI drew 6 frames a second; a fixed second was too short, and the press made again
// went one step too far (Enter on the whole page, then Enter again on Ready!: the run had started)
const ANSWER_FRAMES = 12;
const answerTimeOf = async function (page) {
    const frameMs = await page.evaluate(function () {
        return new Promise(function (resolve) {
            const startedAt = performance.now();
            let frames = 0;
            const count = function () {
                frames++;
                if (frames < 5) requestAnimationFrame(count);
                else resolve((performance.now() - startedAt) / frames);
            };
            requestAnimationFrame(count);
        });
    });
    return Math.max(GUARD_MS * 4, Math.round(frameMs * ANSWER_FRAMES));
};

// The keys the page saw (counted at the window, before the layer), for the report of a press that never came
const watchKeys = function (page) {
    return page.evaluate(function () {
        if (window.__keysSeen) return;
        window.__keysSeen = [];
        ["keydown", "keyup"].forEach(function (type) {
            window.addEventListener(type, function (event) {
                window.__keysSeen.push(type[3] + ":" + event.key + (event.defaultPrevented ? "!" : "") + "@" + Math.round(performance.now()));
                if (window.__keysSeen.length > 12) window.__keysSeen.shift();
            }, true);
        });
    });
};

// WHY: a press that never came on a slow runner of CI is found only from what the page was doing then
const pageReport = function (page) {
    return page.evaluate(function () {
        return new Promise(function (resolve) {
            let frames = 0;
            const count = function () { frames++; if (frames < 1000) requestAnimationFrame(count); };
            requestAnimationFrame(count);
            setTimeout(function () {
                const layer = document.querySelector(".game-ui-root");
                const active = document.activeElement;
                resolve(JSON.stringify({
                    screen: window.__example.screen, mode: window.__example.mode, paused: window.__example.paused,
                    focused: active ? (active.tagName + " " + active.textContent.trim().slice(0, 30)) : null,
                    hasFocus: document.hasFocus(), visibility: document.visibilityState,
                    layerClass: layer ? layer.className : null, framesIn500ms: frames, keys: window.__keysSeen,
                    now: Math.round(performance.now()),
                }));
            }, 500);
        });
    });
};

// The same for a click on a text of the layer
const clickUntil = async function (page, text, fn, arg, what) {
    for (let i = 0; i < PRESS_TRIES; i++) {
        await clickText(page, text);
        try {
            await page.waitForFunction(fn, { timeout: await answerTimeOf(page), polling: POLL_MS }, arg);
            return;
        } catch (error) {
            // WHY: nothing happened yet; the player clicks again
        }
    }
    throw new Error("never came after " + PRESS_TRIES + " clicks on \"" + text + "\": " + what);
};

const tap = async function (page, button) {
    await page.evaluate(function (name) { return window.__fakePad.tap(name); }, button);
    await wait(60);
};

const shot = async function (page, stateName) {
    fs.mkdirSync(SCREENS_FOLDER, { recursive: true });
    await page.screenshot({ path: path.join(SCREENS_FOLDER, NAME + "-" + stateName + ".png") });
};

const openExample = async function (page, query) {
    const address = page.url().split("?")[0].split("#")[0];
    await page.goto(address + query, { waitUntil: "load" });
    await untilScreen(page, "title");
    await wait(GUARD_MS);
};

// The dashoffset of the circles of the HUD ring
const ringPaint = function (page) {
    return page.evaluate(function () {
        return Array.from(document.querySelectorAll(".game-ui-root svg circle")).map(function (circle) { return circle.getAttribute("stroke-dashoffset"); }).join(",");
    });
};

// *** THE STEPS:

// The title by keys, the briefing with "Tell me more" (typed: Enter shows the whole page first)
const briefingByKeys = async function (page, texts) {
    check((await focusedText(page)) === texts.play, "the focus starts on " + texts.play);
    await pressUntil(page, "Enter", isScreen, "dialogue", "Enter on Play opens the briefing");
    await wait(GUARD_MS);
    check((await layerTexts(page)).includes(texts.speaker), "the dialogue shows the speaker " + texts.speaker);
    await pressUntil(page, "Enter", isFocused, texts.ready, "Enter shows the whole page, then the choices (" + texts.ready + " focused)");
    await shot(page, "briefing");
    await press(page, "ArrowDown");
    if ((await focusedText(page)) !== texts.tellMore) await press(page, "ArrowRight");
    check((await focusedText(page)) === texts.tellMore, "the arrows go to " + texts.tellMore);
    await pressUntil(page, "Enter", function (wanted) { return document.body.textContent.includes(wanted); }, texts.page2Start, "the second page");
    await wait(GUARD_MS);
    check((await state(page)).mode === "title", "the run starts after the briefing");
    await endDialogue(page);
};

// Enter shows the whole page, the next Enter ends the dialogue (no choices)
const endDialogue = async function (page) {
    await pressUntil(page, "Enter", function () { return window.__example.screen !== "dialogue"; }, null, "the end of the dialogue");
    await untilPlaying(page);
};

// Play -> the briefing (the whole page, Ready!) -> the run, by keys
const startRunByKeys = async function (page, readyText) {
    await pressUntil(page, "Enter", isScreen, "dialogue", "Enter on Play opens the briefing");
    await wait(GUARD_MS);
    await pressUntil(page, "Enter", isFocused, readyText, readyText + " focused");
    await pressUntil(page, "Enter", isPlaying, null, "Enter on " + readyText + " starts the run");
};

// A tap on the star nearest the middle line (away from the HUD): the ship flies there and takes it
const collectStar = async function (page) {
    const before = await state(page);
    const star = before.stars.sort(function (a, b) { return Math.abs(a.y - 380) - Math.abs(b.y - 380); })[0];
    const point = await page.evaluate(function (spot) {
        const rect = document.getElementById("game").getBoundingClientRect();
        return { x: rect.left + spot.x * rect.width / 1280, y: rect.top + spot.y * rect.height / 720 };
    }, star);
    await page.mouse.click(point.x, point.y);
    check((await state(page)).fieldPresses === before.fieldPresses + 1, "a press on the empty field reaches the canvas");
    await until(page, function (taken) { return window.__example.starsTaken > taken; }, before.starsTaken, "the ship takes the star it was sent to");
};

const hasText = function (wanted) {
    return Array.from(document.querySelectorAll(".game-ui-root *")).some(function (element) {
        return !element.children.length && element.textContent.trim() === wanted && !element.closest("[inert]");
    });
};

const moveDashAndCollect = async function (page) {
    const before = await state(page);
    const atStart = await page.evaluate(function () { return window.__playSeen; });
    check(atStart && atStart.hull === 100 && atStart.score === 0 && atStart.starsTaken === 0, "a new run: hull 100, score 0: " + JSON.stringify(atStart));
    check(atStart.timerText === "00:00", "the timer shows 00:00 at the start: " + atStart.timerText);
    check((await layerTexts(page)).includes(HINTS.keys), "the hint of the keys after a key");

    // WHY until a distance, not a time: with a software GPU (the flags of the WebGL examples) a frame takes 100 ms
    await page.keyboard.down("ArrowRight");
    await until(page, function (goalX) { return window.__example.ship.x > goalX; }, before.ship.x + MOVE_PX, "ArrowRight moves the ship");
    await page.keyboard.up("ArrowRight");
    const moved = await state(page);
    await wait(HOLD_MS);
    check((await state(page)).ship.x - moved.ship.x < MOVE_PX, "the ship stops when the arrow is up");

    const ringBefore = await ringPaint(page);
    await press(page, "Space");
    await until(page, function () { return window.__example.dashCharge < 1; }, null, "Space dashes (the charge drops)");
    await wait(100);
    check((await ringPaint(page)) !== ringBefore, "the DASH ring of the HUD empties");

    await collectStar(page);
    const after = await state(page);
    check(after.score >= 10 && (await layerTexts(page)).includes(String(after.score)), "the score counter shows " + after.score);
    check((await layerTexts(page)).includes(HINTS.pointer), "the hint of the pointer after a click");
    await until(page, function () {
        return Array.from(document.querySelectorAll(".game-ui-root *")).some(function (element) {
            return !element.children.length && /^00:0[1-9]$/.test(element.textContent.trim());
        });
    }, null, "the timer of the HUD runs (00:01...)");
    await until(page, hasText, "Dash ready", "the notice \"Dash ready\" when the ring is full again");
    await shot(page, "play");
};

const pauseByButtonAndPad = async function (page, menuText) {
    const presses = (await state(page)).fieldPresses;
    await clickUntil(page, menuText, isScreen, "pause", "the Menu button opens the pause");
    check((await state(page)).fieldPresses === presses, "a press on the Menu button never reaches the canvas");
    check((await state(page)).paused, "the game is paused under the pause menu");
    const shipThen = (await state(page)).ship;
    await wait(300);
    const shipNow = (await state(page)).ship;
    check(shipThen.x === shipNow.x && shipThen.y === shipNow.y, "nothing moves while paused");
    await wait(GUARD_MS);
    await press(page, "Escape");
    await untilPlaying(page);

    await page.evaluate(function () { window.__fakePad.connect(); });
    await tap(page, "start");
    await untilScreen(page, "pause");
    await wait(GUARD_MS);
    await tap(page, "start");
    await untilPlaying(page);
    check((await layerTexts(page)).includes(HINTS.pad), "the hint of the pad after a press of the pad");
};

const settingsByKeysAndPad = async function (page) {
    await press(page, "Escape");
    await untilScreen(page, "pause");
    await wait(GUARD_MS);
    await shot(page, "pause");
    await press(page, "ArrowDown");
    check((await focusedText(page)) === "Settings", "ArrowDown goes to Settings");
    await pressUntil(page, "Enter", isScreen, "settings", "Enter on Settings opens them");
    await wait(GUARD_MS);
    const start = (await state(page)).settings.effects;
    check(start === 6, "Effects starts at 6");
    await press(page, "ArrowRight");
    check((await state(page)).settings.effects === 7, "ArrowRight on Effects: 7");
    await tap(page, "right");
    check((await state(page)).settings.effects === 8, "the D-pad right on Effects: 8");
    await tap(page, "down");
    await tap(page, "down");
    await tap(page, "right"); // Difficulty: Normal -> Hard
    check((await state(page)).settings.difficulty === "hard", "the D-pad changes the Difficulty choice");
    await tap(page, "left");
    check((await state(page)).settings.difficulty === "normal", "and back to Normal");
    await shot(page, "settings");
    await tap(page, "b");
    await untilScreen(page, "pause");
};

const savedAfterReload = async function (page) {
    await openExample(page, "");
    check((await state(page)).settings.effects === 8, "Effects is 8 after a reload (saved)");
    await clickUntil(page, "Settings", isScreen, "settings", "a click on Settings opens them");
    check((await layerTexts(page)).includes("8"), "the Effects row shows 8");
    await wait(GUARD_MS);
    await press(page, "Escape");
    await untilScreen(page, "title");
    await wait(GUARD_MS);
};

const gameOverAndTryAgain = async function (page) {
    await startRunByKeys(page, "Ready!");
    await collectStar(page);
    // WHY the hooks: a meteor that falls by chance on the ship takes long; two hits break a hull of 50
    // WHY the watch: the notice stays a moment only; it is caught when it comes, not by a later look
    await page.evaluate(function (wanted) {
        window.__sawHullLow = false;
        // WHY the body: two elements have the class game-ui-root (the layer and the bundle's page box)
        new MutationObserver(function () {
            if (document.body.textContent.includes(wanted)) window.__sawHullLow = true;
        }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true });
        window.__example.setHull(50);
    }, "Hull low!");
    // WHY again: a meteor dropped on a ship that still flies to its star may miss it
    for (let i = 0; i < METEOR_TRIES && (await state(page)).hull > 25; i++) {
        await page.evaluate(function () { window.__example.dropMeteor(); });
        await wait(METEOR_EVERY_MS);
    }
    await until(page, function () { return window.__sawHullLow; }, null, "the notice \"Hull low!\" at 25");
    for (let i = 0; i < METEOR_TRIES && (await state(page)).screen !== "gameover"; i++) {
        await page.evaluate(function () { window.__example.dropMeteor(); });
        await wait(METEOR_EVERY_MS); // WHY: the ship can not be hit for a moment after a hit
    }
    await untilScreen(page, "gameover");
    const over = await state(page);
    check(over.hull === 0 && over.mode === "over", "the hull is broken");
    const texts = (await layerTexts(page)).join(" | ");
    check(over.score >= 10, "the run has a score");
    check(texts.includes("Hull broken") && texts.includes("Score: " + over.score) && texts.includes("Best: " + over.score), "the game over menu shows the score and the best: " + texts);
    await wait(400);
    await shot(page, "gameover");
    check((await focusedText(page)) === "Try again", "the focus starts on Try again");
    await forgetPlaySeen(page);
    await pressUntil(page, "Enter", isPlayingKept, null, "Try again starts a run");
    const atStart = await page.evaluate(function () { return window.__playSeen; });
    check(atStart && atStart.hull === 100, "Try again starts a new run: " + JSON.stringify(atStart));
};

const restartAndQuitAsk = async function (page) {
    await press(page, "Escape");
    await untilScreen(page, "pause");
    await wait(GUARD_MS);
    await clickUntil(page, "Restart", isScreen, "game-ui-confirm", "Restart asks");
    await wait(GUARD_MS);
    const texts = await layerTexts(page);
    check(texts.includes("Restart the run?") && texts.includes("The score of this run is lost."), "Restart asks first");
    check((await focusedText(page)) === "No", "the focus starts on No (danger)");
    await shot(page, "confirm");
    await press(page, "Escape");
    await untilScreen(page, "pause");
    await wait(GUARD_MS);
    await clickUntil(page, "Quit to title", isScreen, "game-ui-confirm", "Quit to title asks");
    await wait(GUARD_MS);
    await clickUntil(page, "Yes", isScreen, "title", "Yes goes to the title");
    check((await state(page)).mode === "title", "Quit to title: the title");
    await wait(GUARD_MS);
};

const sameInTurkish = async function (page) {
    await openExample(page, "?lang=tr");
    check((await layerTexts(page)).includes("YILDIZ KURYESİ"), "the Turkish title");
    const presses = (await state(page)).fieldPresses;
    await clickUntil(page, "Oyna", isScreen, "dialogue", "a click on Oyna opens the briefing");
    check((await state(page)).fieldPresses === presses, "a click on Oyna never reaches the canvas");
    await wait(GUARD_MS);
    check((await layerTexts(page)).includes("Görev Merkezi"), "the speaker in Turkish");
    await pressUntil(page, "Enter", isFocused, "Hazırım!", "Hazırım! focused");
    await clickUntil(page, "Biraz daha anlat", function () { return document.body.textContent.includes("Gövden dört darbe"); }, null, "the second page in Turkish");
    await wait(GUARD_MS);
    await endDialogue(page);
    check((await layerTexts(page)).includes("GÖVDE"), "the HUD in Turkish");
    await press(page, "Escape");
    await untilScreen(page, "pause");
    await wait(GUARD_MS);
    const texts = await layerTexts(page);
    ["Duraklatıldı", "Devam et", "Ayarlar", "Yeniden başla", "Başlığa dön"].forEach(function (text) {
        check(texts.includes(text), "the Turkish pause menu has " + text);
    });
    await shot(page, "tr-pause");
    await clickUntil(page, "Başlığa dön", isScreen, "game-ui-confirm", "Başlığa dön asks");
    await wait(GUARD_MS);
    check((await layerTexts(page)).includes("Başlığa dönülsün mü?"), "the Turkish question");
    await clickUntil(page, "Evet", isScreen, "title", "Evet goes to the title");
};

const lightTheme = async function (page) {
    await openExample(page, "?theme=light");
    await startRunByKeys(page, "Ready!");
    await press(page, "Escape");
    await untilScreen(page, "pause");
    await wait(400);
    await shot(page, "light-pause");
};

// A phone: taps on Play, on the briefing and on the field (the window gets touch; the page is made again)
const touchPlay = async function (page) {
    await page.setViewport(Object.assign({ hasTouch: true }, VIEWPORT));
    await openExample(page, "");
    const tapText = async function (text) {
        const point = await page.evaluate(function (wanted) {
            const found = Array.from(document.querySelectorAll(".game-ui-root *")).filter(function (element) {
                const box = element.getBoundingClientRect();
                return element.textContent.trim() === wanted && box.width > 1 && !element.closest("[inert]");
            }).pop();
            if (!found) return null;
            const box = found.getBoundingClientRect();
            return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
        }, text);
        check(point, "nothing of the layer shows the text \"" + text + "\"");
        await page.touchscreen.tap(point.x, point.y);
        await wait(GUARD_MS);
    };
    await tapText("Play");
    await untilScreen(page, "dialogue");
    await wait(GUARD_MS);
    await page.touchscreen.tap(640, 200); // a tap anywhere shows the whole page
    await until(page, isFocused, "Ready!", "the choices after a tap");
    await wait(GUARD_MS);
    for (let i = 0; i < PRESS_TRIES && (await state(page)).screen === "dialogue"; i++) await tapText("Ready!");
    await untilPlaying(page);
    const before = await state(page);
    await page.touchscreen.tap(320, 360);
    check((await state(page)).fieldPresses === before.fieldPresses + 1, "a tap on the empty field reaches the canvas");
    await until(page, function (startX) { return window.__example.ship.x < startX - 100; }, before.ship.x, "the ship flies to the tap");
    check((await layerTexts(page)).includes(HINTS.pointer), "the hint of the pointer after a tap");
};

// *** THE PLAY:

async function play(page, h) {
    const problems = [];
    await page.setViewport(VIEWPORT);
    await page.evaluateOnNewDocument(installFakePad);
    page.on("console", function (message) {
        const type = message.type();
        if (type === "error" || type === "warn" || type === "warning") problems.push(type + ": " + message.text());
    });
    page.on("pageerror", function (error) { problems.push("page error: " + error.message); });
    page.on("requestfailed", function (request) { problems.push("not loaded: " + request.url()); });

    // A clean start: no settings and no best of an earlier run
    await openExample(page, "");
    await page.evaluate(function () { localStorage.clear(); });
    await openExample(page, "");
    const titleTexts = await layerTexts(page);
    check(titleTexts.includes("STAR COURIER") && !titleTexts.includes("HULL"), "the title, without the HUD: " + titleTexts.join(" | "));
    await shot(page, "title");

    await briefingByKeys(page, { play: "Play", speaker: "Mission Control", ready: "Ready!", tellMore: "Tell me more", page2Start: "Your hull takes four hits" });
    await moveDashAndCollect(page);
    await pauseByButtonAndPad(page, "Menu");
    await settingsByKeysAndPad(page);
    await savedAfterReload(page);
    await gameOverAndTryAgain(page);
    await restartAndQuitAsk(page);
    await sameInTurkish(page);
    await lightTheme(page);
    await touchPlay(page);

    check(!problems.length, "the console: " + problems.slice(0, 5).join(" | "));
}

module.exports = { play };
