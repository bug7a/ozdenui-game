/* Bismillah */

/*

phaser.js - OzdenUI Game v0.1 (the play check of examples/phaser: Glowseed Garden, a game made with Phaser 4)

A player at the game, with every input on every screen:
- KEYS: the title (Enter), the briefing (Enter through its pages, the choice), the play (the arrows move the bot, a
  seed caught and planted, Space sends a pulse), Escape opens the pause: the Phaser scene really stops (its update
  count stands still, scene.isPaused()) and the game gets no key; the settings (Music and Effects by the arrows, saved).
- THE FAKE PAD: the settings (the difficulty and the shake by the D-pad), B back, Start closes the pause; in the play
  the game reads the pad itself (the D-pad moves the bot, A pulses); Start opens the pause, A resumes and that A is no
  pulse; in the shop A buys; on the game over A plays again.
- CLICKS: the Menu button of the HUD, "Quit to title" and its confirm (No), Resume; in the shop a button buys and
  "Start night 2" goes on. TOUCH: Play, the pages of the briefing and its choice, a finger held on the garden steers
  the bot, the Pulse! button of the HUD.
- The shop buys three upgrades (the coins go down), the game over by an empty battery shows the score, Quit to title
  by keys asks first (Yes), and after a reload in the light theme in Turkish the settings and the best score are kept;
  "Forget the best score" of the settings asks first (a click on Yes) and the title shows it at once.
No console error or warning. Pictures: _screens/phaser-<state>.png (title, briefing, play, pause, settings, confirm,
shop, gameover, title-light-tr).

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const tools = require("./_tools/play-tools.js");

const NAME = "phaser";
const STILL_MS = 400; // the time the scene must stand still under a screen
const GUARD_MS = 260; // WHY: a new screen ignores presses for 200 ms (GameUI.PRESS_GUARD_MS)
const KEY_GAP_MS = 120;
const MAX_PAGE_PRESSES = 14;
const SETTINGS_KEY = "game-ui:glowseed-garden:settings";
const check = tools.check;

// The keys that reached the game: a listener on window in the bubble phase, where Phaser's keyboard listens
const countGameKeys = function () {
    window.__gameKeys = [];
    window.addEventListener("keydown", function (event) { window.__gameKeys.push(event.key); });
};

const state = function (page) {
    return tools.state(page);
};

const gameKeys = function (page) {
    return page.evaluate(function () { return window.__gameKeys.length; });
};

const cheat = function (page, name, ...args) {
    return page.evaluate(function (cheatName, cheatArgs) { window.__example.cheats[cheatName](...cheatArgs); }, name, args);
};

const press = async function (page, key) {
    await page.keyboard.press(key);
    await tools.pause(KEY_GAP_MS);
};

// WHY until the bot moved, not a fixed time: the software WebGL of a headless Chrome runs the game at a few frames a
// second at times
const holdUntilMoved = async function (page, down, up, dx, what) {
    const from = (await state(page)).bot.x;
    await down();
    try {
        await tools.until(page, function (move) {
            return Math.sign(move.dx) * (window.__example.bot.x - move.from) > Math.abs(move.dx);
        }, { dx: dx, from: from }, what);
    } finally {
        await up();
    }
};

const holdKeyUntilMoved = function (page, key, dx, what) {
    return holdUntilMoved(page, function () { return page.keyboard.down(key); }, function () { return page.keyboard.up(key); }, dx, what);
};

const padTap = async function (page, button) {
    await tools.tap(page, button);
    await tools.pause(KEY_GAP_MS);
};

const padHoldUntilMoved = function (page, button, dx, what) {
    const set = function (isDown) {
        return page.evaluate(function (name, isPress) { window.__fakePad[isPress ? "press" : "release"](name); }, button, isDown);
    };
    return holdUntilMoved(page, function () { return set(true); }, function () { return set(false); }, dx, what);
};

// A value of window.__example comes (the game reads its input at its next frame)
const valueIs = function (page, key, value, what) {
    return tools.until(page, function (wanted) { return window.__example[wanted.key] === wanted.value; }, { key: key, value: value }, what);
};

const screenIs = async function (page, name) {
    await tools.until(page, function (wanted) { return window.__example.screen === wanted; }, name, "the screen " + name);
    await tools.pause(GUARD_MS);
};

const modeIs = function (page, mode) {
    return tools.until(page, function (wanted) { return window.__example.mode === wanted; }, mode, "the mode " + mode);
};

// The scene stands still under a screen: no update, scene.isPaused(), the bot where it was
const standsStill = async function (page, where) {
    const before = await state(page);
    await tools.pause(STILL_MS);
    const after = await state(page);
    check(after.scenePaused === true, where + ": the Phaser scene is not paused");
    check(after.updates === before.updates, where + ": the scene ran " + (after.updates - before.updates) + " updates under the screen");
    check(JSON.stringify(after.bot) === JSON.stringify(before.bot), where + ": the bot moved under the screen");
};

// The game plays: no screen, the scene runs again
const plays = async function (page, where) {
    await modeIs(page, "playing");
    await tools.until(page, function () { return window.__example.screen === null && window.__example.scenePaused === false; }, null, where + ": the game plays again");
    const before = (await state(page)).updates;
    await tools.until(page, function (count) { return window.__example.updates > count + 5; }, before, where + ": the scene updates again");
};

// The middle of the visible element of the layer whose text starts with that text (the shop's buttons hold a price)
const pointOfText = async function (page, start) {
    const point = await page.evaluate(function (wanted) {
        const all = Array.from(document.querySelectorAll(".game-ui-root *")).filter(function (element) {
            if (!element.textContent.trim().startsWith(wanted) || element.closest("[inert]")) return false;
            const box = element.getBoundingClientRect();
            return box.width > 0 && box.height > 0 && getComputedStyle(element).visibility !== "hidden";
        });
        const found = all[all.length - 1];
        if (!found) return null;
        const box = found.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    }, start);
    check(point, "nothing of the layer shows a text that starts with \"" + start + "\"");
    return point;
};

const clickStart = async function (page, start) {
    const point = await pointOfText(page, start);
    await page.mouse.click(point.x, point.y);
    await tools.pause(KEY_GAP_MS);
};

const tapText = async function (page, start) {
    const point = await pointOfText(page, start);
    await page.touchscreen.tap(point.x, point.y);
    await tools.pause(KEY_GAP_MS);
};

// isUnderScreen: the HUD too, which is inert (and dimmed) while a screen is open
const layerHasText = function (page, text, isUnderScreen) {
    return page.evaluate(function (wanted, withInert) {
        return Array.from(document.querySelectorAll(".game-ui-root *")).some(function (element) {
            if (element.textContent.trim() !== wanted || element.getBoundingClientRect().width === 0) return false;
            return withInert || !element.closest("[inert]");
        });
    }, text, !!isUnderScreen);
};

// Presses (a key, a tap) until the choices of the dialogue are there
const readBriefing = async function (page, choiceText, pressOnce) {
    for (let i = 0; i < MAX_PAGE_PRESSES; i++) {
        if (await layerHasText(page, choiceText)) return;
        await pressOnce();
        await tools.pause(GUARD_MS);
    }
    check(false, "the choices of the briefing never came");
};

// *** THE PLAY

const playTitleAndBriefingByKeys = async function (page) {
    await screenIs(page, "title");
    const title = await state(page);
    check(title.theme === "dark" && title.language === "en", "the dark theme in English by default");
    check(await layerHasText(page, "Glowseed Garden"), "the title shows the name of the game");
    await tools.shot(page, NAME, "title");
    await press(page, "Enter");
    await screenIs(page, "dialogue");
    check((await state(page)).mode === "briefing", "Play starts the briefing");
    await standsStill(page, "the briefing");
    await press(page, "Enter"); // the whole first page at once
    await tools.shot(page, NAME, "briefing");
    await readBriefing(page, "Let's grow!", function () { return press(page, "Enter"); });
    await press(page, "Enter"); // the first choice has the focus
    await plays(page, "after the briefing");
};

const playByKeys = async function (page) {
    await cheat(page, "noBeetles"); // WHY: a beetle by chance would spill the seed of the check
    const start = await state(page);
    const keysBefore = await gameKeys(page);
    await cheat(page, "seedAt", start.bot.x, start.bot.y - 90);
    await page.keyboard.down("ArrowUp");
    await tools.until(page, function () { return window.__example.score > 0; }, null, "a seed caught on the way up and planted");
    await page.keyboard.up("ArrowUp");
    const planted = await state(page);
    check(planted.score === 1 && planted.coins === 1 && planted.bot.y < start.bot.y, "ArrowUp moved the bot, caught the seed and planted it");
    check(await gameKeys(page) > keysBefore, "the game got the keys while it plays");
    await holdKeyUntilMoved(page, "ArrowLeft", -20, "ArrowLeft moves the bot");
    await cheat(page, "chargePulse");
    await press(page, "Space");
    await valueIs(page, "pulses", 1, "Space sends a pulse");
};

const pauseAndSettingsByKeys = async function (page) {
    await press(page, "Escape");
    await screenIs(page, "pause");
    await standsStill(page, "the pause menu");
    const keysBefore = await gameKeys(page);
    const before = await state(page);
    await press(page, "ArrowDown");
    await press(page, "ArrowUp");
    await press(page, "ArrowLeft");
    check(await gameKeys(page) === keysBefore, "the game got a key while the pause menu was open");
    check(JSON.stringify((await state(page)).bot) === JSON.stringify(before.bot), "the bot moved under the pause menu");
    await tools.shot(page, NAME, "pause");
    await press(page, "ArrowDown"); // Resume -> Settings
    await press(page, "Enter");
    await screenIs(page, "settings");
    await standsStill(page, "the settings");
    await press(page, "ArrowRight"); // Music 4 -> 5
    await press(page, "ArrowDown");
    await press(page, "ArrowLeft"); // Effects 7 -> 6
    const values = (await state(page)).settings;
    check(values.music === 5 && values.effects === 6, "the arrows changed Music and Effects: " + JSON.stringify(values));
    const saved = await page.evaluate(function (key) { return JSON.parse(localStorage.getItem(key) || "{}"); }, SETTINGS_KEY);
    check(saved.music === 5 && saved.effects === 6, "the settings are saved: " + JSON.stringify(saved));
    check(await gameKeys(page) === keysBefore, "the game got a key while the settings were open");
    await tools.shot(page, NAME, "settings");
};

const settingsAndPlayByPad = async function (page) {
    await page.evaluate(function () { window.__fakePad.connect(); });
    await padTap(page, "down"); // Effects -> Beetles
    await padTap(page, "right"); // Normal -> Wild
    await padTap(page, "down"); // -> Screen shake
    await padTap(page, "left"); // off
    const options = (await state(page)).options;
    check(options.difficulty === "hard" && options.shake === false, "the pad changed the difficulty and the shake: " + JSON.stringify(options));
    await padTap(page, "b");
    await screenIs(page, "pause");
    await padTap(page, "start");
    await plays(page, "after Start");
    await padHoldUntilMoved(page, "right", 20, "the D-pad moves the bot (the game reads the pad)");
    await cheat(page, "chargePulse");
    await padTap(page, "a");
    await valueIs(page, "pulses", 2, "A sends a pulse");
    await padTap(page, "start");
    await screenIs(page, "pause");
    await standsStill(page, "the pause opened by Start");
    await cheat(page, "chargePulse");
    await padTap(page, "a"); // Resume
    await plays(page, "after A on Resume");
    await tools.pause(STILL_MS);
    check((await state(page)).pulses === 2, "the A that pressed Resume sent no pulse");
};

const confirmByClicks = async function (page) {
    await clickStart(page, "Menu");
    await screenIs(page, "pause");
    await clickStart(page, "Quit to title");
    await screenIs(page, "game-ui-confirm");
    check(await layerHasText(page, "Quit the run?"), "the confirm asks before Quit to title");
    await standsStill(page, "the confirm");
    await tools.shot(page, NAME, "confirm");
    await clickStart(page, "No");
    await screenIs(page, "pause");
    await clickStart(page, "Resume");
    await plays(page, "after a click on Resume");
};

const shopByEveryInput = async function (page) {
    await cheat(page, "giveCoins", 30);
    await cheat(page, "endNight");
    await screenIs(page, "shop");
    await standsStill(page, "the shop");
    const before = await state(page);
    await clickStart(page, "Swift wheels");
    let now = await state(page);
    check(now.levels.wheels === 1 && now.coins === before.coins - 6, "a click bought Swift wheels: " + JSON.stringify(now.levels) + ", coins " + now.coins);
    await press(page, "ArrowDown");
    await press(page, "Enter");
    now = await state(page);
    check(now.levels.basket === 1 && now.coins === before.coins - 11, "keys bought Bigger basket: " + JSON.stringify(now.levels));
    await padTap(page, "down");
    await padTap(page, "a");
    now = await state(page);
    check(now.levels.pulse === 1 && now.coins === before.coins - 17, "the pad bought Quick pulse: " + JSON.stringify(now.levels));
    check(await layerHasText(page, String(now.coins), true), "the coins counter of the HUD shows " + now.coins);
    check(await layerHasText(page, "Quick pulse: done!  ·  Coins: " + now.coins), "the line of the shop tells the buy and the coins");
    await tools.shot(page, NAME, "shop");
    await clickStart(page, "Start night 2");
    await plays(page, "night 2");
    const night2 = await state(page);
    check(night2.night === 2 && night2.beetles === 4, "the second night started, with 3 + 1 (Wild) beetles: " + night2.beetles);
    for (let i = 0; i < 3; i++) await cheat(page, "seedAt", night2.bot.x - 40 - i * 30, night2.bot.y);
    await holdKeyUntilMoved(page, "ArrowLeft", -110, "ArrowLeft through three seeds");
    await tools.shot(page, NAME, "play");
};

const gameOverAndQuitByKeys = async function (page) {
    const score = (await state(page)).score;
    await cheat(page, "setBattery", 0);
    await screenIs(page, "gameover");
    check(await layerHasText(page, "The battery is empty"), "the game over says why");
    check(await layerHasText(page, "A new best score: " + score + "!"), "the game over shows the score");
    await tools.shot(page, NAME, "gameover");
    await padTap(page, "a"); // Play again
    await plays(page, "Play again");
    const again = await state(page);
    check(again.night === 1 && again.score === 0 && again.battery === 100, "Play again starts a new run");
    await press(page, "Escape");
    await screenIs(page, "pause");
    for (let i = 0; i < 3; i++) await press(page, "ArrowDown"); // -> Quit to title
    await press(page, "Enter");
    await screenIs(page, "game-ui-confirm");
    await press(page, "ArrowLeft"); // No -> Yes (a danger question starts on No)
    await press(page, "Enter");
    await screenIs(page, "title");
    check((await state(page)).mode === "title", "Yes went back to the title");
};

// WHY a reload with a touch screen: Phaser listens to touch events only on a device that has them (it asks at its
// start), and headless Chrome has none unless the window says so
const playByTouch = async function (page) {
    await page.setViewport(Object.assign({ hasTouch: true }, tools.VIEWPORT));
    await tools.reopen(page);
    await screenIs(page, "title");
    await tapText(page, "Play");
    await screenIs(page, "dialogue");
    await readBriefing(page, "Let's grow!", function () { return page.touchscreen.tap(640, 200); });
    await tapText(page, "Let's grow!");
    await plays(page, "after a touch on the choice");
    await cheat(page, "noBeetles");
    const finger = { x: 1000, y: 560 }; // the window is the stage (1280 x 720)
    await holdUntilMoved(page, function () { return page.touchscreen.touchStart(finger.x, finger.y); },
        function () { return page.touchscreen.touchEnd(); }, 60, "a finger held on the garden steers the bot");
    await cheat(page, "chargePulse");
    const pulses = (await state(page)).pulses;
    await tapText(page, "Pulse!");
    await valueIs(page, "pulses", pulses + 1, "a touch on the Pulse! button of the HUD sends a pulse");
};

const lightTurkishAfterReload = async function (page, best) {
    await tools.reopen(page, "?theme=light&lang=tr");
    await screenIs(page, "title");
    const now = await state(page);
    check(now.theme === "light" && now.language === "tr", "?theme=light&lang=tr");
    check(await layerHasText(page, "Işıltı Bahçesi") && await layerHasText(page, "Oyna"), "the title in Turkish");
    check(await layerHasText(page, "En iyi skor: " + best), "the best score is kept after the reload");
    const kept = now.settings;
    check(kept.music === 5 && kept.effects === 6 && kept.difficulty === "hard" && kept.shake === false, "the settings are kept after the reload: " + JSON.stringify(kept));
    await tools.shot(page, NAME, "title-light-tr");
    await clickStart(page, "Ayarlar");
    await screenIs(page, "settings");
    await clickStart(page, "En iyi skoru unut");
    await screenIs(page, "game-ui-confirm");
    await clickStart(page, "Evet");
    await screenIs(page, "settings");
    await press(page, "Escape");
    await screenIs(page, "title");
    check(await layerHasText(page, "Parlayan tohumları yakala, ek, böcekleri uzak tut."), "the best score is forgotten (the title shows the line of the game again)");
};

const play = async function (page) {
    await page.evaluateOnNewDocument(countGameKeys);
    const log = await tools.open(page);
    await playTitleAndBriefingByKeys(page);
    await playByKeys(page);
    await pauseAndSettingsByKeys(page);
    await settingsAndPlayByPad(page);
    await confirmByClicks(page);
    await shopByEveryInput(page);
    const best = (await state(page)).score;
    await gameOverAndQuitByKeys(page);
    await playByTouch(page);
    await lightTurkishAfterReload(page, best);
    tools.noProblems(log);
};

module.exports = { play };
