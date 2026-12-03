/* Bismillah */

/*

screens.test.js - OzdenUI Game v0.1 (the tests of src/screens.js)

Runs on test/index.html and test/layer.html, after core.test.js. The canvas of the page is 1280 x 720, shown at
960 x 540 (the scale of the stage: 0.75); the layers take uiScale: 1, so the sizes are the design sizes.
Groups: ui.menu (the look, the items, the words, the stack), ui.pauseMenu (Escape, Start, when, the HUD button),
ui.confirm, the parts (ui.title ... ui.choice), the look in both themes. ui.settings: settings.test.js.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// WHY a function: the test files share the global scope of the page; their own names stay inside
(function () {

    const SHOWN_SCALE = 0.75;
    const BUTTON_WIDTH = 340;
    const BUTTON_HEIGHT = 52;
    const COLUMN_GAP = 14;
    const ROOM_SHARE = 0.8;
    const CONFIRM = "game-ui-confirm";
    const LONG_GERMAN = "Spielfortschritt zurücksetzen und alle gespeicherten Daten unwiderruflich löschen, auch die Bestenliste der Freunde";
    const MIDDLE_GERMAN = "Mehrspielermodus über das lokale Netzwerk starten";
    const PIXEL = 1;

    // The core of every layer (WHY at DOMContentLoaded when GameUI is not there yet: ?bundle=mjs imports it later)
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
        return GameUI.attach(gameCanvas(), Object.assign({ width: 1280, height: 720, uiScale: 1 }, options));
    };

    // After this a new screen takes presses (GameUI.PRESS_GUARD_MS)
    const settle = function () {
        return wait(GameUI.PRESS_GUARD_MS + 30);
    };

    const openAndSettle = async function (ui, name, data) {
        const screen = ui.open(name, data);
        await settle();
        return screen;
    };

    // The element of a SmartButton that shows that text
    const buttonOf = function (text) {
        const found = byText(text);
        assert(found, "a visible button " + JSON.stringify(text));
        return found.closest("[role='button']");
    };

    const near = function (actual, expected, tolerance, message) {
        assert(Math.abs(actual - expected) <= tolerance, (message || "near") + ": expected " + expected + ", got " + actual);
    };

    const dialogOf = function (screen) {
        return screen.box.elem.closest("[role='dialog']");
    };

    // A CSS color as the browser computes it ("#F1C74A" -> "rgb(241, 199, 74)")
    const cssColor = function (color) {
        const probe = document.createElement("div");
        probe.style.color = color;
        document.body.appendChild(probe);
        const computed = getComputedStyle(probe).color;
        probe.remove();
        return computed;
    };

    const fakeFullscreen = function (state) {
        return {
            enabled: { get: function () { return state.isAvailable; } },
            element: { get: function () { return state.isOn ? document.documentElement : null; } },
            request: { value: function () { state.isOn = true; state.requests++; document.dispatchEvent(new Event("fullscreenchange")); return Promise.resolve(); } },
            exit: { value: function () { state.isOn = false; state.exits++; document.dispatchEvent(new Event("fullscreenchange")); return Promise.resolve(); } },
        };
    };

    // fn with a full screen of the test: state { isAvailable, isOn, requests, exits }
    const withFullscreen = async function (state, fn) {
        const fake = fakeFullscreen(state);
        const doc = document;
        const owns = {
            enabled: Object.getOwnPropertyDescriptor(doc, "fullscreenEnabled"),
            element: Object.getOwnPropertyDescriptor(doc, "fullscreenElement"),
            exit: Object.getOwnPropertyDescriptor(doc, "exitFullscreen"),
            request: Object.getOwnPropertyDescriptor(doc.documentElement, "requestFullscreen"),
        };
        Object.defineProperty(doc, "fullscreenEnabled", Object.assign({ configurable: true }, fake.enabled));
        Object.defineProperty(doc, "fullscreenElement", Object.assign({ configurable: true }, fake.element));
        Object.defineProperty(doc, "exitFullscreen", Object.assign({ configurable: true, writable: true }, fake.exit));
        Object.defineProperty(doc.documentElement, "requestFullscreen", Object.assign({ configurable: true, writable: true }, fake.request));
        try {
            return await fn();
        } finally {
            [["enabled", doc, "fullscreenEnabled"], ["element", doc, "fullscreenElement"], ["exit", doc, "exitFullscreen"], ["request", doc.documentElement, "requestFullscreen"]].forEach(function (entry) {
                if (owns[entry[0]]) Object.defineProperty(entry[1], entry[2], owns[entry[0]]);
                else delete entry[1][entry[2]];
            });
        }
    };

    // Every label of the layer that is shown: no text is cut (a word wider than its box, a line under its bottom)
    const cutLabels = function (ui) {
        return Array.from(ui.layer.elem.querySelectorAll(".basic_label")).filter(function (label) {
            if (!label.offsetParent || !label.textContent) return false;
            return label.scrollWidth > label.clientWidth + PIXEL || label.scrollHeight > label.clientHeight + PIXEL;
        }).map(function (label) { return label.textContent; });
    };

    const titleMenu = function (ui, items, more) {
        return ui.menu("title", Object.assign({ title: "Space Rocks", text: "A game of rocks", root: true, items: items }, more));
    };

    // *** UI.MENU: THE LOOK

    test("ui.menu(): a title (56 px bold), the line (22 px, textSoft), a column of buttons 340 x 52 (text 22 px, gap 14); -> ui; labelled by its title", async function () {
        const ui = attachLayer();
        const returned = ui.menu("main", { title: "Space Rocks", text: "Best: 120", items: [{ text: "Play", onClick: function () {} }, { text: "Credits", onClick: function () {} }] });
        equal(returned, ui, "ui.menu() returns ui");
        const screen = ui.open("main");
        const title = byText("Space Rocks");
        const line = byText("Best: 120");
        equal(getComputedStyle(title).fontSize, "56px", "the title");
        // WHY two ways: the bundle maps basic.js's bold font to the weight 700; a basic.js page keeps its opensans-bold
        const titleStyle = getComputedStyle(title);
        assert(titleStyle.fontWeight === "700" || /bold/.test(titleStyle.fontFamily), "the title is bold: " + titleStyle.fontWeight + " " + titleStyle.fontFamily);
        equal(getComputedStyle(title).color, cssColor(ui.theme.text), "the title color");
        equal(getComputedStyle(line).fontSize, "22px", "the line");
        equal(getComputedStyle(line).color, cssColor(ui.theme.textSoft), "the line color");
        const play = buttonOf("Play").getBoundingClientRect();
        const credits = buttonOf("Credits").getBoundingClientRect();
        near(play.width / SHOWN_SCALE, BUTTON_WIDTH, PIXEL, "the width of a button");
        near(play.height / SHOWN_SCALE, BUTTON_HEIGHT, PIXEL, "the height of a button");
        near((credits.top - play.bottom) / SHOWN_SCALE, COLUMN_GAP, PIXEL, "the gap of the column");
        equal(getComputedStyle(byText("Play")).fontSize, "22px", "the text of a button");
        assert(title.getBoundingClientRect().bottom < play.top, "the title is over the column");
        equal(dialogOf(screen).getAttribute("aria-label"), "Space Rocks", "the screen is labelled by its title");
        equal(focused(), "Play", "the focus starts on the first item");
    });

    test("the column grows to its widest text, at most 80 % of the room; a longer text wraps; no text is cut (German)", async function () {
        const ui = attachLayer();
        ui.menu("de", { title: "Hauptmenü", items: [{ text: "Spielen", onClick: function () {} }, { text: MIDDLE_GERMAN, onClick: function () {} }] });
        ui.open("de");
        const short = buttonOf("Spielen").getBoundingClientRect();
        const middle = buttonOf(MIDDLE_GERMAN).getBoundingClientRect();
        assert(middle.width / SHOWN_SCALE > BUTTON_WIDTH + 40, "the column grew: " + Math.round(middle.width / SHOWN_SCALE));
        near(short.width, middle.width, PIXEL, "every button of the column is as wide as the widest");
        near(middle.height / SHOWN_SCALE, BUTTON_HEIGHT, PIXEL, "a text that fits is on one line");
        ui.menu("long", { items: [{ text: "Spielen", onClick: function () {} }, { text: LONG_GERMAN, onClick: function () {} }] });
        ui.open("long");
        const long = buttonOf(LONG_GERMAN).getBoundingClientRect();
        near(long.width / SHOWN_SCALE, ui.width * ROOM_SHARE, PIXEL, "the column stops at 80 % of the room");
        assert(long.height / SHOWN_SCALE > BUTTON_HEIGHT + 10, "the long text wraps: the button is " + Math.round(long.height / SHOWN_SCALE) + " px high");
        deepEqual(cutLabels(ui), [], "no text is cut");
    });

    test("align \"left\": the menu sits in the left third, its title at the left; the width option", function () {
        const ui = attachLayer();
        titleMenu(ui, [{ text: "Play", onClick: function () {} }], { align: "left", width: 300 });
        ui.open("title");
        const stage = ui.stage.elem.getBoundingClientRect();
        const play = buttonOf("Play").getBoundingClientRect();
        const title = byText("Space Rocks").getBoundingClientRect();
        assert(play.left - stage.left < stage.width / 3, "the column starts in the left third");
        assert(play.right - stage.left < stage.width / 2, "the column is in the left half");
        near(play.width / SHOWN_SCALE, 300, PIXEL, "width: 300");
        near(title.left, play.left, PIXEL, "the title is at the left of the column");
    });

    test("a text of the game is plain text, never HTML", function () {
        const ui = attachLayer();
        ui.menu("html", { title: "<b>Bold</b>", text: "<i>x</i>", items: [{ text: "<img src=x onerror=alert(1)>", onClick: function () {} }] });
        ui.open("html");
        assert(byText("<b>Bold</b>"), "the title as text");
        assert(byText("<i>x</i>"), "the line as text");
        assert(byText("<img src=x onerror=alert(1)>"), "the item as text");
        equal(ui.layer.elem.querySelectorAll("b, i, img").length, 0, "no element from a text");
    });

    // *** UI.MENU: THE ITEMS

    test("an item with onClick and no open closes its screen first, then runs onClick(data) with the data of the screen", async function () {
        const ui = attachLayer();
        const seen = [];
        ui.menu("over", { items: [{ text: "Again", onClick: function (data) { seen.push([ui.isOpen("over"), data]); } }] });
        const data = { score: 7 };
        await openAndSettle(ui, "over", data);
        click("Again");
        equal(seen.length, 1, "onClick ran once");
        equal(seen[0][0], false, "the screen was closed before onClick");
        equal(seen[0][1], data, "onClick(data): the data of the open screen");
        assert(!ui.isOpen(), "no screen is open");
    });

    test("stay: true keeps the screen and makes it again (its functions asked again, the focus on the same item)", async function () {
        const ui = attachLayer();
        const shop = { coins: 3 };
        ui.menu("shop", {
            title: function (data) { return "Coins: " + data.coins; },
            items: [{ text: "Back", onClick: function () {} }, { text: "Buy", stay: true, onClick: function (data) { data.coins--; } }],
        });
        await openAndSettle(ui, "shop", shop);
        key("ArrowDown");
        equal(focused(), "Buy", "the focus on Buy");
        key("Enter");
        assert(ui.isOpen("shop"), "the screen stays");
        equal(shop.coins, 2, "onClick ran");
        assert(byText("Coins: 2"), "the title was asked again");
        equal(focused(), "Buy", "the focus stays on Buy");
    });

    test("open: onClick, then the other screen over this one with the same data; back comes to the item that opened it", async function () {
        const ui = attachLayer();
        const order = [];
        const seen = [];
        ui.screen("shop", function (box, data) { seen.push(data); ui.button({ text: "Close", onClick: function () { ui.back(); } }); });
        ui.menu("main", { items: [{ text: "Play", onClick: function () {} }, { text: "Shop", open: "shop", onClick: function () { order.push("onClick:" + ui.isOpen("shop")); } }] });
        const data = { level: 2 };
        await openAndSettle(ui, "main", data);
        key("ArrowDown");
        key("Enter");
        deepEqual(order, ["onClick:false"], "onClick ran before the screen opened");
        equal(ui.top().name, "shop", "the shop is over the menu");
        assert(ui.isOpen("main"), "the menu stays under it");
        equal(seen[0], data, "the same data");
        key("Escape");
        equal(ui.top().name, "main", "back to the menu");
        equal(focused(), "Shop", "the focus is on the item that opened it");
    });

    test("root menus: title -> play -> game over -> title, never a screen under another", async function () {
        const ui = attachLayer();
        let isPlaying = false;
        titleMenu(ui, [{ text: "Play", main: true, onClick: function () { isPlaying = true; } }]);
        ui.menu("over", { title: "Game over", root: true, items: [{ text: "Title", open: "title" }, { text: "Again", onClick: function () { isPlaying = true; } }] });
        await openAndSettle(ui, "title");
        click("Play");
        assert(isPlaying && !ui.isOpen(), "Play closed the title, the game plays");
        isPlaying = false;
        ui.pause("game");
        await openAndSettle(ui, "over", { score: 3 });
        click("Title");
        equal(ui.top().name, "title", "the title is open");
        assert(!ui.isOpen("over"), "the game over is closed: a root screen closes the stack");
        await settle();
        key("Escape");
        equal(ui.top().name, "title", "Escape does nothing on a root menu");
        click("Play");
        assert(isPlaying && !ui.isOpen(), "and Play again");
        ui.resume("game");
    });

    test("functions of data: title, text, an item's text, disabled and visible are asked at every open and every refresh", function () {
        const ui = attachLayer();
        const state = { level: 1, hasSave: false };
        ui.menu("main", {
            title: function (data) { return "Level " + data.level; },
            text: function (data) { return data.hasSave ? "A save is there" : "No save"; },
            items: [
                { text: function (data) { return "Go to " + (data.level + 1); }, onClick: function () {} },
                { text: "Continue", disabled: function (data) { return !data.hasSave; }, onClick: function () {} },
                { text: "Delete the save", visible: function (data) { return data.hasSave; }, onClick: function () {} },
            ],
        });
        ui.open("main", state);
        assert(byText("Level 1") && byText("No save") && byText("Go to 2"), "the texts of the first open");
        equal(buttonOf("Continue").getAttribute("aria-disabled"), "true", "Continue is disabled");
        equal(byText("Delete the save"), null, "the hidden item is not made");
        state.level = 2;
        state.hasSave = true;
        ui.refresh();
        assert(byText("Level 2") && byText("A save is there") && byText("Go to 3"), "the texts after refresh");
        equal(buttonOf("Continue").getAttribute("aria-disabled"), "false", "Continue is enabled");
        assert(byText("Delete the save"), "the item is shown");
    });

    test("disabled: the button can not be pressed and the keys skip it; visible: false makes no button; focus: true starts there", async function () {
        const ui = attachLayer();
        const presses = [];
        ui.menu("main", { items: [
            { text: "A", onClick: function () { presses.push("A"); } },
            { text: "B", disabled: true, onClick: function () { presses.push("B"); } },
            { text: "Hidden", visible: false, onClick: function () {} },
            { text: "C", focus: true, stay: true, onClick: function () { presses.push("C"); } },
        ] });
        await openAndSettle(ui, "main");
        equal(focused(), "C", "focus: true");
        click("B");
        deepEqual(presses, [], "a click on a disabled item does nothing");
        key("ArrowUp");
        equal(focused(), "A", "the keys skip the disabled item");
        equal(byText("Hidden"), null, "no button for visible: false");
        equal(buttonOf("B").tabIndex, -1, "out of the Tab order");
    });

    test("main: the accent with its text color; danger: the bad color; a plain item: the button token", function () {
        const ui = attachLayer();
        ui.menu("main", { items: [{ text: "Play", main: true, onClick: function () {} }, { text: "Quit", danger: true, onClick: function () {} }, { text: "Help", onClick: function () {} }] });
        ui.open("main");
        equal(getComputedStyle(buttonOf("Play")).backgroundColor, cssColor(ui.theme.accent), "main: the accent");
        equal(getComputedStyle(byText("Play")).color, cssColor(ui.theme.accentText), "main: the accent text");
        equal(getComputedStyle(buttonOf("Quit")).backgroundColor, cssColor(ui.theme.bad), "danger: bad");
        equal(getComputedStyle(buttonOf("Help")).backgroundColor, cssColor(ui.theme.button), "a plain item: the button token");
    });

    test("confirm: asked first, over the menu; the item acts only on yes", async function () {
        const ui = attachLayer();
        let quits = 0;
        ui.menu("main", { items: [{ text: "Quit", danger: true, confirm: "Quit the run?", onClick: function () { quits++; } }] });
        await openAndSettle(ui, "main");
        click("Quit");
        equal(ui.top().name, CONFIRM, "the question is open");
        assert(ui.isOpen("main"), "over the menu");
        assert(byText("Quit the run?"), "the text of confirm");
        await settle();
        click("No");
        await frames(1);
        equal(quits, 0, "no: nothing");
        equal(ui.top().name, "main", "back on the menu");
        await settle();
        click("Quit");
        await settle();
        click("Yes");
        await frames(1);
        equal(quits, 1, "yes: onClick");
        assert(!ui.isOpen(), "and the menu closed first");
    });

    test("the press event: the item (a word or the object) and the screen", async function () {
        const ui = attachLayer();
        const presses = [];
        ui.on("press", function (item, screen) { presses.push([item, screen.name]); });
        const play = { text: "Play", stay: true, onClick: function () {} };
        ui.menu("main", { items: [play, "back"] });
        await openAndSettle(ui, "main");
        click("Play");
        click("Back");
        deepEqual(presses, [[play, "main"], ["back", "main"]], "press events");
    });

    // *** UI.MENU: THE WORDS

    test("the words: resume closes the screen; back goes back (the back event); their texts in the language", async function () {
        const ui = attachLayer({ language: "tr" });
        const backs = [];
        ui.on("back", function (screen) { backs.push(screen.name); });
        ui.menu("a", { items: ["resume"] });
        ui.menu("b", { items: ["back"] });
        await openAndSettle(ui, "a");
        assert(byText("Devam et"), "resume in Turkish");
        click("Devam et");
        assert(!ui.isOpen(), "resume closed it");
        await openAndSettle(ui, "b");
        click("Geri");
        assert(!ui.isOpen(), "back closed it");
        deepEqual(backs, ["b"], "the back event");
    });

    test("the word back acts where Escape does nothing (back: false); a back function that says false keeps the screen", async function () {
        const ui = attachLayer();
        let isAllowed = false;
        ui.menu("locked", { back: false, items: ["back"] });
        ui.menu("asks", { back: function () { return isAllowed; }, items: ["back"] });
        await openAndSettle(ui, "locked");
        key("Escape");
        assert(ui.isOpen("locked"), "Escape does nothing");
        click("Back");
        assert(!ui.isOpen(), "the Back item closes it");
        await openAndSettle(ui, "asks");
        click("Back");
        assert(ui.isOpen("asks"), "back() said false");
        isAllowed = true;
        click("Back");
        assert(!ui.isOpen(), "back() said true");
    });

    test("the word settings: hidden while there is no settings screen (an item of the game warns once); it opens the settings with the same data", async function () {
        const ui = attachLayer();
        ui.menu("main", { items: ["resume", "settings"] });
        expectWarning(/ui\.menu\("main"\): the item "settings" is hidden: there is no settings screen/);
        ui.open("main");
        equal(byText("Settings"), null, "hidden");
        ui.refresh();
        ui.close();
        ui.settings({ items: [{ type: "toggle", key: "shake", text: "Shake" }] });
        const data = { from: "main" };
        await openAndSettle(ui, "main", data);
        key("ArrowDown");
        key("Enter");
        equal(ui.top().name, "settings", "the settings are open");
        equal(ui.top().data, data, "with the data of the menu");
        key("Escape");
        equal(focused(), "Settings", "back on the item that opened them");
    });

    test("the word fullscreen: on / off, the screen stays; hidden where the browser can not", async function () {
        const state = { isAvailable: true, isOn: false, requests: 0, exits: 0 };
        await withFullscreen(state, async function () {
            const ui = attachLayer();
            ui.menu("main", { items: ["fullscreen", "resume"] });
            await openAndSettle(ui, "main");
            click("Full screen");
            await frames(1);
            equal(state.requests, 1, "full screen asked");
            assert(ui.isOpen("main"), "the menu stays");
            click("Full screen");
            await frames(1);
            equal(state.exits, 1, "and off again");
            ui.close();
            state.isAvailable = false;
            ui.open("main");
            equal(byText("Full screen"), null, "hidden where it is not available");
            assert(byText("Resume"), "the other items stay");
        });
    });

    test("menu checks: items not an array and an unknown word throw; unknown names warn with a hint; a wrong width / align warns", function () {
        const ui = attachLayer();
        throws(function () { ui.menu("a", { items: "resume" }); }, "ui\\.menu\\(\"a\"\\): items must be an array");
        throws(function () { ui.menu("a", { items: ["resum"] }); }, "\"resum\" is not an item word");
        throws(function () { ui.menu("a", { items: [42] }); }, "an item is a word");
        throws(function () { ui.menu("", {}); }, "the name must be a text");
        expectWarning(/GameUI: ui\.menu\("b"\): "titel" is not an option \(title\?\)/);
        expectWarning(/GameUI: ui\.menu\("b"\): items\[0\]: "onclick" is not an option \(onClick\?\)/);
        expectWarning(/ui\.menu\("b"\): width: "wide" is not a number of px; 340 is taken/);
        expectWarning(/ui\.menu\("b"\): align: "right" is not one of "center", "left"/);
        expectWarning(/ui\.menu\("b"\): items\[1\]: the item has no text/);
        expectWarning(/ui\.menu\("b"\): items\[0\]: the item does nothing when it is pressed/);
        ui.menu("b", { titel: "x", width: "wide", align: "right", items: [{ text: "Go", onclick: function () {} }, { onClick: function () {} }] });
        ui.open("b");
        near(buttonOf("Go").getBoundingClientRect().width / SHOWN_SCALE, BUTTON_WIDTH, PIXEL, "the default width");
    });

    test("the keys and the pad move through the items and press them", async function () {
        const ui = attachLayer();
        const presses = [];
        ui.menu("main", { items: ["A", "B", "C"].map(function (text) { return { text: text, stay: true, onClick: function () { presses.push(text); } }; }) });
        await openAndSettle(ui, "main");
        key("ArrowDown");
        key("ArrowDown");
        equal(focused(), "C", "down twice");
        key("Enter");
        pad.connect(0);
        await pad.tap("up");
        equal(focused(), "B", "the pad: up");
        await pad.tap("a");
        deepEqual(presses, ["C", "B"], "Enter and A pressed");
    });

    test("ui.setLanguage(): an open menu takes the words of the new language", function () {
        const ui = attachLayer();
        ui.menu("main", { items: ["resume", "back"] });
        ui.open("main");
        assert(byText("Resume"), "English");
        ui.setLanguage("tr");
        assert(byText("Devam et") && byText("Geri"), "Turkish");
    });

    // *** UI.PAUSEMENU

    test("ui.pauseMenu(): Escape opens it while the game plays and closes it; the title Paused; Resume (and Settings only with a settings screen)", async function () {
        const ui = attachLayer({ texts: {} });
        let pauses = 0;
        let resumes = 0;
        ui.onPause(function () { pauses++; });
        ui.onResume(function () { resumes++; });
        equal(ui.pauseMenu({ button: false }), ui, "-> ui");
        key("Escape");
        equal(ui.top().name, "pause", "Escape opened it");
        assert(byText("Paused"), "the title");
        assert(byText("Resume"), "Resume");
        equal(byText("Settings"), null, "no settings screen: no Settings, and no warning for the default items");
        equal(dialogOf(ui.top()).getAttribute("aria-label"), "Paused", "labelled by its title");
        equal(gameKeys.down, 0, "the game did not get Escape");
        key("Escape");
        assert(!ui.isOpen(), "Escape closed it");
        await frames(2);
        deepEqual([pauses, resumes], [1, 1], "paused and resumed");
        ui.settings({ items: [] });
        key("Escape");
        assert(byText("Settings"), "Settings with a settings screen");
        await settle();
        click("Resume");
        assert(!ui.isOpen(), "Resume closed it");
    });

    test("ui.hud.clear() keeps the Menu button of the pause menu (a new run must not lose the pause of a touch player)", async function () {
        const ui = attachLayer();
        ui.pauseMenu();
        await frames(2);
        ui.hud.counter({ label: "Score" });
        ui.hud.clear();
        assert(byText("Score") === null || !ui.hud.elem.contains(byText("Score")), "the game's part is gone");
        const menuButton = buttonOf(ui.texts.menu);
        assert(ui.hud.elem.contains(menuButton), "the Menu button is still in the HUD");
        click(menuButton);
        assert(ui.isOpen("pause"), "and it opens the pause screen");
    });

    test("a menu with a function of data asks it again when the screen over it closes (the best score after the settings)", async function () {
        const ui = attachLayer();
        let best = 10;
        ui.menu("title", { root: true, text: function () { return "Best " + best; }, items: [{ text: "Options", open: "options" }] });
        ui.menu("options", { items: ["back"] });
        await openAndSettle(ui, "title");
        assert(byText("Best 10"), "the first value");
        ui.open("options");
        best = 25;
        ui.close();
        await frames(3);
        assert(byText("Best 25"), "the title asked its function again");
        equal(ui.top().name, "title", "the title is on top");
    });

    test("ui.setLanguage() changes the text of the Menu button of the HUD too", async function () {
        const ui = attachLayer();
        ui.pauseMenu();
        await frames(2);
        ui.setLanguage("tr");
        assert(buttonOf("Menü"), "the button says Menü");
    });

    test("an item with no onClick, no open and no disabled warns that it does nothing", function () {
        const ui = attachLayer();
        expectWarning(/does nothing when it is pressed/);
        ui.menu("title", { root: true, items: [{ text: "Play", main: true }] });
    });

    test("the Menu button of the pause menu is the first part of its corner, nearest to it (made after the score)", async function () {
        const ui = attachLayer();
        ui.hud.counter({ label: "Score" });
        ui.pauseMenu();
        await frames(2);
        const menuTop = buttonOf(ui.texts.menu).getBoundingClientRect().top;
        const scoreTop = byText("Score").getBoundingClientRect().top;
        assert(menuTop < scoreTop, "Menu is above the score in the top-right corner (" + menuTop + " < " + scoreTop + ")");
    });

    test("ui.pauseMenu(): Start of the pad opens and closes it", async function () {
        const ui = attachLayer();
        ui.pauseMenu({ button: false });
        pad.connect(0);
        await pad.tap("start");
        equal(ui.top() && ui.top().name, "pause", "Start opened it");
        await pad.tap("start");
        assert(!ui.isOpen(), "Start closed it");
    });

    test("ui.pauseMenu({ when }): Escape and Start open it only when when() says true", async function () {
        const ui = attachLayer();
        let isAllowed = false;
        ui.pauseMenu({ button: false, when: function () { return isAllowed; } });
        pad.connect(0);
        key("Escape");
        await pad.tap("start");
        assert(!ui.isOpen(), "a cut scene: no pause");
        equal(gameKeys.list.filter(function (name) { return name === "Escape"; }).length, 1, "the game got Escape");
        isAllowed = true;
        key("Escape");
        equal(ui.top().name, "pause", "now it opens");
    });

    test("ui.pauseMenu(): name, title, text and items of the game; an unknown option (root) warns", async function () {
        const ui = attachLayer();
        expectWarning(/ui\.pauseMenu\(\): "root" is not an option/);
        let quits = 0;
        ui.pauseMenu({ name: "menu", title: "Break", text: "Level 3", button: false, root: true, items: ["resume", { text: "Quit", onClick: function () { quits++; } }] });
        key("Escape");
        equal(ui.top().name, "menu", "the name");
        equal(ui.top().options.root, false, "root is not taken");
        assert(byText("Break") && byText("Level 3"), "the title and the text");
        await settle();
        click("Quit");
        equal(quits, 1, "an item of the game");
        assert(!ui.isOpen(), "closed first");
    });

    test("ui.pauseMenu(): the Menu button is made with ui.hud.button in its corner; its press opens the pause screen; button: false makes none", async function () {
        const ui = attachLayer();
        const made = [];
        let removed = 0;
        ui.hud.button = function (options) {
            made.push(options);
            return { box: null, remove: function () { removed++; } };
        };
        ui.pauseMenu({ button: "top-left" });
        equal(made.length, 1, "one button");
        equal(made[0].corner, "top-left", "its corner");
        equal(made[0].text, "Menu", "its text");
        made[0].onClick();
        equal(ui.top().name, "pause", "its press opened the pause screen");
        ui.close();
        ui.pauseMenu();
        equal(removed, 1, "a new pause menu removes the old button");
        equal(made[1].corner, "top-right", "the default corner");
        ui.pauseMenu({ button: false });
        equal(made.length, 2, "button: false: no button");
    });

    test("ui.pauseMenu(): when ui.hud.button is not there yet, the button is made a frame after", async function () {
        const ui = attachLayer();
        const made = [];
        const hudButton = ui.hud.button;
        ui.hud.button = undefined;
        ui.pauseMenu();
        equal(made.length, 0, "nothing yet");
        ui.hud.button = function (options) {
            made.push(options);
            return { box: null, remove: function () {} };
        };
        await wait(30);
        equal(made.length, 1, "made after");
        ui.hud.button = hudButton;
    });

    test("ui.pauseMenu(): the HUD button of src/hud.js: a click on Menu opens the pause screen, which takes the focus", async function () {
        const ui = attachLayer();
        assert(typeof ui.hud.button === "function", "src/hud.js has ui.hud.button");
        ui.pauseMenu();
        const menu = byText("Menu");
        assert(menu, "the Menu button is on the HUD");
        click(menu);
        equal(ui.top() && ui.top().name, "pause", "the click opened the pause screen");
        equal(focused(), "Resume", "the focus is on Resume");
    });

    test("ui.setLanguage() while the pause menu is open: its title and its words change", function () {
        const ui = attachLayer();
        ui.pauseMenu({ button: false });
        key("Escape");
        ui.setLanguage("tr");
        assert(byText("Duraklatıldı") && byText("Devam et"), "Turkish");
    });

    // *** UI.CONFIRM

    test("ui.confirm(): a card (panel, panelEdge border, round 14, padding 32) over the top screen; the title Are you sure?; Yes -> true", async function () {
        const ui = attachLayer();
        ui.menu("main", { items: [{ text: "Play", onClick: function () {} }] });
        ui.open("main");
        const answer = ui.confirm("Sell the ship?");
        const top = ui.top();
        equal(top.name, CONFIRM, "the confirm screen");
        equal(top.options.overlay, true, "an overlay: the menu stays seen under it");
        assert(byText("Play"), "the menu is still shown");
        assert(byText("Are you sure?") && byText("Sell the ship?"), "the title and the text");
        const card = byText("Sell the ship?").parentElement;
        const style = getComputedStyle(card);
        equal(style.backgroundColor, cssColor(ui.theme.panel), "the panel color");
        equal(style.borderTopColor, cssColor(ui.theme.panelEdge), "the panelEdge border");
        equal(style.borderTopLeftRadius, "14px", "round 14");
        equal(style.paddingTop, "32px", "padding 32");
        equal(dialogOf(top).getAttribute("aria-label"), "Are you sure?", "labelled by its title");
        equal(focused(), "Yes", "the focus on Yes");
        const yes = buttonOf("Yes").getBoundingClientRect();
        const no = buttonOf("No").getBoundingClientRect();
        near(yes.top, no.top, PIXEL, "the buttons side by side");
        assert(yes.right <= no.left, "Yes, then No");
        await settle();
        key("Enter");
        equal(await answer, true, "Yes -> true");
        equal(ui.top().name, "main", "the menu again");
    });

    test("ui.confirm(): No, Escape and B -> false", async function () {
        const ui = attachLayer();
        let answer = ui.confirm({ text: "Really?" });
        await settle();
        click("No");
        equal(await answer, false, "No");
        answer = ui.confirm({ text: "Really?" });
        await settle();
        key("Escape");
        equal(await answer, false, "Escape");
        pad.connect(0);
        answer = ui.confirm({ text: "Really?" });
        await settle();
        await pad.tap("b");
        equal(await answer, false, "B");
        assert(!ui.isOpen(), "no screen is left");
    });

    test("ui.confirm(): no: false is one button (OK, an alert); the texts of yes and no; a title of the game", async function () {
        const ui = attachLayer();
        let answer = ui.confirm({ title: "Saved", text: "Your game is saved.", no: false });
        assert(byText("Saved") && byText("OK"), "the title and OK");
        equal(byText("No"), null, "no No");
        await settle();
        click("OK");
        equal(await answer, true, "OK -> true");
        answer = ui.confirm({ text: "Buy it?", yes: "Buy", no: "Later" });
        assert(byText("Buy") && byText("Later"), "the texts of the game");
        await settle();
        click("Later");
        equal(await answer, false, "Later -> false");
    });

    test("ui.confirm({ danger: true }): the yes button in the bad color, the focus on no", async function () {
        const ui = attachLayer();
        const answer = ui.confirm({ text: "Delete the save?", danger: true });
        equal(getComputedStyle(buttonOf("Yes")).backgroundColor, cssColor(ui.theme.bad), "yes is bad");
        equal(focused(), "No", "the focus starts on No");
        await settle();
        key("Enter");
        equal(await answer, false, "a careless Enter says no");
    });

    test("ui.confirm(): closed by the code -> false; a new confirm answers the open one false; detach -> false", async function () {
        const ui = attachLayer();
        let answer = ui.confirm("One?");
        ui.closeAll();
        equal(await answer, false, "closeAll");
        const first = ui.confirm("First?");
        const second = ui.confirm("Second?");
        equal(await first, false, "the first one is answered false");
        assert(byText("Second?"), "the second one is open");
        ui.close();
        equal(await second, false, "close");
        answer = ui.confirm("Last?");
        ui.detach();
        equal(await answer, false, "detach");
        equal(await ui.confirm("After detach?"), false, "a confirm after detach answers false at once");
    });

    test("ui.confirm(): pauses the game; an unknown option warns", async function () {
        const ui = attachLayer();
        expectWarning(/ui\.confirm\(\): "dangerous" is not an option \(danger\?\)/);
        const answer = ui.confirm({ text: "Sure?", dangerous: true });
        assert(ui.isPaused(), "paused");
        ui.close();
        await answer;
    });

    // *** THE PARTS

    test("ui.title() and ui.text(): labels of the theme, plain text, their options", function () {
        const ui = attachLayer();
        const made = {};
        ui.screen("own", function () {
            made.title = ui.title("<b>Shop</b>");
            made.text = ui.text("Coins: 40", { textColor: ui.theme.good });
        });
        ui.open("own");
        equal(made.title.elem.textContent, "<b>Shop</b>", "plain text");
        equal(getComputedStyle(made.title.elem).fontSize, "56px", "the title size");
        equal(getComputedStyle(made.text.elem).fontSize, "22px", "the text size");
        equal(getComputedStyle(made.text.elem).color, cssColor(ui.theme.good), "an option: textColor");
        expectWarning(/ui\.title\(\): "size" is not an option/);
        ui.screen("own2", function () { ui.title("x", { size: 3 }); });
        ui.open("own2");
    });

    test("ui.button(): a SmartButton of the theme (main: the accent), 340 wide by default, onClick, the press event", async function () {
        const ui = attachLayer();
        const presses = [];
        let button = null;
        ui.on("press", function (item) { presses.push(item.text); });
        ui.screen("own", function () {
            button = ui.button({ text: "Buy", main: true, onClick: function () { presses.push("onClick"); } });
            ui.button({ text: "Wide", width: 500 });
        });
        await openAndSettle(ui, "own");
        assert(button && button.elem.getAttribute("role") === "button", "-> the SmartButton");
        near(buttonOf("Buy").getBoundingClientRect().width / SHOWN_SCALE, BUTTON_WIDTH, PIXEL, "340 wide");
        near(buttonOf("Wide").getBoundingClientRect().width / SHOWN_SCALE, 500, PIXEL, "width: 500");
        equal(getComputedStyle(buttonOf("Buy")).backgroundColor, cssColor(ui.theme.accent), "main");
        click("Buy");
        deepEqual(presses, ["Buy", "onClick"], "the press event, then onClick");
        assert(ui.isOpen("own"), "a part never closes its screen");
    });

    test("ui.slider(): a row with a Slider of the kit (its track in the accent) and the value text; keys change it (onChange), setValue does not; format", async function () {
        const ui = attachLayer();
        const changes = [];
        let row = null;
        ui.screen("own", function () {
            row = ui.slider({ text: "Speed", value: 3, min: 0, max: 5, format: function (value) { return value + " m/s"; }, onChange: function (value) { changes.push(value); } });
        });
        await openAndSettle(ui, "own");
        equal(row.value, 3, "value");
        assert(byText("3 m/s"), "the value text, formatted");
        equal(row.slider.elem.getAttribute("aria-valuetext"), "3 m/s", "aria-valuetext");
        equal(row.slider.trackColor, ui.theme.accent, "the track in the accent");
        equal(document.activeElement, row.slider.elem, "the slider has the focus");
        key("ArrowRight");
        key("ArrowRight");
        key("ArrowRight");
        deepEqual(changes, [4, 5], "two steps, then the end");
        assert(byText("5 m/s"), "the value text follows");
        row.setValue(1);
        equal(row.value, 1, "setValue");
        assert(byText("1 m/s"), "and its text");
        deepEqual(changes, [4, 5], "setValue does not call onChange");
    });

    test("ui.toggle(): a Toggle of the kit; the value true / false; Enter, left / right and a click; setValue does not call onChange", async function () {
        const ui = attachLayer();
        const changes = [];
        let row = null;
        ui.screen("own", function () {
            row = ui.toggle({ text: "Auto fire", value: true, onChange: function (value) { changes.push(value); } });
        });
        await openAndSettle(ui, "own");
        equal(row.value, true, "value true");
        equal(row.toggle.elem.getAttribute("aria-label"), "Auto fire", "aria-label");
        equal(row.toggle.elem.getAttribute("role"), "switch", "role switch");
        key("Enter");
        equal(row.value, false, "Enter switched it");
        key("ArrowRight");
        equal(row.value, true, "right: on");
        key("ArrowLeft");
        equal(row.value, false, "left: off");
        click(row.toggle);
        equal(row.value, true, "a click");
        deepEqual(changes, [false, true, false, true], "onChange(true / false)");
        row.setValue(false);
        equal(row.value, false, "setValue");
        equal(row.toggle.value, 0, "the kit's 0");
        equal(changes.length, 4, "setValue does not call onChange");
    });

    test("ui.choice(): role slider with aria-valuetext; left / right stop at the ends (the arrow dimmed); Enter goes round; clicks on the arrows; setValue", async function () {
        const ui = attachLayer();
        const changes = [];
        let row = null;
        ui.screen("own", function () {
            row = ui.choice({ text: "Ship", options: ["Red", { value: "b", text: "Blue" }, "Green"], value: "b", onChange: function (value) { changes.push(value); } });
        });
        await openAndSettle(ui, "own");
        const control = row.control.elem;
        equal(control.getAttribute("role"), "slider", "role");
        equal(control.getAttribute("aria-valuetext"), "Blue", "aria-valuetext");
        equal(control.getAttribute("aria-label"), "Ship", "aria-label");
        equal(row.value, "b", "the value of the option");
        key("ArrowLeft");
        key("ArrowLeft");
        equal(row.value, "Red", "left stops at the first");
        equal(document.activeElement, control, "the focus stays");
        const arrows = control.children;
        equal(getComputedStyle(arrows[0]).opacity, "0.3", "the left arrow is dimmed at the first");
        key("Enter");
        key("Enter");
        key("Enter");
        equal(row.value, "Red", "Enter goes round");
        click({ x: arrows[2].getBoundingClientRect().left + 5, y: arrows[2].getBoundingClientRect().top + 10 });
        equal(row.value, "b", "a click on the right arrow");
        click(arrows[0]);
        equal(row.value, "Red", "a click on the left arrow");
        deepEqual(changes, ["Red", "b", "Green", "Red", "b", "Red"], "onChange with the values");
        row.setValue("Green");
        equal(row.value, "Green", "setValue");
        equal(getComputedStyle(arrows[2]).opacity, "0.3", "the right arrow is dimmed at the last");
        equal(changes.length, 6, "setValue does not call onChange");
    });

    test("ui.choice() and ui.slider() by the pad: left / right and A", async function () {
        const ui = attachLayer();
        let choice = null;
        let slider = null;
        ui.screen("own", function () {
            slider = ui.slider({ text: "Speed", value: 2 });
            choice = ui.choice({ text: "Ship", options: ["Red", "Blue"] });
        });
        await openAndSettle(ui, "own");
        pad.connect(0);
        await pad.tap("right");
        equal(slider.value, 3, "right on the slider");
        await pad.tap("down");
        equal(document.activeElement, choice.control.elem, "down: the choice");
        await pad.tap("right");
        equal(choice.value, "Blue", "right on the choice");
        await pad.tap("a");
        equal(choice.value, "Red", "A goes round");
    });

    test("the parts: wrong values throw; unknown options warn", function () {
        const ui = attachLayer();
        const errors = [];
        ui.screen("own", function () {
            [
                function () { ui.slider({ text: "x", min: 5, max: 5 }); },
                function () { ui.slider({ text: "x", value: "high" }); },
                function () { ui.choice({ text: "x", options: [] }); },
                function () { ui.toggle({ text: "x", value: "yes" }); },
            ].forEach(function (fn) {
                try {
                    fn();
                } catch (error) {
                    errors.push(error.message);
                }
            });
            ui.toggle({ text: "y", vaule: true });
        });
        expectWarning(/ui\.toggle\(\): "vaule" is not an option \(value\?\)/);
        ui.open("own");
        equal(errors.length, 4, "four errors: " + errors.join(" / "));
        assert(/max \(5\) must be more than min \(5\)/.test(errors[0]), errors[0]);
        assert(/value must be a number/.test(errors[1]), errors[1]);
        assert(/options must be an array/.test(errors[2]), errors[2]);
        assert(/value must be true or false/.test(errors[3]), errors[3]);
    });

    // *** THE LOOK

    test("the look in both themes: the buttons of the theme, a card, no text cut, nothing outside the stage", async function () {
        ["dark", "light"].forEach(function (themeName) {
            const ui = attachLayer({ theme: themeName });
            ui.menu("main", { title: "Hauptmenü", text: "Willkommen zurück", items: [{ text: "Spielen", main: true, onClick: function () {} }, { text: LONG_GERMAN, onClick: function () {} }, { text: "Beenden", danger: true, onClick: function () {} }] });
            ui.open("main");
            ui.confirm({ title: "Wirklich beenden?", text: LONG_GERMAN, yes: "Ja, beenden", no: "Nein", danger: true });
            const stage = ui.stage.elem.getBoundingClientRect();
            Array.from(ui.layer.elem.querySelectorAll("[role='button']")).forEach(function (button) {
                const rect = button.getBoundingClientRect();
                assert(rect.left >= stage.left && rect.right <= stage.right, themeName + ": a button inside the stage");
                assert(rect.height / SHOWN_SCALE >= BUTTON_HEIGHT - PIXEL, themeName + ": a button is 52 px high at least");
            });
            deepEqual(cutLabels(ui), [], themeName + ": no text is cut");
            equal(getComputedStyle(buttonOf("Spielen")).backgroundColor, cssColor(GameUI.THEMES[themeName].accent), themeName + ": the accent");
            ui.detach();
        });
    });

    test("uiScale on a small canvas (a phone): the menu grows, but keeps a margin inside the stage", function () {
        const canvas = makeCanvas(1280, 720, "position: absolute; left: 0; top: 0; width: 390px; height: 219px");
        const ui = GameUI.attach(canvas, { width: 1280, height: 720 });
        ui.menu("main", { title: "Space Rocks", items: [{ text: "Play", onClick: function () {} }, { text: MIDDLE_GERMAN, onClick: function () {} }] });
        const screen = ui.open("main");
        const scale = /scale\(([\d.]+)\)/.exec(screen.box.elem.style.transform);
        assert(scale && Number(scale[1]) > 1, "the content grew: " + screen.box.elem.style.transform);
        const stage = ui.stage.elem.getBoundingClientRect();
        const button = buttonOf(MIDDLE_GERMAN).getBoundingClientRect();
        assert(button.left > stage.left + 2 && button.right < stage.right - 2, "a margin at the sides");
        deepEqual(cutLabels(ui), [], "no text is cut");
    });

})();
