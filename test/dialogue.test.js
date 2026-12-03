/* Bismillah */

/*

dialogue.test.js - OzdenUI Game v0.1 (the tests of src/dialogue.js)

Runs on test/index.html and test/layer.html, after core.test.js. The page has <canvas id="game" width="1280"
height="720">, shown at 960 x 540 at 40, 30 (the scale of the stage: 0.75). Groups: the screen, the box and its size,
typing, presses, pages, choices, results, keys and the pad, the screens around it, warnings, the looks.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// WHY a function: the test files share the global scope of the page; their own names stay inside
(function () {

    const DESIGN_WIDTH = 1280;
    const DESIGN_HEIGHT = 720;
    const PANEL_MAX_WIDTH = 1100;
    const PANEL_PADDING = 28;
    const MARGIN = 24; // the hudMargin option: the space under the box and at its sides
    const NEAR = 1; // design px
    const STORY = "The storm is coming from the west.";
    const LONG_STORY = new Array(12).fill("Long ago a keeper lived in the lighthouse with his daughter, who sang to the ships.").join(" ");
    const PORTRAIT_A = "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='4' height='4'><rect width='4' height='4' fill='tan'/></svg>");
    const PORTRAIT_B = "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='4' height='4'><rect width='4' height='4' fill='teal'/></svg>");

    // The core of every layer. WHY after DOMContentLoaded when GameUI is not there yet: ?bundle=mjs imports the bundle
    // as a module, which runs after the classic scripts of the page (this file)
    const cores = new WeakMap();
    const keepCores = function () {
        GameUI.extend(function (ui, core) { cores.set(ui, core); });
    };
    if (typeof GameUI !== "undefined") keepCores();
    else window.addEventListener("DOMContentLoaded", keepCores);

    // *** HELPERS:

    const coreOf = function (ui) {
        return cores.get(ui);
    };

    const gameCanvas = function () {
        return document.getElementById("game");
    };

    const attachLayer = function (options) {
        return GameUI.attach(gameCanvas(), Object.assign({ width: DESIGN_WIDTH, height: DESIGN_HEIGHT, uiScale: 1 }, options));
    };

    // After this a new screen takes presses (GameUI.PRESS_GUARD_MS), and new choices too
    const settle = function () {
        return wait(GameUI.PRESS_GUARD_MS + 30);
    };

    const partOf = function (ui, name) {
        return ui.layer.elem.querySelector(".game-ui-dialogue" + (name ? "-" + name : ""));
    };

    const typedOf = function (ui) {
        return partOf(ui, "typed").textContent;
    };

    const textWindowOf = function (ui) {
        return partOf(ui, "text").parentElement;
    };

    const screenElementOf = function (ui) {
        return partOf(ui).closest("[role='dialog']");
    };

    const choiceButtonsOf = function (ui) {
        return Array.from(partOf(ui).querySelectorAll("[role='button']")).filter(function (element) {
            return element.getClientRects().length > 0 && element.tabIndex === 0 && !element.classList.contains("game-ui-dialogue");
        }).filter(function (element) { return !element.contains(partOf(ui, "text")); });
    };

    // A rectangle of the page in design px
    const designRectOf = function (ui, element) {
        const rect = element.getBoundingClientRect();
        const topLeft = ui.toDesign(rect.left, rect.top);
        const bottomRight = ui.toDesign(rect.right, rect.bottom);
        return { left: topLeft.x, top: topLeft.y, right: bottomRight.x, bottom: bottomRight.y, width: bottomRight.x - topLeft.x, height: bottomRight.y - topLeft.y };
    };

    const near = function (actual, expected, tolerance, message) {
        assert(Math.abs(actual - expected) <= tolerance, (message || "near") + ": expected " + expected + ", got " + actual);
    };

    const isInside = function (inner, outer) {
        return inner.left >= outer.left - NEAR && inner.top >= outer.top - NEAR && inner.right <= outer.right + NEAR && inner.bottom <= outer.bottom + NEAR;
    };

    const colorOf = function (color) {
        const probe = document.createElement("div");
        probe.style.color = color;
        document.body.appendChild(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        return value;
    };

    // Waits until test() is true (every frame), at most ms
    const waitUntil = async function (testIt, ms, message) {
        const end = performance.now() + ms;
        while (!testIt()) {
            if (performance.now() > end) throw new Error("waitUntil: " + message);
            await frames(1);
        }
    };

    // Collects the result of a promise without awaiting it
    const watch = function (promise) {
        const state = { isDone: false, value: "pending", count: 0 };
        promise.then(function (value) {
            state.isDone = true;
            state.value = value;
            state.count++;
        });
        return state;
    };

    const afterPromises = function () {
        return new Promise(function (resolve) { setTimeout(resolve, 0); });
    };

    const withMatchMedia = async function (isReduced, fn) {
        const own = Object.getOwnPropertyDescriptor(window, "matchMedia");
        const fake = function (query) {
            return { matches: isReduced && /reduce/.test(query), media: query, addEventListener: function () {}, removeEventListener: function () {}, addListener: function () {}, removeListener: function () {} };
        };
        Object.defineProperty(window, "matchMedia", { configurable: true, writable: true, value: fake });
        try {
            return await fn();
        } finally {
            if (own) Object.defineProperty(window, "matchMedia", own);
            else delete window.matchMedia;
        }
    };

    // *** THE SCREEN:

    test("dialogue: a screen \"dialogue\" that pauses, with a transparent cover, back: false and overlay: true", async function () {
        const ui = attachLayer();
        const state = watch(ui.dialogue({ name: "Mira", text: STORY }));
        const top = ui.top();
        equal(top.name, "dialogue", "the top screen");
        equal(top.options.pauses, true, "pauses");
        equal(top.options.back, false, "back");
        equal(top.options.overlay, true, "overlay");
        equal(top.options.cover, "transparent", "cover");
        assert(ui.isPaused(), "the game is paused");
        assert(ui.isTakingInput(), "the UI takes the input");
        equal(screenElementOf(ui).getAttribute("aria-label"), "Mira", "the label of the screen is the name");
        const cover = screenElementOf(ui).children[0];
        equal(getComputedStyle(cover).backgroundColor, "rgba(0, 0, 0, 0)", "the cover has no color");
        equal(state.isDone, false, "the promise waits");
    });

    test("dialogue: pauses: false lets the game run; a screen under it stays visible", async function () {
        const ui = attachLayer();
        ui.screen("menu", function () { GameUI.kit.Label({ text: "Menu" }); }, { pauses: false });
        const menu = ui.open("menu");
        ui.dialogue({ text: STORY, pauses: false });
        await frames(2);
        assert(!ui.isPaused(), "not paused");
        assert(menu.box.elem.getClientRects().length > 0, "the menu under it is still shown");
        equal(ui.top().name, "dialogue", "the dialogue is on top");
    });

    // *** THE BOX AND ITS SIZE:

    test("dialogue: the box at the bottom: width min(1100, stage - 2 margins), centered, the margin under it", async function () {
        const ui = attachLayer();
        ui.dialogue({ name: "Mira", text: STORY, speed: 0 });
        const panel = designRectOf(ui, partOf(ui));
        near(panel.width, PANEL_MAX_WIDTH, NEAR, "the width");
        near(panel.left, (DESIGN_WIDTH - PANEL_MAX_WIDTH) / 2, NEAR, "centered");
        near(panel.bottom, DESIGN_HEIGHT - MARGIN, NEAR, "the margin under it");
        const style = getComputedStyle(partOf(ui));
        equal(style.borderTopLeftRadius, "16px", "round 16");
        equal(style.paddingLeft, PANEL_PADDING + "px", "padding 28");
    });

    test("dialogue: uiScale 2: laid out at the stage width / 2, then scaled from its bottom: it still fits", async function () {
        const ui = attachLayer({ uiScale: 2 });
        ui.dialogue({ name: "Mira", portrait: PORTRAIT_A, text: STORY, speed: 0 });
        await frames(1);
        const panel = designRectOf(ui, partOf(ui));
        near(panel.width, DESIGN_WIDTH - 2 * MARGIN, NEAR, "the width after the scale");
        near(panel.bottom, DESIGN_HEIGHT - MARGIN, NEAR, "the margin under it");
        assert(panel.top >= 0, "inside the stage: " + panel.top);
        near(partOf(ui).offsetWidth, (DESIGN_WIDTH - 2 * MARGIN) / 2, NEAR, "the width before the scale");
        const content = ui.top().box.elem.style.transform;
        assert(!/scale/.test(content), "the core does not scale the content box again: " + content);
    });

    test("dialogue: uiScale 0.5: the core scales the content, the box still sits at the bottom", async function () {
        const ui = attachLayer({ uiScale: 0.5 });
        ui.dialogue({ text: STORY, speed: 0 });
        await frames(1);
        const panel = designRectOf(ui, partOf(ui));
        near(panel.width, PANEL_MAX_WIDTH * 0.5, NEAR, "the width");
        near(panel.bottom, DESIGN_HEIGHT - MARGIN * 0.5, NEAR, "at the bottom");
        near(panel.left, (DESIGN_WIDTH - PANEL_MAX_WIDTH * 0.5) / 2, NEAR, "centered");
    });

    test("dialogue: the box keeps clear of the safe area", async function () {
        const ui = attachLayer();
        ui.dialogue({ text: STORY, speed: 0 });
        const canvas = gameCanvas().getBoundingClientRect();
        ui.layer.elem.style.setProperty("--game-ui-safe-bottom", (window.innerHeight - canvas.bottom + 60) + "px");
        ui.layer.elem.style.setProperty("--game-ui-safe-left", (canvas.left + 60) + "px");
        ui.place();
        const safe = coreOf(ui).safeArea;
        assert(safe.bottom > 0 && safe.left > 0, "a safe area: " + JSON.stringify(safe));
        const panel = designRectOf(ui, partOf(ui));
        near(panel.bottom, DESIGN_HEIGHT - safe.bottom - MARGIN, NEAR, "over the safe area");
        assert(panel.left >= safe.left + MARGIN - NEAR, "right of the safe area: " + panel.left);
    });

    test("dialogue: a portrait at the left and at the right; none: the text starts at the padding", async function () {
        const ui = attachLayer();
        ui.dialogue({ name: "Mira", portrait: PORTRAIT_A, text: STORY, speed: 0 });
        let portrait = designRectOf(ui, partOf(ui, "portrait"));
        let text = designRectOf(ui, partOf(ui, "text"));
        near(portrait.width, 120, NEAR, "120 x 120");
        equal(getComputedStyle(partOf(ui, "portrait")).borderTopLeftRadius, "12px", "round 12");
        assert(portrait.right < text.left, "at the left of the text");
        ui.dialogue({ name: "Mira", portrait: PORTRAIT_A, side: "right", text: STORY, speed: 0 });
        portrait = designRectOf(ui, partOf(ui, "portrait"));
        text = designRectOf(ui, partOf(ui, "text"));
        assert(portrait.left > text.right, "at the right of the text");
        near(designRectOf(ui, partOf(ui)).right - portrait.right, PANEL_PADDING, NEAR, "at the right edge");
        ui.dialogue({ name: "Mira", text: STORY, speed: 0 });
        assert(partOf(ui, "portrait").getClientRects().length === 0, "no portrait");
        near(designRectOf(ui, partOf(ui, "text")).left - designRectOf(ui, partOf(ui)).left, PANEL_PADDING, NEAR, "the text at the padding");
    });

    test("dialogue: a long page stays inside the box: four lines, the rest scrolls; a press shows the next lines", async function () {
        const ui = attachLayer();
        const state = watch(ui.dialogue({ name: "Mira", text: LONG_STORY, speed: 0 }));
        const windowElement = textWindowOf(ui);
        const panel = designRectOf(ui, partOf(ui));
        assert(isInside(designRectOf(ui, windowElement), panel), "the text window inside the box");
        assert(isInside(panel, { left: 0, top: 0, right: DESIGN_WIDTH, bottom: DESIGN_HEIGHT }), "the box inside the stage");
        near(windowElement.clientHeight, 26 * 1.4 * 4, 1, "four lines of 26 px, line height 1.4");
        assert(windowElement.scrollHeight > windowElement.clientHeight, "the page is longer");
        equal(windowElement.scrollTop, 0, "from its start");
        assert(/gradient/.test(windowElement.style.maskImage || windowElement.style.webkitMaskImage), "the last line fades: more below");
        await settle();
        let presses = 0;
        while (windowElement.scrollTop + windowElement.clientHeight < windowElement.scrollHeight - 1 && presses < 20) {
            key("Enter");
            presses++;
        }
        assert(presses >= 1, "presses scrolled it");
        assert(ui.isOpen("dialogue") && !state.isDone, "still open at its end");
        equal(windowElement.style.maskImage || windowElement.style.webkitMaskImage || "", "", "no fade at its end");
        key("Enter");
        await afterPromises();
        equal(state.isDone, true, "the next press ends it");
    });

    test("dialogue: while a long page types, its last typed line stays in view", async function () {
        const ui = attachLayer();
        ui.dialogue({ text: LONG_STORY, speed: 2000 });
        await waitUntil(function () { return typedOf(ui).length === LONG_STORY.length; }, 3000, "the page is typed");
        const windowElement = textWindowOf(ui);
        near(windowElement.scrollTop + windowElement.clientHeight, windowElement.scrollHeight, 2, "scrolled to its end");
    });

    test("dialogue: \\n breaks a line", async function () {
        const ui = attachLayer();
        ui.dialogue({ text: "One Two", speed: 0 });
        const oneLine = partOf(ui, "text").offsetHeight;
        ui.dialogue({ text: "One\nTwo", speed: 0 });
        near(partOf(ui, "text").offsetHeight, oneLine * 2, 2, "two lines");
        equal(typedOf(ui), "One\nTwo", "the text");
    });

    // *** TYPING:

    test("dialogue: it types speed letters per second (20: about 11 letters after 500 ms)", async function () {
        const ui = attachLayer();
        ui.dialogue({ text: "abcdefghijklmnopqrstuvwxyz", speed: 20 });
        equal(typedOf(ui).length, 1, "the first letter at once");
        await wait(500);
        const count = typedOf(ui).length;
        assert(count >= 8 && count <= 14, "about 11 letters: " + count);
    });

    test("dialogue: the default speed is 45 letters per second", async function () {
        const ui = attachLayer();
        ui.dialogue({ text: LONG_STORY });
        await wait(400);
        const count = typedOf(ui).length;
        assert(count >= 13 && count <= 24, "about 19 letters: " + count);
    });

    test("dialogue: speed 0 shows the whole page at once, with the hint \"Next \u25B8\"", async function () {
        const ui = attachLayer();
        ui.dialogue({ text: STORY, speed: 0 });
        equal(typedOf(ui), STORY, "the whole text");
        equal(partOf(ui, "hint").textContent, "Next \u25B8", "the hint");
        await settle(); // its fade
        near(Number(getComputedStyle(partOf(ui, "hint")).opacity), 1, 0.01, "shown");
    });

    test("dialogue: the rest of the page holds its place, hidden (a word never jumps to the next line)", async function () {
        const ui = attachLayer();
        ui.dialogue({ text: STORY, speed: 10 });
        const rest = partOf(ui, "typed").nextSibling;
        equal(rest.textContent, STORY.slice(1), "the rest of the page");
        equal(getComputedStyle(rest).visibility, "hidden", "hidden");
        equal(Number(getComputedStyle(partOf(ui, "hint")).opacity), 0, "no hint while it types");
    });

    test("dialogue: onType(letter) for every letter that is not a space, in order", async function () {
        const ui = attachLayer();
        const letters = [];
        ui.dialogue({ text: "Hi to\nyou", speed: 400, onType: function (letter) { letters.push(letter); } });
        await waitUntil(function () { return typedOf(ui).length === 9; }, 2000, "typed");
        deepEqual(letters, ["H", "i", "t", "o", "y", "o", "u"], "the letters");
    });

    test("dialogue: a letter outside the BMP is one letter", async function () {
        const ui = attachLayer();
        const letters = [];
        ui.dialogue({ text: "a😀b", speed: 400, onType: function (letter) { letters.push(letter); } });
        await waitUntil(function () { return letters.length === 3; }, 2000, "typed");
        deepEqual(letters, ["a", "😀", "b"], "three letters");
    });

    test("dialogue: a skip shows the whole page with no onType for the skipped letters", async function () {
        const ui = attachLayer();
        let calls = 0;
        ui.dialogue({ text: STORY, speed: 10, onType: function () { calls++; } });
        await settle();
        const before = calls;
        key("Enter");
        equal(typedOf(ui), STORY, "the whole page");
        await wait(150);
        assert(calls <= before + 1, "no onType for the skipped letters: " + before + " -> " + calls);
    });

    test("dialogue: an error in onType is told and the typing goes on", async function () {
        expectWarning(/ui\.dialogue\(\): onType: no sound/);
        const ui = attachLayer();
        ui.dialogue({ text: "abc", speed: 400, onType: function () { throw new Error("no sound"); } });
        await waitUntil(function () { return typedOf(ui) === "abc"; }, 2000, "typed");
    });

    test("dialogue: reduced motion still types (it is content), with no fade", async function () {
        await withMatchMedia(true, async function () {
            const ui = attachLayer();
            ui.dialogue({ text: STORY, speed: 40 });
            assert(!screenElementOf(ui).classList.contains("game-ui-fade-in"), "no fade of the screen");
            equal(getComputedStyle(partOf(ui, "hint")).transitionDuration, "0s", "no fade of the hint");
            await wait(300);
            assert(typedOf(ui).length > 5, "it types: " + typedOf(ui).length);
        });
    });

    test("dialogue: the typing waits while a screen of the game is over it", async function () {
        const ui = attachLayer();
        ui.screen("pause", function () { GameUI.kit.Label({ text: "Paused" }); });
        ui.dialogue({ text: LONG_STORY, speed: 40 });
        await wait(100);
        ui.open("pause");
        const count = typedOf(ui).length;
        await wait(300);
        equal(typedOf(ui).length, count, "no letters under the pause");
        ui.close("pause");
        await wait(300);
        assert(typedOf(ui).length > count + 4, "it goes on: " + count + " -> " + typedOf(ui).length);
    });

    // *** PRESSES AND PAGES:

    test("dialogue: Enter while it types shows the whole page; the next Enter ends it with undefined", async function () {
        const ui = attachLayer();
        const state = watch(ui.dialogue({ text: STORY, speed: 10 }));
        await settle();
        key("Enter");
        equal(typedOf(ui), STORY, "the whole page");
        assert(ui.isOpen("dialogue"), "still open");
        key("Enter");
        await afterPromises();
        equal(state.isDone, true, "done");
        equal(state.value, undefined, "undefined");
        assert(!ui.isOpen("dialogue"), "closed");
    });

    test("dialogue: Space and a click do the same", async function () {
        const ui = attachLayer();
        const state = watch(ui.dialogue({ text: STORY, speed: 10 }));
        await settle();
        key(" ");
        equal(typedOf(ui), STORY, "Space: the whole page");
        click(partOf(ui));
        await afterPromises();
        equal(state.isDone, true, "a click ends it");
    });

    test("dialogue: a click anywhere on the stage counts, and never reaches the game", async function () {
        const ui = attachLayer();
        let gameClicks = 0;
        const countClick = function () { gameClicks++; };
        window.addEventListener("click", countClick);
        try {
            ui.dialogue({ text: STORY, speed: 10 });
            await settle();
            click(ui.toScreen(60, 60));
            equal(typedOf(ui), STORY, "the whole page");
            equal(gameClicks, 0, "the game got no click");
            assert(document.activeElement && partOf(ui).contains(document.activeElement), "the focus stays on the box");
        } finally {
            window.removeEventListener("click", countClick);
        }
    });

    test("dialogue: for 200 ms after it opens, a press does nothing", async function () {
        const ui = attachLayer();
        ui.dialogue({ text: STORY, speed: 10 });
        key("Enter");
        click(partOf(ui));
        assert(typedOf(ui).length < STORY.length, "still typing");
    });

    test("dialogue: a held key (a repeated keydown) never skips a page", async function () {
        const ui = attachLayer();
        const state = watch(ui.dialogue({ text: ["One", "Two"], speed: 0 }));
        await settle();
        keyDown("Enter", { repeat: true });
        keyUp("Enter");
        equal(typedOf(ui), "One", "the same page");
        key("Enter");
        equal(typedOf(ui), "Two", "a new press goes on");
        keyDown("Enter", { repeat: true });
        await afterPromises();
        equal(state.isDone, false, "a repeat does not end it");
    });

    test("dialogue: pages: each press goes to the next page; the last one ends it", async function () {
        const ui = attachLayer();
        const state = watch(ui.dialogue({ name: "Mira", text: ["One", "Two", "Three"], speed: 0 }));
        await settle();
        equal(typedOf(ui), "One", "page 1");
        key("Enter");
        equal(typedOf(ui), "Two", "page 2");
        key("Enter");
        equal(typedOf(ui), "Three", "page 3");
        await afterPromises();
        equal(state.isDone, false, "not yet");
        key("Enter");
        await afterPromises();
        equal(state.value, undefined, "undefined");
    });

    test("dialogue: a page of another speaker: its name, portrait and side; the next page is the first speaker's again", async function () {
        const ui = attachLayer();
        ui.dialogue({
            name: "Mira",
            portrait: PORTRAIT_A,
            text: ["Hello.", { name: "Captain", portrait: PORTRAIT_B, side: "right", text: "Aye." }, { name: "Bo", text: "Me too." }, "Bye."],
            speed: 0,
        });
        await settle();
        const portrait = partOf(ui, "portrait");
        equal(partOf(ui, "name").textContent, "Mira", "page 1: the name");
        equal(portrait.getAttribute("src"), PORTRAIT_A, "page 1: the portrait");
        key("Enter");
        equal(partOf(ui, "name").textContent, "Captain", "page 2: the name");
        equal(portrait.getAttribute("src"), PORTRAIT_B, "page 2: the portrait");
        assert(designRectOf(ui, portrait).left > designRectOf(ui, partOf(ui, "text")).right, "page 2: at the right");
        key("Enter");
        equal(partOf(ui, "name").textContent, "Bo", "page 3: the name");
        equal(portrait.getClientRects().length, 0, "page 3: another speaker with no portrait has none");
        key("Enter");
        equal(partOf(ui, "name").textContent, "Mira", "page 4: the first speaker");
        equal(portrait.getAttribute("src"), PORTRAIT_A, "page 4: the portrait");
        assert(designRectOf(ui, portrait).right < designRectOf(ui, partOf(ui, "text")).left, "page 4: at the left");
    });

    test("dialogue: A of the pad goes on; B and Escape do nothing", async function () {
        const ui = attachLayer();
        const state = watch(ui.dialogue({ text: ["One", "Two"], speed: 0 }));
        await settle();
        pad.connect(0);
        await pad.tap("b");
        key("Escape");
        assert(ui.isOpen("dialogue"), "still open");
        equal(typedOf(ui), "One", "the same page");
        await pad.tap("a");
        equal(typedOf(ui), "Two", "A: the next page");
        await pad.tap("a");
        await afterPromises();
        equal(state.isDone, true, "A ends it");
    });

    test("dialogue: no key reaches the game while it is open", async function () {
        const ui = attachLayer();
        ui.dialogue({ text: ["One", "Two"], speed: 0 });
        await settle();
        gameKeys.reset();
        key("Enter");
        key("a");
        key("ArrowLeft");
        key(" ");
        equal(gameKeys.down, 0, "no keydown on window");
        equal(gameKeys.documentDown, 0, "no keydown on document");
    });

    test("dialogue: the \"press\" event for a page and for a choice", async function () {
        const ui = attachLayer();
        const presses = [];
        ui.on("press", function (item, screen) { presses.push(item.text + "|" + screen.name); });
        ui.dialogue({ text: ["One", "Two"], choices: ["Yes"], speed: 0 });
        await settle();
        key("Enter");
        await settle();
        key("Enter");
        deepEqual(presses, ["Next|dialogue", "Yes|dialogue"], "the presses");
    });

    // *** CHOICES:

    test("dialogue: choices come after the last page, the first one focused; Down + Enter picks the second", async function () {
        const ui = attachLayer();
        const state = watch(ui.dialogue({ text: ["One", "Two"], choices: [{ text: "Sail", value: "sail" }, { text: "Wait", value: "wait" }], speed: 0 }));
        await settle();
        equal(choiceButtonsOf(ui).length, 0, "no choices on page 1");
        key("Enter");
        equal(choiceButtonsOf(ui).length, 2, "the choices");
        equal(focused(), "Sail", "the first one is focused");
        // WHY a wait: the hint fades out, and a slow machine (a runner of CI) is still in the fade after settle()
        const hintFadedBy = performance.now() + 1500;
        while (Number(getComputedStyle(partOf(ui, "hint")).opacity) > 0.01 && performance.now() < hintFadedBy) await settle();
        near(Number(getComputedStyle(partOf(ui, "hint")).opacity), 0, 0.01, "no hint with the choices");
        key("ArrowDown");
        equal(focused(), "Wait", "Down");
        key("Enter");
        await afterPromises();
        equal(state.value, "wait", "its value");
        assert(!ui.isOpen("dialogue"), "closed");
    });

    test("dialogue: a choice that is a text gives its text; a value of 0 is kept", async function () {
        let ui = attachLayer();
        let state = watch(ui.dialogue({ text: "Pick.", choices: ["Left", "Right"], speed: 0 }));
        await settle();
        key("ArrowDown");
        key("Enter");
        await afterPromises();
        equal(state.value, "Right", "the text");
        state = watch(ui.dialogue({ text: "Pick.", choices: [{ text: "Zero", value: 0 }, "One"], speed: 0 }));
        await settle();
        key("Enter");
        await afterPromises();
        equal(state.value, 0, "the value 0");
    });

    test("dialogue: a choice by a click; a click beside the choices does nothing", async function () {
        const ui = attachLayer();
        const state = watch(ui.dialogue({ text: "Pick.", choices: [{ text: "Sail", value: "sail" }, "Wait"], speed: 0 }));
        await settle();
        click(ui.toScreen(60, 60));
        click(partOf(ui, "text"));
        await afterPromises();
        equal(state.isDone, false, "still open");
        click("Wait");
        await afterPromises();
        equal(state.value, "Wait", "the clicked one");
    });

    test("dialogue: a choice by the pad (down, A)", async function () {
        const ui = attachLayer();
        const state = watch(ui.dialogue({ text: "Pick.", choices: ["Left", "Right", "Back"], speed: 0 }));
        await settle();
        pad.connect(0);
        await pad.tap("down");
        await pad.tap("down");
        equal(focused(), "Back", "down twice");
        await pad.tap("a");
        await afterPromises();
        equal(state.value, "Back", "A picks it");
    });

    test("dialogue: the press that shows the choices, mashed, does not pick the first one", async function () {
        const ui = attachLayer();
        const state = watch(ui.dialogue({ text: STORY, choices: ["Yes", "No"], speed: 10 }));
        await settle();
        key("Enter");
        equal(focused(), "Yes", "the choices came");
        key("Enter");
        await afterPromises();
        equal(state.isDone, false, "not picked at once");
        await settle();
        key("Enter");
        await afterPromises();
        equal(state.value, "Yes", "picked after a moment");
    });

    test("dialogue: a long choice wraps inside its button, never cut", async function () {
        const ui = attachLayer();
        ui.dialogue({ name: "Mira", portrait: PORTRAIT_A, text: STORY, choices: ["Ask the old fisherman about the lighthouse keeper and his daughter", "No"], speed: 0 });
        const buttons = choiceButtonsOf(ui);
        const label = buttons[0].querySelector(".basic_label");
        assert(buttons[0].offsetHeight > buttons[1].offsetHeight, "taller than a one-line choice");
        assert(label.scrollWidth <= label.clientWidth + 1, "not cut");
        near(buttons[1].offsetHeight, 52, 1, "a one-line choice is 52 px high");
    });

    test("dialogue: a narrow box puts the choices under the text, and the box stays inside a short stage", async function () {
        const ui = attachLayer({ uiScale: 2 });
        ui.dialogue({ name: "Mira", portrait: PORTRAIT_A, text: STORY, choices: ["Yes", "No", "Maybe"], speed: 0 });
        await frames(1);
        const buttons = choiceButtonsOf(ui);
        equal(buttons.length, 3, "the choices");
        const text = designRectOf(ui, partOf(ui, "text"));
        const first = designRectOf(ui, buttons[0]);
        assert(first.top > text.bottom - NEAR, "under the text");
        const panel = designRectOf(ui, partOf(ui));
        assert(isInside(designRectOf(ui, buttons[2]), panel), "inside the box");
        assert(isInside(panel, { left: 0, top: 0, right: DESIGN_WIDTH, bottom: DESIGN_HEIGHT }), "the box inside the stage: " + JSON.stringify(panel));
        assert(panel.width > DESIGN_WIDTH / 2, "still grown: " + panel.width);
    });

    test("dialogue: the choices at the right of a wide box; the last page is laid out at its final width", async function () {
        const ui = attachLayer();
        ui.dialogue({ name: "Mira", portrait: PORTRAIT_A, text: [STORY, STORY], choices: ["Yes", "No"], speed: 10 });
        await settle();
        key("Enter");
        const firstWidth = partOf(ui, "text").offsetWidth;
        key("Enter");
        const typingWidth = partOf(ui, "text").offsetWidth;
        assert(typingWidth < firstWidth, "the column of the choices is kept while the last page types");
        key("Enter");
        equal(partOf(ui, "text").offsetWidth, typingWidth, "the same width with the choices");
        const button = designRectOf(ui, choiceButtonsOf(ui)[0]);
        assert(button.left > designRectOf(ui, partOf(ui, "text")).right, "at the right of the text");
        near(button.width, 300, NEAR, "300 px wide");
    });

    // *** RESULTS:

    test("dialogue: null when ui.closeAll() or ui.close() closes it; the promise is resolved once", async function () {
        const ui = attachLayer();
        let state = watch(ui.dialogue({ text: STORY }));
        ui.closeAll();
        await afterPromises();
        equal(state.value, null, "closeAll");
        state = watch(ui.dialogue({ text: STORY }));
        ui.close("dialogue");
        await afterPromises();
        equal(state.value, null, "close");
        state = watch(ui.dialogue({ text: "Pick.", choices: ["Yes"], speed: 0 }));
        await settle();
        key("Enter");
        ui.closeAll();
        ui.detach();
        await afterPromises();
        equal(state.value, "Yes", "the choice stays");
        equal(state.count, 1, "once");
    });

    test("dialogue: null on ui.detach(), with no close event", async function () {
        const ui = attachLayer();
        let closes = 0;
        ui.on("close", function () { closes++; });
        const state = watch(ui.dialogue({ text: STORY }));
        ui.detach();
        await afterPromises();
        equal(state.value, null, "null");
        equal(closes, 0, "no close event");
        const late = watch(ui.dialogue({ text: STORY }));
        await afterPromises();
        equal(late.value, null, "a dialogue after detach: null at once");
    });

    test("dialogue: another dialogue ends the open one with null; a root screen too", async function () {
        const ui = attachLayer();
        const first = watch(ui.dialogue({ text: "First" }));
        const second = watch(ui.dialogue({ text: "Second", speed: 0 }));
        await afterPromises();
        equal(first.value, null, "the first one");
        equal(typedOf(ui), "Second", "the second one is shown");
        equal(ui.layer.elem.querySelectorAll(".game-ui-dialogue").length, 1, "one box");
        ui.screen("title", function () { GameUI.kit.Label({ text: "Title" }); }, { root: true });
        ui.open("title");
        await afterPromises();
        equal(second.value, null, "a root screen");
    });

    test("dialogue: two dialogues awaited in a row: no resume, no blink, no lost key", async function () {
        const ui = attachLayer();
        let resumes = 0;
        ui.onResume(function () { resumes++; });
        const results = [];
        const talk = (async function () {
            results.push(await ui.dialogue({ text: "A", speed: 0 }));
            results.push(await ui.dialogue({ text: "B", choices: ["x", "y"], speed: 0 }));
        })();
        await settle();
        gameKeys.reset();
        key("Enter");
        await afterPromises();
        equal(typedOf(ui), "B", "the second one");
        assert(!screenElementOf(ui).classList.contains("game-ui-fade-in"), "no fade between the two");
        await frames(3);
        equal(resumes, 0, "the game did not run between them");
        await settle();
        key("ArrowDown");
        key("Enter");
        await talk;
        deepEqual(results, [undefined, "y"], "the results");
        equal(gameKeys.down, 0, "no key reached the game");
        await frames(3);
        equal(resumes, 1, "the game runs after them");
    });

    // *** THE SCREENS AROUND IT:

    test("dialogue: Start while it is open does nothing; the pause screen over it and back", async function () {
        const ui = attachLayer();
        ui.screen("pause", function () { GameUI.kit.Label({ text: "Paused" }); });
        coreOf(ui).setPauseScreen("pause");
        const state = watch(ui.dialogue({ text: ["One", "Two"], speed: 0 }));
        await settle();
        pad.connect(0);
        await pad.tap("start");
        equal(ui.top().name, "dialogue", "Start: nothing");
        ui.open("pause");
        equal(ui.top().name, "pause", "the pause screen over it");
        await settle();
        await pad.tap("start");
        equal(ui.top().name, "dialogue", "Start closed the pause screen");
        assert(partOf(ui).contains(document.activeElement), "the focus is back on the box");
        await settle();
        key("Enter");
        equal(typedOf(ui), "Two", "it goes on");
        equal(state.isDone, false, "still open");
    });

    test("dialogue: ui.setLanguage() makes it again where it was (the page, the choices, the hint)", async function () {
        const ui = attachLayer({ language: "en" });
        const state = watch(ui.dialogue({ text: ["One", "Two"], choices: ["Yes", "No"], speed: 0 }));
        await settle();
        key("Enter");
        key("ArrowDown");
        ui.setLanguage("tr");
        equal(typedOf(ui), "Two", "the same page");
        equal(partOf(ui, "hint").textContent, "Devam \u25B8", "the hint in Turkish");
        equal(focused(), "No", "the same choice");
        await settle();
        key("Enter");
        await afterPromises();
        equal(state.value, "No", "it goes on");
    });

    // *** ACCESSIBILITY:

    test("dialogue: a polite live copy gets the whole page at once; the typed letters are aria-hidden", async function () {
        const ui = attachLayer();
        ui.dialogue({ name: "Mira", text: [STORY, "Go."], speed: 5 });
        const live = partOf(ui, "live");
        equal(live.getAttribute("aria-live"), "polite", "aria-live");
        equal(partOf(ui, "text").getAttribute("aria-hidden"), "true", "the typed label is aria-hidden");
        await wait(150);
        equal(live.textContent, "Mira: " + STORY, "the whole page at once");
        assert(typedOf(ui).length < STORY.length, "while it types");
        await settle();
        key("Enter");
        key("Enter");
        equal(live.textContent, "Mira: Go.", "the next page");
        const rect = live.getBoundingClientRect();
        assert(rect.width <= 1 && rect.height <= 1, "visually hidden");
    });

    // *** WARNINGS AND ERRORS:

    test("dialogue: unknown names warn with a hint (options, a page, a choice); a wrong side warns", async function () {
        expectWarning(/GameUI: ui\.dialogue\(\): "nmae" is not an option \(name\?\)/);
        expectWarning(/GameUI: ui\.dialogue\(\): a page: "txt" is not an option \(text\?\)/);
        expectWarning(/GameUI: ui\.dialogue\(\): a choice: "valeu" is not an option \(value\?\)/);
        expectWarning(/GameUI: ui\.dialogue\(\): side: "middle" is not "left" or "right"/);
        const ui = attachLayer();
        ui.dialogue({ nmae: "Mira", portrait: PORTRAIT_A, side: "middle", text: [{ txt: "Hi" }], choices: [{ text: "Yes", valeu: 1 }], speed: 0 });
        assert(designRectOf(ui, partOf(ui, "portrait")).right < designRectOf(ui, partOf(ui, "text")).left, "the portrait at the left");
    });

    test("dialogue: a value that would break throws, and nothing opens", function () {
        const ui = attachLayer();
        throws(function () { ui.dialogue({ choices: "Yes" }); }, /ui\.dialogue\(\): choices must be an array/);
        throws(function () { ui.dialogue({ speed: -1 }); }, /speed is letters per second/);
        throws(function () { ui.dialogue({ text: [true] }); }, /a page is a text or/);
        throws(function () { ui.dialogue({ text: { words: "Hi" } }); }, /a text must be a string/);
        throws(function () { ui.dialogue({ choices: [{ value: 1 }] }); }, /a choice needs a text/);
        throws(function () { ui.dialogue({ onType: "beep" }); }, /onType must be a function/);
        throws(function () { ui.dialogue("Hello"); }, /give the options/);
        assert(!ui.isOpen(), "nothing opened");
    });

    // *** THE LOOKS:

    test("dialogue: both themes: the panel, its edge, the accent name, the text, the choice buttons", async function () {
        for (const themeName of ["dark", "light"]) {
            const ui = attachLayer({ theme: themeName });
            const theme = GameUI.THEMES[themeName];
            ui.dialogue({ name: "Mira", text: "Pick.", choices: ["Yes"], speed: 0 });
            const panel = getComputedStyle(partOf(ui));
            equal(panel.backgroundColor, colorOf(theme.panel), themeName + ": the panel");
            equal(panel.borderTopColor, colorOf(theme.panelEdge), themeName + ": the edge");
            equal(getComputedStyle(partOf(ui, "name")).color, colorOf(theme.accent), themeName + ": the name");
            const nameStyle = getComputedStyle(partOf(ui, "name"));
            // WHY either: the bundle maps opensans-bold to the font of the layer at 700; a basic.js page has its bold font file
            assert(nameStyle.fontWeight === "700" || /opensans-bold/.test(nameStyle.fontFamily), themeName + ": a bold name");
            equal(getComputedStyle(partOf(ui, "text")).color, colorOf(theme.text), themeName + ": the text");
            equal(getComputedStyle(partOf(ui, "hint")).color, colorOf(theme.textSoft), themeName + ": the hint");
            equal(getComputedStyle(choiceButtonsOf(ui)[0]).backgroundColor, colorOf(theme.button), themeName + ": the button");
            ui.detach();
        }
    });

    test("dialogue: the focus ring is on a focused choice, never around the whole box", async function () {
        const ui = attachLayer();
        ui.dialogue({ text: ["One", "Two"], choices: ["Yes", "No"], speed: 0 });
        await settle();
        key("ArrowDown");
        equal(getComputedStyle(document.activeElement).outlineStyle, "none", "no ring around the box");
        key("Enter");
        await settle();
        key("ArrowDown");
        equal(focused(), "No", "a choice");
        equal(getComputedStyle(document.activeElement).outlineStyle, "solid", "its ring");
    });

})();
