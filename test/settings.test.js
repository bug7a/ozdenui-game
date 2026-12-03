/* Bismillah */

/*

settings.test.js - OzdenUI Game v0.1 (the tests of src/screens.js: ui.settings)

Runs on test/index.html and test/layer.html, after core.test.js. The canvas of the page is 1280 x 720, shown at
960 x 540; the layers take uiScale: 1. Every layer has an id of its own, so the saved settings of one test never
reach another (they are removed at the end of the test).
Groups: the settings object and the saved values, the rows (slider, toggle, choice, fullscreen, button, heading) by
the keys, the pad and the mouse, Back, the scroll of a long list, the checks, the look.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// WHY a function: the test files share the global scope of the page; their own names stay inside
(function () {

    const ROW_CLASS = "game-ui-row";
    const PIXEL = 1;
    const LONG_ROW_COUNT = 20;
    const ROW_HEIGHT = 64;
    let idCount = 0;

    // *** HELPERS:

    const gameCanvas = function () {
        return document.getElementById("game");
    };

    // A layer with an id of its own (its saved data starts with game-ui:<id>:)
    const ids = new WeakMap();
    const attachLayer = function (options) {
        idCount++;
        const id = "settings-test-" + Date.now() + "-" + idCount;
        const ui = GameUI.attach(gameCanvas(), Object.assign({ width: 1280, height: 720, uiScale: 1, id: id }, options));
        ids.set(ui, id);
        return ui;
    };

    const idOf = function (ui) {
        return ids.get(ui);
    };

    const removeSaved = function () {
        Object.keys(localStorage).forEach(function (name) {
            if (name.startsWith("game-ui:settings-test-")) localStorage.removeItem(name);
        });
    };

    const settle = function () {
        return wait(GameUI.PRESS_GUARD_MS + 30);
    };

    const openAndSettle = async function (ui, name, data) {
        const screen = ui.open(name, data);
        await settle();
        return screen;
    };

    // The row of a text, and its control (a slider, a choice, a switch or a button)
    const rowOf = function (text) {
        const label = byText(text);
        assert(label, "a row " + JSON.stringify(text));
        return label.closest("." + ROW_CLASS);
    };

    const controlOf = function (text) {
        return rowOf(text).querySelector("[role='slider'], [role='switch'], [role='button']");
    };

    // The value text at the right of a slider
    const valueTextOf = function (text) {
        const labels = rowOf(text).querySelectorAll(".basic_label");
        return labels[labels.length - 1].textContent;
    };

    const focusControl = function (text) {
        const control = controlOf(text);
        control.focus();
        return control;
    };

    const near = function (actual, expected, tolerance, message) {
        assert(Math.abs(actual - expected) <= tolerance, (message || "near") + ": expected " + expected + ", got " + actual);
    };

    const cssColor = function (color) {
        const probe = document.createElement("div");
        probe.style.color = color;
        document.body.appendChild(probe);
        const computed = getComputedStyle(probe).color;
        probe.remove();
        return computed;
    };

    const withProperty = async function (object, name, descriptor, fn) {
        const own = Object.getOwnPropertyDescriptor(object, name);
        Object.defineProperty(object, name, Object.assign({ configurable: true }, descriptor));
        try {
            return await fn();
        } finally {
            if (own) Object.defineProperty(object, name, own);
            else delete object[name];
        }
    };

    // fn with a full screen of the test: state { isAvailable, isOn, requests }
    const withFullscreen = async function (state, fn) {
        const doc = document;
        const owns = {
            enabled: Object.getOwnPropertyDescriptor(doc, "fullscreenEnabled"),
            element: Object.getOwnPropertyDescriptor(doc, "fullscreenElement"),
            exit: Object.getOwnPropertyDescriptor(doc, "exitFullscreen"),
            request: Object.getOwnPropertyDescriptor(doc.documentElement, "requestFullscreen"),
        };
        const change = function (isOn) {
            state.isOn = isOn;
            doc.dispatchEvent(new Event("fullscreenchange"));
            return Promise.resolve();
        };
        Object.defineProperty(doc, "fullscreenEnabled", { configurable: true, get: function () { return state.isAvailable; } });
        Object.defineProperty(doc, "fullscreenElement", { configurable: true, get: function () { return state.isOn ? doc.documentElement : null; } });
        Object.defineProperty(doc, "exitFullscreen", { configurable: true, writable: true, value: function () { return change(false); } });
        Object.defineProperty(doc.documentElement, "requestFullscreen", { configurable: true, writable: true, value: function () { state.requests++; return change(true); } });
        state.leave = function () { change(false); };
        try {
            return await fn();
        } finally {
            [["enabled", doc, "fullscreenEnabled"], ["element", doc, "fullscreenElement"], ["exit", doc, "exitFullscreen"], ["request", doc.documentElement, "requestFullscreen"]].forEach(function (entry) {
                if (owns[entry[0]]) Object.defineProperty(entry[1], entry[2], owns[entry[0]]);
                else delete entry[1][entry[2]];
            });
        }
    };

    const ROWS = [
        { type: "heading", text: "Sound" },
        { type: "slider", key: "music", text: "Music", value: 7, format: function (value) { return (value * 10) + " %"; } },
        { type: "slider", key: "effects", text: "Effects" },
        { type: "heading", text: "Game" },
        { type: "toggle", key: "shake", text: "Screen shake", value: true },
        { type: "toggle", key: "hints", text: "Hints" },
        { type: "choice", key: "difficulty", text: "Difficulty", options: ["Easy", "Normal", "Hard"], value: "Normal" },
    ];

    // ui.settings() with the rows above; changes: [[key, value]...]
    const makeSettings = function (ui, more) {
        const changes = [];
        const settings = ui.settings(Object.assign({ items: ROWS, onChange: function (key, value) { changes.push([key, value]); } }, more));
        return { settings: settings, changes: changes };
    };

    const DEFAULTS = { music: 7, effects: 5, shake: true, hints: false, difficulty: "Normal" };

    // *** THE SETTINGS OBJECT AND THE SAVED VALUES

    test("ui.settings() -> { name, get, set, values, reset }; the screen \"settings\": the title, the rows in a list, Back", async function () {
        const ui = attachLayer();
        const made = makeSettings(ui);
        const settings = made.settings;
        deepEqual(Object.keys(settings).sort(), ["get", "name", "reset", "set", "values"], "the settings object");
        equal(settings.name, "settings", "its name");
        const screen = await openAndSettle(ui, "settings");
        assert(byText("Settings"), "the title");
        equal(screen.box.elem.closest("[role='dialog']").getAttribute("aria-label"), "Settings", "labelled by its title");
        ["Music", "Effects", "Screen shake", "Hints", "Difficulty"].forEach(function (text) { assert(rowOf(text), "the row " + text); });
        assert(byText("SOUND") || byText("Sound"), "a heading");
        assert(byText("Back"), "Back");
        equal(document.activeElement, controlOf("Music"), "the focus starts on the first row");
        equal(controlOf("Screen shake").getAttribute("role"), "switch", "a toggle");
        equal(controlOf("Difficulty").getAttribute("aria-valuetext"), "Normal", "a choice");
        removeSaved();
    });

    test("onChange at the start: every saved row in the order of the rows, with its default (slider 5, toggle false, choice: the first)", function () {
        const ui = attachLayer();
        const changes = [];
        ui.settings({
            items: [
                { type: "slider", key: "a", text: "A" },
                { type: "heading", text: "H" },
                { type: "toggle", key: "b", text: "B" },
                { type: "fullscreen" },
                { type: "choice", key: "c", text: "C", options: [{ value: 1, text: "One" }, { value: 2, text: "Two" }] },
                { type: "button", text: "Reset", onClick: function () {} },
            ],
            onChange: function (key, value) { changes.push([key, value]); },
        });
        deepEqual(changes, [["a", 5], ["b", false], ["c", 1]], "onChange at the start");
        removeSaved();
    });

    test("saved under game-ui:<id>:settings at every change; a fresh attach reads them (onChange at the start with the saved values)", async function () {
        const ui = attachLayer();
        const id = idOf(ui);
        const made = makeSettings(ui);
        deepEqual(made.settings.values(), DEFAULTS, "the defaults");
        await openAndSettle(ui, "settings");
        focusControl("Effects");
        key("ArrowRight");
        const saved = JSON.parse(localStorage.getItem("game-ui:" + id + ":settings"));
        equal(saved.effects, 6, "saved at the change");
        ui.detach();
        const again = GameUI.attach(gameCanvas(), { width: 1280, height: 720, uiScale: 1, id: id });
        const next = makeSettings(again);
        equal(next.settings.get("effects"), 6, "read by a fresh attach");
        deepEqual(next.changes[1], ["effects", 6], "onChange at the start with the saved value");
        removeSaved();
    });

    test("storageKey: another key under the id; save: false: nothing is saved or read", async function () {
        const ui = attachLayer();
        const id = idOf(ui);
        const made = makeSettings(ui, { storageKey: "options-v2" });
        made.settings.set("music", 3);
        equal(JSON.parse(localStorage.getItem("game-ui:" + id + ":options-v2")).music, 3, "saved under game-ui:<id>:options-v2");
        equal(localStorage.getItem("game-ui:" + id + ":settings"), null, "not under settings");
        localStorage.setItem("game-ui:" + id + ":settings", JSON.stringify({ music: 1 }));
        const unsaved = makeSettings(ui, { save: false });
        equal(unsaved.settings.get("music"), 7, "save: false reads nothing");
        unsaved.settings.set("music", 2);
        equal(JSON.parse(localStorage.getItem("game-ui:" + id + ":settings")).music, 1, "and saves nothing");
        removeSaved();
    });

    test("a wrong saved value gives the default: a wrong type, out of the range, not an option; a value off the step is put on it; not an object", function () {
        const ui = attachLayer();
        const id = idOf(ui);
        const key = "game-ui:" + id + ":settings";
        localStorage.setItem(key, JSON.stringify({ music: 42, effects: 2.6, shake: "yes", hints: 1, difficulty: "Insane" }));
        const made = makeSettings(ui);
        deepEqual(made.settings.values(), { music: 7, effects: 3, shake: true, hints: true, difficulty: "Normal" }, "the defaults where they do not fit; 1 is true");
        localStorage.setItem(key, "[1, 2]");
        deepEqual(makeSettings(ui).settings.values(), DEFAULTS, "an array: the defaults");
        localStorage.setItem(key, "{not json");
        deepEqual(makeSettings(ui).settings.values(), DEFAULTS, "corrupt JSON: the defaults");
        removeSaved();
    });

    test("a choice whose values are objects keeps its saved value at the next start; set() takes an equal object", function () {
        const sizes = function () {
            return [{ value: { width: 1280, height: 720 }, text: "720p" }, { value: { width: 1920, height: 1080 }, text: "1080p" }];
        };
        const items = function () {
            return [{ type: "choice", key: "size", text: "Size", options: sizes() }];
        };
        const first = attachLayer();
        const id = idOf(first);
        const settings = first.settings({ items: items() });
        deepEqual(settings.set("size", { width: 1920, height: 1080 }), { width: 1920, height: 1080 }, "an equal object is an option");
        first.detach();
        const seen = [];
        const ui = GameUI.attach(gameCanvas(), { width: 1280, height: 720, uiScale: 1, id: id });
        const again = ui.settings({ items: items(), onChange: function (key, value) { seen.push(value); } });
        deepEqual(again.get("size"), { width: 1920, height: 1080 }, "the saved choice came back");
        deepEqual(seen, [{ width: 1920, height: 1080 }], "onChange at the start with it");
        ui.open("settings");
        assert(byText("1080p"), "the row shows it");
        removeSaved();
    });

    test("a localStorage that throws (a private window): the values stay for the visit", async function () {
        await withProperty(window, "localStorage", { get: function () { throw new Error("denied"); } }, async function () {
            const ui = GameUI.attach(gameCanvas(), { width: 1280, height: 720, uiScale: 1, id: "settings-test-private" });
            const made = makeSettings(ui);
            equal(made.settings.set("music", 2), 2, "set");
            const again = makeSettings(ui);
            equal(again.settings.get("music"), 2, "read again in the same visit");
        });
    });

    test("settings.set(): the value, the control on the screen, onChange, saved; a value that does not fit warns; an unknown key throws", async function () {
        const ui = attachLayer();
        const made = makeSettings(ui);
        const settings = made.settings;
        await openAndSettle(ui, "settings");
        made.changes.length = 0;
        equal(settings.set("effects", 8), 8, "-> the value");
        equal(valueTextOf("Effects"), "8", "the value text of the row");
        equal(controlOf("Effects").getAttribute("aria-valuenow"), "8", "the slider");
        settings.set("hints", true);
        equal(controlOf("Hints").getAttribute("aria-checked"), "true", "the toggle");
        settings.set("difficulty", "Hard");
        equal(controlOf("Difficulty").getAttribute("aria-valuetext"), "Hard", "the choice");
        settings.set("hints", true);
        deepEqual(made.changes, [["effects", 8], ["hints", true], ["difficulty", "Hard"]], "onChange once per real change");
        equal(settings.get("effects"), 8, "get");
        expectWarning(/settings\.set\("effects"\): 99 is not a value of this slider row: it stays 8/);
        equal(settings.set("effects", 99), 8, "a value out of the range changes nothing");
        throws(function () { settings.get("volume"); }, "\"volume\" is not a key of the settings");
        throws(function () { settings.set("volume", 1); }, "\"volume\" is not a key of the settings");
        equal(settings.set("effects", 4.4), 4, "put on the step");
        removeSaved();
    });

    test("settings.reset(): the defaults, onChange for the rows that changed, saved, shown; values() is a copy", async function () {
        const ui = attachLayer();
        const id = idOf(ui);
        const made = makeSettings(ui);
        const settings = made.settings;
        settings.set("music", 1);
        settings.set("hints", true);
        await openAndSettle(ui, "settings");
        made.changes.length = 0;
        settings.reset();
        deepEqual(made.changes, [["music", 7], ["hints", false]], "onChange for the changed rows, in order");
        deepEqual(settings.values(), DEFAULTS, "the defaults");
        deepEqual(JSON.parse(localStorage.getItem("game-ui:" + id + ":settings")), DEFAULTS, "saved");
        equal(valueTextOf("Music"), "70 %", "shown");
        const copy = settings.values();
        copy.music = 0;
        equal(settings.get("music"), 7, "values() is a copy");
        removeSaved();
    });

    // *** THE ROWS BY THE KEYS, THE PAD AND THE MOUSE

    test("a slider row by the keys: right / left change it (the format, onChange, saved); up / down leave it and never change it", async function () {
        const ui = attachLayer();
        const made = makeSettings(ui);
        await openAndSettle(ui, "settings");
        made.changes.length = 0;
        equal(valueTextOf("Music"), "70 %", "the format");
        key("ArrowRight");
        equal(valueTextOf("Music"), "80 %", "right");
        key("ArrowLeft");
        key("ArrowLeft");
        equal(valueTextOf("Music"), "60 %", "left twice");
        deepEqual(made.changes, [["music", 8], ["music", 7], ["music", 6]], "onChange");
        key("ArrowDown");
        equal(document.activeElement, controlOf("Effects"), "down: the next row");
        equal(made.settings.get("music"), 6, "down did not change the slider");
        key("ArrowUp");
        equal(document.activeElement, controlOf("Music"), "up: back");
        removeSaved();
    });

    test("the rows by the pad: left / right on a slider, a toggle and a choice; A on a toggle and a choice", async function () {
        const ui = attachLayer();
        const made = makeSettings(ui);
        await openAndSettle(ui, "settings");
        pad.connect(0);
        await pad.tap("left");
        equal(made.settings.get("music"), 6, "left on the slider");
        await pad.tap("down");
        await pad.tap("down");
        equal(document.activeElement, controlOf("Screen shake"), "down twice: the toggle");
        await pad.tap("left");
        equal(made.settings.get("shake"), false, "left: off");
        await pad.tap("a");
        equal(made.settings.get("shake"), true, "A switched it");
        await pad.tap("down");
        await pad.tap("down");
        equal(document.activeElement, controlOf("Difficulty"), "the choice");
        await pad.tap("right");
        equal(made.settings.get("difficulty"), "Hard", "right");
        await pad.tap("a");
        equal(made.settings.get("difficulty"), "Easy", "A goes round");
        removeSaved();
    });

    test("a slider row by the mouse: a click on its track", async function () {
        const ui = attachLayer();
        const made = makeSettings(ui);
        await openAndSettle(ui, "settings");
        const slider = controlOf("Effects").getBoundingClientRect();
        click({ x: slider.right - 2, y: slider.top + slider.height / 2 });
        equal(made.settings.get("effects"), 10, "the right end");
        equal(valueTextOf("Effects"), "10", "its value text");
        click({ x: slider.left + 2, y: slider.top + slider.height / 2 });
        equal(made.settings.get("effects"), 0, "the left end");
        removeSaved();
    });

    test("a toggle row: Enter, left / right, a click; the value is true / false", async function () {
        const ui = attachLayer();
        const made = makeSettings(ui);
        await openAndSettle(ui, "settings");
        made.changes.length = 0;
        focusControl("Hints");
        key("Enter");
        key("ArrowLeft");
        key("ArrowRight");
        key("ArrowRight");
        click(controlOf("Hints"));
        deepEqual(made.changes, [["hints", true], ["hints", false], ["hints", true], ["hints", false]], "Enter, left, right (right again: nothing), a click");
        equal(controlOf("Hints").getAttribute("aria-checked"), "false", "aria-checked");
        removeSaved();
    });

    test("a choice row: left / right stop at the ends, Enter goes round, the arrows take clicks; { value, text } options", async function () {
        const ui = attachLayer();
        const changes = [];
        ui.settings({
            items: [{ type: "choice", key: "size", text: "Text size", options: [{ value: 1, text: "Small" }, { value: 2, text: "Normal" }, { value: 3, text: "Large" }], value: 2 }],
            onChange: function (key, value) { changes.push(value); },
        });
        await openAndSettle(ui, "settings");
        const control = controlOf("Text size");
        equal(document.activeElement, control, "focused");
        key("ArrowRight");
        key("ArrowRight");
        equal(control.getAttribute("aria-valuetext"), "Large", "stops at the last");
        key("Enter");
        equal(control.getAttribute("aria-valuetext"), "Small", "Enter goes round");
        click(control.children[0]);
        equal(control.getAttribute("aria-valuetext"), "Small", "a click on the left arrow at the first: nothing");
        click(control.children[2]);
        equal(control.getAttribute("aria-valuetext"), "Normal", "a click on the right arrow");
        deepEqual(changes, [2, 3, 1, 2], "onChange with the values of the options");
        removeSaved();
    });

    test("a fullscreen row: hidden where it is not available; its toggle asks for full screen; the browser's own exit turns it off; not saved", async function () {
        const state = { isAvailable: false, isOn: false, requests: 0 };
        await withFullscreen(state, async function () {
            const ui = attachLayer();
            const id = idOf(ui);
            const changes = [];
            ui.settings({ items: [{ type: "toggle", key: "hints", text: "Hints" }, { type: "fullscreen" }], onChange: function (key, value) { changes.push([key, value]); } });
            ui.open("settings");
            equal(byText("Full screen"), null, "hidden");
            ui.close();
            state.isAvailable = true;
            await openAndSettle(ui, "settings");
            const control = controlOf("Full screen");
            equal(control.getAttribute("aria-checked"), "false", "off");
            control.focus();
            key("Enter");
            await frames(1);
            equal(state.requests, 1, "full screen asked");
            equal(control.getAttribute("aria-checked"), "true", "on");
            state.leave();
            equal(control.getAttribute("aria-checked"), "false", "the browser's own exit turned it off");
            deepEqual(changes.slice(1), [["fullscreen", true], ["fullscreen", false]], "onChange(\"fullscreen\")");
            deepEqual(JSON.parse(localStorage.getItem("game-ui:" + id + ":settings") || "{}").fullscreen, undefined, "not saved");
            await withProperty(document.documentElement, "requestFullscreen", { value: function () { return Promise.reject(new Error("refused")); } }, async function () {
                key("Enter");
                await frames(2);
                equal(control.getAttribute("aria-checked"), "false", "a refused request puts it back");
            });
        });
        removeSaved();
    });

    test("a button row: onClick(data), asked first with confirm; the screen stays; the press event; a heading is never focused", async function () {
        const ui = attachLayer();
        const presses = [];
        const clicks = [];
        ui.on("press", function (item) { presses.push((typeof item === "string") ? item : item.text); });
        ui.settings({ items: [
            { type: "heading", text: "Data" },
            { type: "button", text: "Export", onClick: function (data) { clicks.push(["export", data]); } },
            { type: "button", text: "Reset progress", confirm: { text: "Every save is lost.", danger: true }, onClick: function () { clicks.push(["reset"]); } },
        ] });
        const data = { from: "test" };
        await openAndSettle(ui, "settings", data);
        equal(document.activeElement, controlOf("Export"), "the focus skips the heading");
        key("Enter");
        deepEqual(clicks, [["export", data]], "onClick(data)");
        assert(ui.isOpen("settings"), "the screen stays");
        key("ArrowDown");
        key("Enter");
        equal(ui.top().name, "game-ui-confirm", "the question");
        await settle();
        click("Yes");
        await frames(1);
        deepEqual(clicks[1], ["reset"], "yes: onClick");
        equal(ui.top().name, "settings", "back on the settings");
        deepEqual(presses, ["Export", "Reset progress", "yes"], "the press event (the yes of the question too)");
        removeSaved();
    });

    // *** BACK, THE PAUSE MENU, THE SCROLL

    test("Back: back to the pause menu, the focus on Settings; Escape too; backButton: false makes none", async function () {
        const ui = attachLayer();
        const backs = [];
        ui.on("back", function (screen) { backs.push(screen.name); });
        makeSettings(ui);
        ui.pauseMenu({ button: false });
        key("Escape");
        await settle();
        key("ArrowDown");
        key("Enter");
        equal(ui.top().name, "settings", "Settings opened the settings");
        assert(!byText("Paused"), "the pause menu is hidden under them");
        await settle();
        click("Back");
        equal(ui.top().name, "pause", "Back: the pause menu");
        equal(focused(), "Settings", "the focus on Settings");
        key("Enter");
        await settle();
        key("Escape");
        equal(ui.top().name, "pause", "Escape: the pause menu");
        deepEqual(backs, ["settings", "settings"], "the back events");
        makeSettings(ui, { backButton: false });
        ui.open("settings");
        equal(byText("Back"), null, "backButton: false");
        removeSaved();
    });

    test("a long list scrolls inside the screen (basic.js scrollY); the focused row is scrolled into view by the keys; Back is its last row", async function () {
        const ui = attachLayer();
        const items = [];
        for (let i = 1; i <= LONG_ROW_COUNT; i++) {
            if (i % 5 === 1) items.push({ type: "heading", text: "Group " + i });
            items.push({ type: "toggle", key: "t" + i, text: "Option " + i });
        }
        ui.settings({ items: items });
        await openAndSettle(ui, "settings");
        const list = rowOf("Option 1").parentElement.parentElement;
        equal(getComputedStyle(list).overflowY, "auto", "the list scrolls");
        assert(list.scrollHeight > list.clientHeight + ROW_HEIGHT, "taller than its room");
        const stage = ui.stage.elem.getBoundingClientRect();
        assert(list.getBoundingClientRect().bottom <= stage.bottom, "the list stays inside the stage");
        for (let i = 1; i < 15; i++) key("ArrowDown");
        equal(document.activeElement, controlOf("Option 15"), "the focus went down the list, row by row (over the headings)");
        const listRect = list.getBoundingClientRect();
        const rowRect = rowOf("Option 15").getBoundingClientRect();
        assert(rowRect.top >= listRect.top - PIXEL && rowRect.bottom <= listRect.bottom + PIXEL, "the focused row is in view");
        assert(list.scrollTop > 0, "the list scrolled");
        for (let i = 15; i <= LONG_ROW_COUNT; i++) key("ArrowDown");
        equal(focused(), "Back", "Back is the last row");
        const backRect = byText("Back").getBoundingClientRect();
        assert(backRect.bottom <= list.getBoundingClientRect().bottom + PIXEL, "Back is in view");
        for (let i = 0; i < LONG_ROW_COUNT; i++) key("ArrowUp");
        equal(document.activeElement, controlOf("Option 1"), "and up again");
        equal(list.scrollTop, 0, "scrolled back to the top");
        removeSaved();
    });

    test("the texts of the rows and the title may be functions of data (asked at every open); ui.setLanguage() makes it again", async function () {
        const ui = attachLayer();
        ui.settings({
            title: function (data) { return "Options of " + data.player; },
            items: [{ type: "toggle", key: "hints", text: function (data) { return "Hints for " + data.player; } }],
        });
        ui.open("settings", { player: "Ada" });
        assert(byText("Options of Ada") && byText("Hints for Ada"), "first open");
        ui.close();
        ui.open("settings", { player: "Bo" });
        assert(byText("Options of Bo") && byText("Hints for Bo"), "asked again");
        ui.setLanguage("tr");
        assert(byText("Geri"), "Back in Turkish");
        removeSaved();
    });

    test("a second ui.settings() takes the place of the first; name: the item \"settings\" opens it", async function () {
        const ui = attachLayer();
        ui.settings({ items: [] });
        const other = ui.settings({ name: "options", title: "Options", items: [{ type: "toggle", key: "x", text: "X" }] });
        equal(other.name, "options", "the name");
        ui.menu("main", { items: ["settings"] });
        await openAndSettle(ui, "main");
        key("Enter");
        equal(ui.top().name, "options", "the item opened the new one");
        assert(byText("Options"), "its title");
        removeSaved();
    });

    // *** THE CHECKS

    test("the rows are checked: no key, an unknown type, a key twice, a slider of no range, no options throw; unknown names warn", function () {
        const ui = attachLayer();
        throws(function () { ui.settings({ items: [{ type: "slider", text: "Music" }] }); }, "items\\[0\\]: a slider row needs a key");
        throws(function () { ui.settings({ items: [{ type: "slidr", key: "m" }] }); }, "type: \"slidr\" is not one of \"slider\", \"toggle\"");
        throws(function () { ui.settings({ items: [{ type: "toggle", key: "a" }, { type: "toggle", key: "a" }] }); }, "the key \"a\" is used twice");
        throws(function () { ui.settings({ items: [{ type: "slider", key: "m", min: 10, max: 0 }] }); }, "max \\(0\\) must be more than min \\(10\\)");
        throws(function () { ui.settings({ items: [{ type: "choice", key: "c", options: "Easy" }] }); }, "options must be an array");
        throws(function () { ui.settings({ items: "music" }); }, "ui\\.settings\\(\\): items must be an array");
        throws(function () { ui.settings({ items: [null] }); }, "a row is an object");
        expectWarning(/ui\.settings\(\): "onchange" is not an option \(onChange\?\)/);
        expectWarning(/ui\.settings\(\): items\[0\]: "mx" is not an option \(max\?\)/);
        expectWarning(/ui\.settings\(\): items\[1\]: value "Insane" is not one of the options: "Easy" is taken/);
        const settings = ui.settings({ onchange: function () {}, items: [{ type: "slider", key: "m", mx: 3 }, { type: "choice", key: "d", options: ["Easy", "Hard"], value: "Insane" }] });
        equal(settings.get("d"), "Easy", "the first option");
        removeSaved();
    });

    // *** THE LOOK

    test("the settings in both themes: the list on the panel, the slider track and the toggle in the accent, no text cut (a long German row)", async function () {
        for (const themeName of ["dark", "light"]) {
            const ui = attachLayer({ theme: themeName });
            const theme = GameUI.THEMES[themeName];
            ui.settings({ items: [
                { type: "slider", key: "music", text: "Hintergrundmusiklautstärke der Zwischensequenzen und Abspanne", value: 7 },
                { type: "toggle", key: "shake", text: "Bildschirmwackeln", value: true },
                { type: "choice", key: "d", text: "Schwierigkeit", options: ["Leicht", "Außergewöhnlich schwierig für Fortgeschrittene"] },
            ] });
            ui.open("settings");
            const list = rowOf("Bildschirmwackeln").parentElement.parentElement;
            equal(getComputedStyle(list).backgroundColor, cssColor(theme.panel), themeName + ": the panel");
            equal(getComputedStyle(controlOf("Bildschirmwackeln").firstElementChild).backgroundColor, cssColor(theme.accent), themeName + ": the toggle on");
            equal(getComputedStyle(rowOf("Bildschirmwackeln").firstElementChild).color, cssColor(theme.text), themeName + ": the text of a row");
            const track = controlOf("Hintergrundmusiklautstärke der Zwischensequenzen und Abspanne").firstElementChild;
            equal(getComputedStyle(track).backgroundColor, cssColor(theme.accent), themeName + ": the track in the accent");
            const cut = Array.from(ui.layer.elem.querySelectorAll(".basic_label")).filter(function (label) {
                return label.offsetParent && label.textContent && (label.scrollWidth > label.clientWidth + PIXEL || label.scrollHeight > label.clientHeight + PIXEL);
            }).map(function (label) { return label.textContent; });
            deepEqual(cut, [], themeName + ": no text is cut");
            ui.detach();
        }
        removeSaved();
    });

    test("the parts take the look of the theme: Slider roundDark / round, Toggle dark / light", function () {
        ["dark", "light"].forEach(function (themeName) {
            const ui = attachLayer({ theme: themeName });
            const made = {};
            ui.screen("own", function () {
                made.slider = ui.slider({ text: "A" });
                made.toggle = ui.toggle({ text: "B" });
            });
            ui.open("own");
            equal(made.slider.slider.styleName, (themeName === "dark") ? "roundDark" : "round", themeName + ": the Slider");
            equal(made.toggle.toggle.styleName, themeName, themeName + ": the Toggle");
            ui.detach();
        });
    });

})();
