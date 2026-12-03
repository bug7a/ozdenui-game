/* Bismillah */

/*

core.test.js - OzdenUI Game v0.1 (the tests of the core: src/game-ui.js)

They run on test/index.html (the bundle) and on test/layer.html (game-ui-layer.js on a basic.js page): they take the
objects of basic.js and the components from GameUI.kit, so the same tests prove both files. The page has
<canvas id="game" width="1280" height="720">, shown at 960 x 540 at 40, 30 (the scale of the stage: 0.75).
Groups: the layer and the stage, the target, the options, the looks and the texts, saved data, the screens, pause,
the keys, the focus ring, the pointer, the gamepad, full screen, detach, events, the core of the extensions.
The core of a layer: an extension of this file keeps it (coreOf(ui)).

Started Date: November 2026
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
    const SHOWN_SCALE = 0.75; // the canvas is 1280 x 720, shown at 960 x 540
    const CANVAS_LEFT = 40;
    const CANVAS_TOP = 30;
    const BUTTON_WIDTH = 300;
    const DARK = "ozdenDark";
    const ACCENT_RGB = "rgb(241, 199, 74)"; // #F1C74A, the accent of the dark theme
    const STICK_DOWN = 0.9;
    const PIXEL = 0.5; // the rectangles of the layer and of the canvas meet within this
    const NEAR = 0.01;

    // The core of every layer. WHY after DOMContentLoaded when GameUI is not there yet: ?bundle=mjs imports the bundle
    // as a module, which runs after the classic scripts of the page (this file)
    const cores = new WeakMap();
    const keepCores = function () {
        GameUI.extend(function (ui, core) { cores.set(ui, core); });
    };
    if (typeof GameUI !== "undefined") keepCores();
    else window.addEventListener("DOMContentLoaded", keepCores);

    // *** HELPERS:

    const kit = function () {
        return GameUI.kit;
    };

    const gameCanvas = function () {
        return document.getElementById("game");
    };

    const coreOf = function (ui) {
        return cores.get(ui);
    };

    // After this a new screen takes presses (GameUI.PRESS_GUARD_MS)
    const settle = function () {
        return wait(GameUI.PRESS_GUARD_MS + 30);
    };

    const attachLayer = function (options) {
        return GameUI.attach(gameCanvas(), Object.assign({ width: DESIGN_WIDTH, height: DESIGN_HEIGHT, uiScale: 1 }, options));
    };

    const makeButton = function (label, onClick, params) {
        return kit().SmartButton(Object.assign({ width: BUTTON_WIDTH, styleName: DARK, labelText: label, onClick: onClick || function () {} }, params));
    };

    // A screen of buttons; presses: { label: count }
    const buttonScreen = function (ui, name, labels, screenOptions, presses) {
        ui.screen(name, function () {
            labels.forEach(function (label) {
                makeButton(label, function () { if (presses) presses[label] = (presses[label] || 0) + 1; });
            });
        }, screenOptions);
    };

    // The pause screen of a game (Resume closes it, Settings opens the settings, Quit) and the settings (Back)
    const pauseLayer = function (options) {
        const ui = attachLayer(options);
        ui.screen("pause", function () {
            makeButton("Resume", function () { ui.close(); });
            makeButton("Settings", function () { ui.open("settings"); });
            makeButton("Quit");
        });
        ui.screen("settings", function () {
            makeButton("Back", function () { ui.back(); });
        });
        coreOf(ui).setPauseScreen("pause");
        return ui;
    };

    // The element of a screen (role dialog): the cover and the content box are in it
    const screenElementOf = function (screen) {
        return screen.box.elem.closest("[role='dialog']");
    };

    const emptyPlaceOf = function (canvas) {
        const rect = canvas.getBoundingClientRect();
        return { x: rect.left + rect.width * 0.3, y: rect.top + rect.height * 0.6 };
    };

    const adoptedCss = function () {
        return Array.from(document.adoptedStyleSheets || []).map(function (sheet) {
            return Array.from(sheet.cssRules).map(function (rule) { return rule.cssText; }).join("\n");
        }).join("\n");
    };

    const scaleOf = function (box) {
        const match = /scale\(([\d.]+)\)/.exec(box.elem.style.transform);
        return match ? Number(match[1]) : 1;
    };

    const near = function (actual, expected, tolerance, message) {
        assert(Math.abs(actual - expected) <= tolerance, (message || "near") + ": expected " + expected + ", got " + actual);
    };

    // A property of the page replaced while fn runs (document.hidden, window.localStorage...)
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

    // How many console.warn calls fn makes (they still go to the checks of the harness)
    const countWarnings = function (fn) {
        const harnessWarn = console.warn;
        let count = 0;
        console.warn = function () {
            count++;
            return harnessWarn.apply(console, arguments);
        };
        try {
            fn();
        } finally {
            console.warn = harnessWarn;
        }
        return count;
    };

    // The contrast of WCAG between two colors of the themes ("#RRGGBB" or "rgba(r, g, b, a)"); a see-through color is
    // seen on the other one
    const parseColor = function (text) {
        if (text[0] === "#") return { r: parseInt(text.slice(1, 3), 16), g: parseInt(text.slice(3, 5), 16), b: parseInt(text.slice(5, 7), 16), a: 1 };
        const parts = text.match(/[\d.]+/g).map(Number);
        return { r: parts[0], g: parts[1], b: parts[2], a: (parts.length > 3) ? parts[3] : 1 };
    };
    const luminanceOf = function (color) {
        const channel = function (value) {
            const part = value / 255;
            return (part <= 0.03928) ? part / 12.92 : Math.pow((part + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
    };
    const contrastOf = function (foreground, background) {
        const back = parseColor(background);
        const front = parseColor(foreground);
        const seen = {
            r: front.r * front.a + back.r * (1 - front.a),
            g: front.g * front.a + back.g * (1 - front.a),
            b: front.b * front.a + back.b * (1 - front.a),
        };
        const first = luminanceOf(seen);
        const second = luminanceOf(back);
        return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
    };

    // *** THE LAYER AND THE STAGE:

    test("attach places the layer over the canvas: its rectangle, the scale 0.75, a fixed child of body, z-index 1000", function () {
        const ui = attachLayer();
        const canvasRect = gameCanvas().getBoundingClientRect();
        const layerRect = ui.layer.elem.getBoundingClientRect();
        ["left", "top", "width", "height"].forEach(function (side) {
            assert(Math.abs(layerRect[side] - canvasRect[side]) < PIXEL, side + ": the layer " + layerRect[side] + ", the canvas " + canvasRect[side]);
        });
        equal(ui.scale(), SHOWN_SCALE, "ui.scale()");
        equal(ui.canvas, gameCanvas(), "ui.canvas");
        const stageRect = ui.stage.elem.getBoundingClientRect();
        assert(Math.abs(stageRect.width - DESIGN_WIDTH * SHOWN_SCALE) < PIXEL, "the stage is shown " + stageRect.width + " px wide");
        equal(ui.layer.elem.parentElement, document.body, "the layer is a child of body");
        assert(ui.layer.elem.classList.contains("game-ui-root"), "the layer has the class game-ui-root");
        equal(getComputedStyle(ui.layer.elem).position, "fixed", "the position of the layer");
        equal(getComputedStyle(ui.layer.elem).zIndex, "1000", "the z-index of the layer (the default)");
        equal(ui.layer.elem.lang, "en", "the lang of the root");
    });

    test("the design size is 1280 x 720 by default; zIndex; the root CSS (no selection, touch-action manipulation)", function () {
        const ui = GameUI.attach(gameCanvas(), { zIndex: 5 });
        equal(ui.width, 1280, "ui.width");
        equal(ui.height, 720, "ui.height");
        equal(ui.scale(), SHOWN_SCALE, "the scale of 1280 x 720 on 960 x 540");
        const style = getComputedStyle(ui.layer.elem);
        equal(style.zIndex, "5", "the zIndex option");
        equal(style.userSelect, "none", "user-select");
        equal(style.touchAction, "manipulation", "touch-action");
    });

    test("fit \"expand\": the stage takes the shape of the target, and the \"resize\" event tells its new size", async function () {
        const ui = attachLayer();
        const canvas = gameCanvas();
        const sizes = [];
        ui.on("resize", function (width, height) { sizes.push([width, height]); });
        try {
            canvas.style.width = "1100px";
            await frames(3);
            equal(ui.scale(), SHOWN_SCALE, "the scale (the smaller ratio)");
            near(ui.width, 1100 / SHOWN_SCALE, NEAR, "ui.width");
            equal(ui.height, DESIGN_HEIGHT, "ui.height");
            const stageRect = ui.stage.elem.getBoundingClientRect();
            near(stageRect.width, 1100, PIXEL, "the stage covers the target");
            near(stageRect.left, CANVAS_LEFT, PIXEL, "the left of the stage");
            equal(sizes.length, 1, "resize events");
            near(sizes[0][0], ui.width, NEAR, "the width of the event");
            equal(sizes[0][1], DESIGN_HEIGHT, "the height of the event");
        } finally {
            canvas.style.width = "";
        }
    });

    test("fit \"contain\": the stage keeps the design shape, centered; another shape warns once and names fit", async function () {
        const canvas = gameCanvas();
        try {
            canvas.style.width = "1100px";
            expectWarning(/fit: "expand"/);
            let ui = null;
            const warnings = countWarnings(function () { ui = attachLayer({ fit: "contain" }); });
            equal(warnings, 1, "one warning");
            equal(ui.width, DESIGN_WIDTH, "ui.width stays the design width");
            const stageRect = ui.stage.elem.getBoundingClientRect();
            near(stageRect.width, DESIGN_WIDTH * SHOWN_SCALE, PIXEL, "the width of the stage");
            near(stageRect.left, CANVAS_LEFT + (1100 - 960) / 2, PIXEL, "the stage is centered");
            equal(countWarnings(function () { ui.place(); }), 0, "no second warning");
        } finally {
            canvas.style.width = "";
        }
    });

    test("fit \"contain\" on a target of the design shape gives no warning", function () {
        const ui = attachLayer({ fit: "contain" });
        equal(ui.width, DESIGN_WIDTH, "ui.width");
    });

    test("toDesign and toScreen turn client px into design px and back", function () {
        const ui = attachLayer();
        deepEqual(ui.toDesign(CANVAS_LEFT + 75, CANVAS_TOP + 150), { x: 100, y: 200 }, "toDesign");
        deepEqual(ui.toScreen(100, 200), { x: CANVAS_LEFT + 75, y: CANVAS_TOP + 150 }, "toScreen");
    });

    test("a canvas that moves without a new size is followed within 30 frames; ui.place() follows at once", async function () {
        const ui = attachLayer();
        const canvas = gameCanvas();
        try {
            canvas.style.left = "60px";
            await frames(GameUI.RECT_CHECK_FRAMES + 2);
            near(ui.layer.elem.getBoundingClientRect().left, 60, PIXEL, "the layer followed");
            canvas.style.left = "80px";
            ui.place();
            near(ui.layer.elem.getBoundingClientRect().left, 80, PIXEL, "ui.place() at once");
        } finally {
            canvas.style.left = "";
        }
    });

    test("uiScale \"auto\": the content grows on a small stage, capped by the room; a number is that factor", async function () {
        let ui = attachLayer({ uiScale: "auto" });
        buttonScreen(ui, "menu", ["Play"]);
        ui.open("menu");
        near(scaleOf(ui.top().box), 40 / (52 * SHOWN_SCALE), NEAR, "the factor at the scale 0.75");
        ui.detach();
        const small = makeCanvas(1280, 720, "position: absolute; left: 0; top: 0; width: 320px; height: 180px;");
        ui = GameUI.attach(small, { uiScale: "auto" });
        ui.screen("wide", function () { makeButton("A wide button", null, { width: 600 }); });
        ui.screen("small", function () { makeButton("Small", null, { width: 200 }); });
        ui.open("small");
        near(scaleOf(ui.top().box), GameUI.MAX_UI_FACTOR, NEAR, "a small content: the most (2.5)");
        ui.open("wide");
        near(scaleOf(ui.top().box), (DESIGN_WIDTH / 2) / 300, NEAR, "a wide content: capped so it fits the stage");
        ui.detach();
        ui = GameUI.attach(small, { uiScale: 1 });
        ui.screen("small", function () { makeButton("Small", null, { width: 200 }); });
        ui.open("small");
        equal(scaleOf(ui.top().box), 1, "uiScale: 1");
        ui.detach();
        ui = GameUI.attach(small, { uiScale: 1.5 });
        ui.screen("small", function () { makeButton("Small", null, { width: 200 }); });
        ui.open("small");
        equal(scaleOf(ui.top().box), 1.5, "uiScale: 1.5");
        equal(coreOf(ui).uiFactor(), 1.5, "core.uiFactor()");
    });

    test("the safe area: only the part that covers the stage, in design px; the content of a screen keeps clear of it", function () {
        const ui = attachLayer();
        let places = 0;
        coreOf(ui).onPlace(function () { places++; });
        buttonScreen(ui, "menu", ["Play"]);
        ui.open("menu");
        ui.layer.elem.style.setProperty("--game-ui-safe-top", "100px");
        ui.layer.elem.style.setProperty("--game-ui-safe-left", "10px");
        ui.place();
        const safeArea = coreOf(ui).safeArea;
        near(safeArea.top, (100 - CANVAS_TOP) / SHOWN_SCALE, NEAR, "the top (the canvas begins 30 px down)");
        equal(safeArea.left, 0, "the left (the canvas begins after the inset)");
        equal(safeArea.right, 0, "the right");
        equal(places, 1, "core.onPlace");
        const box = ui.top().box.elem;
        near(parseFloat(box.style.top), safeArea.top, NEAR, "the top of the content box");
        near(parseFloat(box.style.height), DESIGN_HEIGHT - safeArea.top, NEAR, "the height of the content box");
    });

    // *** THE TARGET:

    test("a selector of a canvas made later: the layer is hidden until it is there; screens work before", async function () {
        const ui = GameUI.attach("#later-game", { uiScale: 1 });
        equal(ui.canvas, null, "ui.canvas before");
        equal(getComputedStyle(ui.layer.elem).display, "none", "the layer is hidden");
        buttonScreen(ui, "menu", ["Play"]);
        ui.open("menu");
        assert(ui.isOpen("menu"), "a screen opens before the canvas");
        const canvas = makeCanvas(1280, 720, "position: absolute; left: 100px; top: 50px; width: 640px; height: 360px;");
        canvas.id = "later-game";
        await frames(3);
        equal(ui.canvas, canvas, "ui.canvas");
        equal(ui.scale(), 0.5, "the scale");
        assert(getComputedStyle(ui.layer.elem).display !== "none", "the layer is shown");
        near(ui.layer.elem.getBoundingClientRect().left, 100, PIXEL, "the layer is over it");
    });

    test("a function that throws, then gives the canvas; an engine object (a getter that throws; domElement)", async function () {
        let calls = 0;
        let ui = GameUI.attach(function () {
            calls++;
            if (calls < 3) throw new Error("not yet");
            return gameCanvas();
        });
        equal(ui.canvas, null, "not yet");
        await frames(4);
        equal(ui.canvas, gameCanvas(), "a function: found");
        ui.detach();
        let isReady = false;
        const game = {};
        Object.defineProperty(game, "canvas", { get: function () {
            if (!isReady) throw new Error("the renderer is not made");
            return gameCanvas();
        } });
        ui = GameUI.attach(game);
        equal(ui.canvas, null, "a getter that throws: not yet");
        isReady = true;
        await frames(2);
        equal(ui.canvas, gameCanvas(), "game.canvas: found");
        ui.detach();
        ui = GameUI.attach({ domElement: gameCanvas() });
        equal(ui.canvas, gameCanvas(), "renderer.domElement");
    });

    test("an undefined or null target throws (pass the game object); a number and a bad selector throw", function () {
        throws(function () { GameUI.attach(undefined); }, "pass the game object", "undefined");
        throws(function () { GameUI.attach(null); }, "pass the game object", "null");
        throws(function () { GameUI.attach(42); }, "must be an element", "a number");
        throws(function () { GameUI.attach("[["); }, "is not a CSS selector", "a bad selector");
    });

    test("a second attach detaches the first, with a warning", function () {
        const first = attachLayer();
        expectWarning(/a layer is attached already/);
        const second = attachLayer();
        assert(!first.layer.elem.isConnected, "the first layer is gone");
        assert(second.layer.elem.isConnected, "the second one is there");
        equal(document.querySelectorAll("body > .game-ui-root[lang]").length, 1, "one layer in body");
    });

    // *** THE OPTIONS:

    test("an unknown option warns once with the name it may be; a wrong fit warns and takes \"expand\"", function () {
        expectWarning(/GameUI\.attach\(\): "heigth" is not an option \(height\?\)/);
        expectWarning(/fit: "fill" is not one of/);
        const ui = attachLayer({ heigth: 720, fit: "fill" });
        equal(coreOf(ui).options.fit, "expand", "fit");
    });

    // *** THE LOOKS AND THE TEXTS:

    test("the themes: the dark tokens of the spec, every light token, the contrast rule in both", function () {
        const dark = GameUI.THEMES.dark;
        equal(dark.text, "#E8EEF5", "dark text");
        equal(dark.panel, "rgba(14, 19, 30, 0.94)", "dark panel");
        equal(dark.accent, "#F1C74A", "dark accent");
        equal(dark.hud, "rgba(8, 12, 20, 0.55)", "dark hud");
        deepEqual(Object.keys(GameUI.THEMES.light).sort(), Object.keys(dark).sort(), "the light theme has every token");
        ["dark", "light"].forEach(function (name) {
            const tokens = GameUI.THEMES[name];
            const panel = "rgb(" + Object.values(parseColor(tokens.panel)).slice(0, 3).join(", ") + ")";
            assert(contrastOf(tokens.text, panel) >= 4.5, name + ": text on panel " + contrastOf(tokens.text, panel).toFixed(2));
            assert(contrastOf(tokens.textSoft, panel) >= 3, name + ": textSoft on panel " + contrastOf(tokens.textSoft, panel).toFixed(2));
            assert(contrastOf(tokens.accent, panel) >= 3, name + ": accent against panel " + contrastOf(tokens.accent, panel).toFixed(2));
            assert(contrastOf(tokens.accentText, tokens.accent) >= 4.5, name + ": accentText on accent " + contrastOf(tokens.accentText, tokens.accent).toFixed(2));
        });
    });

    test("colors change tokens; an accent without accentText gets black or white by contrast; an unknown token warns", function () {
        expectWarning(/colors: "acent" is not an option \(accent\?\)/);
        let ui = attachLayer({ colors: { accent: "#2850B0", acent: "red" } });
        equal(ui.theme.accent, "#2850B0", "the accent");
        equal(ui.theme.accentText, "#FFFFFF", "white on a dark accent");
        equal(ui.layer.elem.style.getPropertyValue("--game-ui-ring"), "#2850B0", "the ring takes the accent");
        ui.detach();
        ui = attachLayer({ colors: { accent: "#FFE066" } });
        equal(ui.theme.accentText, "#000000", "black on a light accent");
        ui.detach();
        ui = attachLayer({ theme: "light", colors: { accent: "#FFE066", accentText: "#222222" } });
        equal(ui.theme.accentText, "#222222", "an accentText given stays");
        equal(ui.theme.panel, GameUI.THEMES.light.panel, "the light theme");
    });

    test("the texts: en and tr have the same keys; <html lang=\"tr\"> takes Turkish; texts change them; unknown ones warn", function () {
        deepEqual(Object.keys(GameUI.TEXTS.tr).sort(), Object.keys(GameUI.TEXTS.en).sort(), "the keys");
        equal(GameUI.TEXTS.en.fullscreenRefused, "Full screen needs a click or a key", "fullscreenRefused");
        equal(GameUI.TEXTS.tr.paused, "Duraklatıldı", "paused in Turkish");
        const html = document.documentElement;
        const pageLang = html.lang;
        let ui;
        try {
            html.lang = "tr-TR";
            ui = attachLayer({ texts: { resume: "Sürdür" } });
        } finally {
            html.lang = pageLang;
        }
        equal(ui.language, "tr", "ui.language");
        equal(ui.texts.resume, "Sürdür", "a text of the game");
        equal(ui.texts.back, "Geri", "a built-in text");
        equal(ui.layer.elem.lang, "tr", "the lang of the root");
        ui.detach();
        expectWarning(/the language "de" has no built-in texts/);
        expectWarning(/texts: "resum" is not an option \(resume\?\)/);
        ui = attachLayer({ language: "de", texts: { resum: "x" } });
        equal(ui.language, "en", "an unknown language takes English");
        equal(ui.texts.resume, "Resume", "English");
    });

    test("ui.setLanguage(): the open screens are made again; the stack and the focused item stay", function () {
        const ui = attachLayer();
        ui.screen("menu", function () {
            makeButton(ui.texts.resume);
            makeButton(ui.texts.back);
        });
        buttonScreen(ui, "over", ["Over"], { overlay: true });
        ui.open("menu");
        key("ArrowDown");
        equal(focused(), "Back", "the second item");
        ui.setLanguage("tr");
        equal(focused(), "Geri", "the focus stays on the second item");
        assert(byText("Devam et"), "the first item in Turkish");
        equal(ui.language, "tr", "ui.language");
        equal(ui.layer.elem.lang, "tr", "the lang of the root");
        ui.open("over");
        ui.setLanguage("en");
        deepEqual([ui.isOpen("menu"), ui.isOpen("over"), ui.top().name], [true, true, "over"], "the stack stays");
        key("Escape");
        equal(focused(), "Back", "the opener of a screen made again gets the focus back");
    });

    test("ui.refresh(): the top screen is made again with its data; the focus stays", function () {
        const ui = attachLayer();
        let builds = 0;
        ui.screen("shop", function (box, data) {
            builds++;
            makeButton("Coins " + data.coins);
            makeButton("Buy");
        });
        const data = { coins: 5 };
        ui.open("shop", data);
        key("ArrowDown");
        data.coins = 6;
        ui.refresh();
        equal(builds, 2, "made again");
        assert(byText("Coins 6"), "the new data");
        equal(focused(), "Buy", "the focus stays");
    });

    // *** SAVED DATA:

    test("ui.storage: JSON under game-ui:<id>:, the id is document.title by default; a fallback when nothing is saved", function () {
        const ui = attachLayer();
        const key = "game-ui:" + document.title + ":best";
        try {
            equal(coreOf(ui).options.id, document.title, "the default id");
            equal(ui.storage.load("best", 0), 0, "the fallback");
            equal(ui.storage.save("best", { score: 42 }), true, "saved");
            equal(localStorage.getItem(key), "{\"score\":42}", "in localStorage");
            deepEqual(ui.storage.load("best", 0), { score: 42 }, "loaded");
            equal(coreOf(ui).storage, ui.storage, "core.storage");
        } finally {
            localStorage.removeItem(key);
        }
    });

    test("ui.storage never throws: a localStorage that throws keeps the data for the visit", async function () {
        await withProperty(window, "localStorage", { get: function () { throw new Error("the private window denies it"); } }, function () {
            const ui = attachLayer({ id: "private" });
            equal(ui.storage.save("best", 7), false, "not in localStorage");
            equal(ui.storage.load("best", 0), 7, "kept for the visit");
            equal(ui.storage.load("other", "none"), "none", "the fallback");
        });
    });

    // *** THE SCREENS:

    test("a screen: a cover and a content box (a VGroup, gap 16, centered), role dialog, aria-modal, its label", function () {
        const ui = attachLayer();
        let built = null;
        ui.screen("shop", function (box, data) { built = { box: box, data: data }; makeButton("Buy"); }, { label: "The shop" });
        buttonScreen(ui, "plain", ["OK"]);
        const data = { coins: 3 };
        const screen = ui.open("shop", data);
        deepEqual(Object.keys(screen).sort(), ["box", "data", "name", "options"], "the keys of the screen");
        equal(screen.name, "shop", "its name");
        equal(built.box, screen.box, "build gets the content box");
        equal(built.data, data, "and the data");
        const element = screenElementOf(screen);
        equal(element.getAttribute("role"), "dialog", "role");
        equal(element.getAttribute("aria-modal"), "true", "aria-modal");
        equal(element.getAttribute("aria-label"), "The shop", "aria-label");
        equal(element.children.length, 2, "two boxes");
        const content = getComputedStyle(screen.box.elem);
        equal(content.flexDirection, "column", "a VGroup");
        equal(content.rowGap, "16px", "gap 16");
        equal(content.justifyContent, "center", "centered");
        equal(getComputedStyle(screen.box.elem).overflow, "visible", "no clipping");
        ui.close();
        equal(screenElementOf(ui.open("plain")).getAttribute("aria-label"), "plain", "the name when there is no label");
    });

    test("the cover: the cover color of the theme; a \"transparent\" one still keeps the clicks from the game", function () {
        const ui = attachLayer();
        buttonScreen(ui, "dark", ["OK"]);
        buttonScreen(ui, "clear", ["OK"], { cover: "transparent" });
        const cover = screenElementOf(ui.open("dark")).children[0];
        equal(getComputedStyle(cover).backgroundColor, "rgba(5, 7, 12, 0.72)", "theme.cover");
        ui.close();
        const clearCover = screenElementOf(ui.open("clear")).children[0];
        equal(getComputedStyle(clearCover).backgroundColor, "rgba(0, 0, 0, 0)", "transparent");
        click(emptyPlaceOf(gameCanvas()));
        equal(gameCanvas().hits.click, 0, "the click stayed in the UI");
        equal(gameCanvas().hits.pointerdown, 0, "the pointerdown too");
    });

    test("an unknown screen option warns; an unknown screen name and a build that is not a function throw", function () {
        const ui = attachLayer();
        expectWarning(/ui\.screen\("shop"\): "labl" is not an option \(label\?\)/);
        buttonScreen(ui, "shop", ["Buy"], { labl: "Shop" });
        throws(function () { ui.open("shpo"); }, "there is no screen \"shpo\" \\(shop\\?\\)", "a mistyped name");
        throws(function () { ui.screen("x"); }, "build must be a function", "no build");
        throws(function () { ui.close("nothing"); }, "there is no screen", "close of an unknown name");
    });

    test("the stack: the ones under are inert and hidden (an overlay keeps the one under it seen); the HUD is inert", function () {
        const ui = attachLayer();
        buttonScreen(ui, "a", ["A1", "A2"]);
        buttonScreen(ui, "b", ["B1"]);
        buttonScreen(ui, "c", ["C1"], { overlay: true });
        const a = screenElementOf(ui.open("a"));
        key("ArrowDown");
        equal(focused(), "A2", "the focus in a");
        const b = screenElementOf(ui.open("b"));
        assert(a.inert, "a is inert");
        equal(getComputedStyle(a).display, "none", "a is hidden");
        assert(ui.hud.elem.inert, "the HUD is inert");
        equal(focused(), "B1", "the focus went into b");
        const c = screenElementOf(ui.open("c"));
        assert(b.inert && !c.inert, "b is inert, c is not");
        assert(getComputedStyle(b).display !== "none", "an overlay keeps b seen");
        equal(getComputedStyle(a).display, "none", "a stays hidden");
        ui.close();
        equal(focused(), "B1", "the focus came back to the item that opened c");
        ui.close();
        assert(!a.inert && getComputedStyle(a).display !== "none", "a is the top one again");
        equal(focused(), "A2", "the focus came back to A2");
        ui.close();
        assert(!ui.hud.elem.inert, "the HUD takes the input again");
    });

    test("opening a screen that is in the stack closes the ones over it, and it is not made again", function () {
        const ui = attachLayer();
        let builds = 0;
        ui.screen("a", function () { builds++; makeButton("A"); });
        buttonScreen(ui, "b", ["B"]);
        buttonScreen(ui, "c", ["C"]);
        const a = ui.open("a");
        ui.open("b");
        ui.open("c");
        equal(ui.open("a"), a, "the same screen");
        equal(builds, 1, "not made again");
        equal(ui.top().name, "a", "it is the top one");
        assert(!ui.isOpen("b") && !ui.isOpen("c"), "the ones over it closed");
    });

    test("ui.close(name), ui.closeAll(), ui.top(), ui.isOpen(), ui.isTakingInput()", function () {
        const ui = attachLayer();
        ["a", "b", "c"].forEach(function (name) { buttonScreen(ui, name, [name.toUpperCase()]); });
        equal(ui.top(), null, "no top");
        assert(!ui.isOpen() && !ui.isTakingInput(), "nothing open");
        ui.open("a");
        ui.open("b");
        ui.open("c");
        ui.close("b");
        deepEqual([ui.isOpen("a"), ui.isOpen("b"), ui.isOpen("c")], [true, false, false], "b and the one over it closed");
        ui.close("c");
        equal(ui.top().name, "a", "closing a screen that is not open does nothing");
        ui.open("b");
        ui.closeAll();
        assert(!ui.isOpen() && !ui.isTakingInput(), "all closed");
    });

    test("back: false: Escape does nothing; a back function that returns false keeps it; the \"back\" event", function () {
        const ui = attachLayer();
        const backs = [];
        let isAllowed = false;
        ui.on("back", function (screen) { backs.push(screen.name); });
        buttonScreen(ui, "locked", ["L"], { back: false });
        buttonScreen(ui, "asks", ["Q"], { back: function () { return isAllowed; } });
        ui.open("locked");
        key("Escape");
        assert(ui.isOpen("locked"), "back: false");
        equal(ui.back(), false, "ui.back() is false");
        ui.closeAll();
        ui.open("asks");
        key("Escape");
        assert(ui.isOpen("asks"), "the function said false");
        isAllowed = undefined;
        key("Escape");
        assert(!ui.isOpen("asks"), "the function said nothing: it closes");
        deepEqual(backs, ["asks"], "the back events");
    });

    test("a root screen closes the stack with no resume between; Escape and B do nothing; Start presses; no pause screen over it", async function () {
        const ui = pauseLayer();
        let plays = 0;
        let resumes = 0;
        ui.onResume(function () { resumes++; });
        ui.screen("title", function () {
            makeButton("Play", function () { plays++; });
        }, { root: true });
        ui.open("pause");
        ui.open("title");
        assert(!ui.isOpen("pause") && ui.isOpen("title"), "the stack was closed first");
        await frames(3);
        equal(resumes, 0, "no resume in between");
        key("Escape");
        assert(ui.isOpen("title"), "Escape does nothing");
        pad.connect(0);
        await pad.tap("b");
        assert(ui.isOpen("title"), "B does nothing");
        equal(ui.top().name, "title", "no pause screen over it");
        await settle();
        await pad.tap("start");
        equal(plays, 1, "Start pressed the focused item");
    });

    test("the focus goes back to what had it before the first screen (the canvas), never into the HUD", async function () {
        const ui = pauseLayer();
        const canvas = gameCanvas();
        let menu = null;
        GameUI.kit.createIn(ui.hud, function () {
            menu = makeButton("Menu", function () { ui.open("pause"); }, { left: 1100, top: 20, width: 140 });
        });
        canvas.tabIndex = 0;
        try {
            canvas.focus();
            ui.open("pause");
            ui.open("settings");
            ui.closeAll();
            equal(document.activeElement, canvas, "the canvas has the focus again");
            menu.elem.focus();
            ui.open("pause");
            key("Escape");
            assert(!ui.layer.elem.contains(document.activeElement), "not the Menu button of the HUD");
        } finally {
            canvas.removeAttribute("tabindex");
        }
    });

    test("a new screen ignores presses for 200 ms (Enter, a click), then takes them", async function () {
        const ui = attachLayer();
        const presses = {};
        buttonScreen(ui, "menu", ["Play"], {}, presses);
        ui.open("menu");
        key("Enter");
        click("Play");
        equal(presses.Play, undefined, "the presses at once were ignored");
        await settle();
        key("Enter");
        equal(presses.Play, 1, "Enter after 200 ms");
        click("Play");
        equal(presses.Play, 2, "a click after 200 ms");
    });

    test("a repeated keydown (a held key) is never a press", async function () {
        const ui = attachLayer();
        const presses = {};
        buttonScreen(ui, "menu", ["Play"], {}, presses);
        ui.open("menu");
        await settle();
        keyDown("Enter", { repeat: true });
        keyDown(" ", { repeat: true });
        keyUp(" ");
        equal(presses.Play, undefined, "no press");
        equal(gameKeys.down, 0, "and nothing for the game");
    });

    test("onOpen and onClose; the \"open\" and \"close\" events with the screen", function () {
        const ui = attachLayer();
        const calls = [];
        ui.on("open", function (screen) { calls.push("open " + screen.name); });
        ui.on("close", function (screen) { calls.push("close " + screen.name); });
        ui.screen("menu", function () { makeButton("Play"); }, {
            onOpen: function (box, data) { calls.push("onOpen " + data.level + " " + (box === ui.top().box)); },
            onClose: function (box) { calls.push("onClose " + !!box.elem); },
        });
        ui.open("menu", { level: 2 });
        ui.close();
        deepEqual(calls, ["onOpen 2 true", "open menu", "onClose true", "close menu"], "the order");
    });

    test("an error in build is a console.error and closes that screen; an error in onOpen leaves it open", function () {
        const ui = attachLayer();
        expectWarning(/ui\.screen\("broken"\): build: the shop has no items/);
        expectWarning(/ui\.screen\("menu"\): onOpen: no music/);
        ui.screen("broken", function () { throw new Error("the shop has no items"); });
        buttonScreen(ui, "menu", ["Play"], { onOpen: function () { throw new Error("no music"); } });
        ui.open("broken");
        assert(!ui.isOpen("broken"), "the broken screen is closed");
        assert(!ui.isTakingInput(), "the stack is empty");
        ui.open("menu");
        assert(ui.isOpen("menu"), "the screen with a bad onOpen is open");
        equal(focused(), "Play", "with its focus");
    });

    test("a screen fades in (opacity, 0.15 s); not with reduced motion", async function () {
        let ui = attachLayer();
        ui.screen("menu", function () { GameUI.kit.Label({ text: "Menu" }); });
        const element = screenElementOf(ui.open("menu"));
        assert(element.classList.contains("game-ui-fade-in"), "the class of the fade");
        equal(getComputedStyle(element).animationName, "game-ui-fade-in", "the animation");
        ui.detach();
        const reduced = function (query) {
            return { matches: /reduce/.test(query), media: query, addEventListener: function () {}, removeEventListener: function () {}, addListener: function () {}, removeListener: function () {} };
        };
        await withProperty(window, "matchMedia", { value: reduced }, function () {
            ui = attachLayer();
            ui.screen("menu", function () { GameUI.kit.Label({ text: "Menu" }); });
            const still = screenElementOf(ui.open("menu"));
            assert(!still.classList.contains("game-ui-fade-in"), "no fade");
            equal(coreOf(ui).reducedMotion(), true, "core.reducedMotion()");
        });
    });

    // *** PAUSE:

    test("pause reasons: onPause when the first one comes, onResume when the last one goes; pauseReasons()", async function () {
        const ui = pauseLayer();
        const pauses = [];
        let resumes = 0;
        ui.onPause(function (reasons) { pauses.push(reasons); });
        ui.onResume(function () { resumes++; });
        ui.open("pause");
        ui.pause("game");
        deepEqual(pauses, [["screen"]], "one onPause, with the reasons");
        deepEqual(ui.pauseReasons(), ["screen", "game"], "pauseReasons()");
        assert(ui.isPaused(), "paused");
        key("Escape");
        await frames(2);
        equal(resumes, 0, "the game still pauses after the screen closed");
        deepEqual(ui.pauseReasons(), ["game"], "only the game");
        ui.resume("game");
        equal(resumes, 1, "onResume");
        assert(!ui.isPaused(), "not paused");
        ui.resume("game");
        equal(resumes, 1, "a reason that is not there resumes nothing");
    });

    test("onPause and onResume return a remover; an error in onPause is a console.error and the pause screen still opens", function () {
        const ui = pauseLayer();
        let calls = 0;
        const remove = ui.onPause(function () { calls++; });
        remove();
        expectWarning(/the "pause" event: scene is undefined/);
        ui.onPause(function () { throw new Error("scene is undefined"); });
        key("Escape");
        equal(calls, 0, "the removed listener was not called");
        assert(ui.isOpen("pause"), "the pause screen opened");
        equal(focused(), "Resume", "with its focus");
        key("x");
        equal(gameKeys.down, 0, "the keys are still kept from the game");
    });

    test("the \"screen\" reason goes one frame after the last pausing screen closed, not between two of them", async function () {
        const ui = attachLayer();
        let resumes = 0;
        ui.onResume(function () { resumes++; });
        buttonScreen(ui, "a", ["A"]);
        buttonScreen(ui, "b", ["B"]);
        buttonScreen(ui, "free", ["F"], { pauses: false });
        ui.open("a");
        ui.close();
        assert(ui.isPaused(), "still paused in the same frame");
        await Promise.resolve();
        ui.open("b");
        await frames(3);
        equal(resumes, 0, "no resume between two screens");
        ui.close();
        await frames(2);
        equal(resumes, 1, "resumed a frame later");
        ui.open("free");
        assert(!ui.isPaused(), "a screen with pauses: false does not pause");
    });

    test("the \"screen\" reason waits until the closing key is released (at most 500 ms)", async function () {
        const ui = pauseLayer();
        ui.open("pause");
        keyDown("Escape");
        assert(!ui.isOpen(), "Escape closed it");
        await frames(3);
        assert(ui.isPaused(), "still paused while Escape is down");
        keyUp("Escape");
        await frames(2);
        assert(!ui.isPaused(), "resumed after the release");
        ui.open("pause");
        keyDown("Escape");
        await wait(GameUI.RELEASE_WAIT_MS + 80);
        assert(!ui.isPaused(), "resumed after 500 ms, though the key is still down");
        keyUp("Escape");
    });

    test("the pause screen: Escape opens it while the game plays and closes it; when() false and none: the game gets Escape", function () {
        let isAllowed = true;
        const ui = pauseLayer();
        coreOf(ui).setPauseScreen("pause", function () { return isAllowed; });
        key("Escape");
        assert(ui.isOpen("pause"), "Escape opened it");
        equal(gameKeys.down, 0, "the Escape that opened it did not reach the game");
        key("Escape");
        assert(!ui.isOpen(), "Escape closed it");
        isAllowed = false;
        key("Escape");
        assert(!ui.isOpen(), "when() is false");
        equal(gameKeys.down, 1, "the game got that Escape");
        coreOf(ui).setPauseScreen(null);
        key("Escape");
        equal(gameKeys.down, 2, "no pause screen: the game gets Escape");
        throws(function () { coreOf(ui).setPauseScreen("pause", "soon"); }, "when must be a function");
    });

    test("a screen opened before the target exists takes the focus when the layer appears (Enter presses it)", async function () {
        let target = null;
        let presses = 0;
        const ui = GameUI.attach(function () { return target; }, { width: 1280, height: 720, uiScale: 1 });
        ui.screen("title", function () {
            makeButton("Play", function () { presses++; });
        }, { root: true });
        ui.open("title");
        target = makeCanvas(640, 360);
        await frames(3);
        assert(ui.canvas === target, "the layer found its target");
        equal(focused(), "Play", "the first item has the focus");
        await wait(GameUI.PRESS_GUARD_MS + 30);
        key("Enter");
        equal(presses, 1, "Enter pressed it");
    });

    test("a press on an empty place of a screen keeps the focus on its item (the mousedown of the cover does nothing)", async function () {
        const ui = pauseLayer();
        ui.open("pause");
        const cover = screenElementOf(ui.top()).querySelector(".basic_box");
        const event = new MouseEvent("mousedown", { bubbles: true, cancelable: true, clientX: 5, clientY: 5 });
        cover.dispatchEvent(event);
        assert(event.defaultPrevented, "the mousedown on the cover is prevented, so the browser does not move the focus");
    });

    test("a key event dispatched on window (no element target) while a screen is open: no error", function () {
        const ui = pauseLayer();
        ui.open("pause");
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
        window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowDown", bubbles: true, cancelable: true }));
        assert(ui.isOpen("pause"), "the screen is still open (the harness fails the test on an uncaught error)");
    });

    test("a hidden tab pauses (\"hidden\"); the player who comes back finds the pause screen; pauseWhenHidden: false", async function () {
        let isHidden = false;
        await withProperty(document, "hidden", { get: function () { return isHidden; } }, function () {
            let ui = pauseLayer();
            isHidden = true;
            document.dispatchEvent(new Event("visibilitychange"));
            deepEqual(ui.pauseReasons(), ["hidden"], "paused while hidden");
            isHidden = false;
            document.dispatchEvent(new Event("visibilitychange"));
            assert(ui.isOpen("pause"), "the pause screen is open when the player comes back");
            deepEqual(ui.pauseReasons(), ["screen"], "only the screen pauses now");
            ui.detach();
            ui = pauseLayer({ pauseWhenHidden: false });
            isHidden = true;
            document.dispatchEvent(new Event("visibilitychange"));
            assert(!ui.isPaused(), "pauseWhenHidden: false");
            isHidden = false;
            document.dispatchEvent(new Event("visibilitychange"));
        });
    });

    test("while the game plays, the end of full screen or of the pointer lock opens the pause screen; a screen exits the lock", async function () {
        let fullscreenElement = null;
        let lockElement = null;
        let exits = 0;
        await withProperty(document, "fullscreenElement", { get: function () { return fullscreenElement; } }, async function () {
            await withProperty(document, "pointerLockElement", { get: function () { return lockElement; } }, async function () {
                await withProperty(document, "exitPointerLock", { value: function () { exits++; lockElement = null; } }, function () {
                    const ui = pauseLayer();
                    fullscreenElement = document.documentElement;
                    document.dispatchEvent(new Event("fullscreenchange"));
                    fullscreenElement = null;
                    document.dispatchEvent(new Event("fullscreenchange"));
                    assert(ui.isOpen("pause"), "the end of full screen opened it");
                    ui.closeAll();
                    lockElement = gameCanvas();
                    document.dispatchEvent(new Event("pointerlockchange"));
                    lockElement = null;
                    document.dispatchEvent(new Event("pointerlockchange"));
                    assert(ui.isOpen("pause"), "the end of the pointer lock opened it");
                    ui.closeAll();
                    lockElement = gameCanvas();
                    document.dispatchEvent(new Event("pointerlockchange"));
                    ui.open("settings");
                    equal(exits, 1, "opening a screen exits the pointer lock");
                });
            });
        });
    });

    test("pauseWhenPadLost: the last pad unplugged while the game plays opens the pause screen", async function () {
        let ui = pauseLayer();
        pad.connect(0);
        await frames(2);
        pad.disconnect(0);
        assert(ui.isOpen("pause"), "the pause screen opened");
        ui.detach();
        ui = pauseLayer({ pauseWhenPadLost: false });
        pad.connect(0);
        await frames(2);
        pad.disconnect(0);
        assert(!ui.isOpen(), "pauseWhenPadLost: false");
    });

    // *** THE KEYS:

    test("while a screen is open the game gets no key (on window or document); the key-ups go on", function () {
        const ui = pauseLayer();
        ui.open("pause");
        equal(focused(), "Resume", "the focus went into the screen");
        ["ArrowDown", "ArrowUp", "x", "w"].forEach(function (name) { key(name); });
        key("ArrowLeft", { target: document.body });
        key("d", { target: gameCanvas() });
        equal(gameKeys.down, 0, "keydowns that reached window");
        equal(gameKeys.documentDown, 0, "keydowns that reached document");
        equal(gameKeys.up, 6, "the key-ups reached the game");
    });

    test("Escape goes back, and the game gets its keys again; while it plays it gets every key", function () {
        const ui = attachLayer();
        buttonScreen(ui, "menu", ["Play"]);
        ui.open("menu");
        key("Escape");
        assert(!ui.isOpen(), "Escape closed the screen");
        equal(gameKeys.down, 0, "the Escape that closed it did not reach the game");
        key("ArrowLeft");
        key("Escape");
        key(" ");
        deepEqual(gameKeys.list, ["ArrowLeft", "Escape", " "], "the keys the game got");
    });

    test("the Enter that closed the last screen does not reach the game (one owner per key event)", async function () {
        const ui = pauseLayer();
        ui.open("pause");
        await settle();
        key("Enter");
        assert(!ui.isOpen(), "Enter on Resume closed it");
        equal(gameKeys.down, 0, "the game did not get that Enter");
        equal(gameKeys.documentDown, 0, "nor document");
    });

    test("the arrows: the nearest item, the ones that overlap first; going back gives the item it came from", function () {
        const ui = attachLayer();
        ui.screen("grid", function () {
            makeButton("Wide", null, { width: 600 });
            GameUI.kit.HGroup({ hug: 1, gap: 20, clipContent: 0 });
                makeButton("Left", null, { width: 290 });
                makeButton("Right", null, { width: 290 });
            GameUI.kit.endGroup();
            makeButton("Under", null, { width: 200 });
        });
        ui.open("grid");
        equal(focused(), "Wide", "the first item");
        key("ArrowDown");
        equal(focused(), "Left", "down: the row under it, not the button straight below the row");
        key("ArrowRight");
        equal(focused(), "Right", "right");
        key("ArrowUp");
        equal(focused(), "Wide", "up");
        key("ArrowDown");
        equal(focused(), "Right", "down again: the item it came from");
        key("ArrowDown");
        equal(focused(), "Under", "down: the last one");
    });

    // A screen of the game: two tabs over a list that scrolls (basic.js scrollY), 20 rows of 52 + 8 px
    const listScreen = function (ui, name, hasTabs) {
        const kitOf = GameUI.kit;
        let list = null;
        ui.screen(name, function () {
            if (hasTabs) {
                kitOf.HGroup({ hug: 1, gap: 16, clipContent: 0 });
                    makeButton("Audio", null, { width: 200 });
                    makeButton("Video", null, { width: 200 });
                kitOf.endGroup();
            }
            list = kitOf.Box({ width: 700, height: 300, color: "transparent" });
            list.scrollY = 1;
            kitOf.createIn(list, function () {
                const rows = kitOf.VGroup({ width: "100%", height: "auto", gap: 8, clipContent: 0 });
                rows.position = "relative";
                for (let i = 1; i <= 20; i++) makeButton("Row " + i, null, { width: 680 });
                kitOf.endGroup();
            });
        });
        return function () { return list.elem; };
    };

    // WHY 1 px: a scrollTop is a whole number of px of the list, and the stage is shown at 0.75
    const isInViewOf = function (element, box) {
        const rect = element.getBoundingClientRect();
        const view = box.getBoundingClientRect();
        return rect.top >= view.top - 1 && rect.bottom <= view.bottom + 1;
    };

    test("the arrows skip a row scrolled out of view by a list the focus is not in (a tab over a scrolled list)", async function () {
        const ui = attachLayer();
        const listOf = listScreen(ui, "options", true);
        ui.open("options");
        listOf().scrollTop = 500; // Row 10 is half under the top edge of the list, beside the tabs
        await frames(1);
        equal(focused(), "Audio", "the first item");
        key("ArrowRight");
        equal(focused(), "Video", "right: the next tab, not the row hidden under it");
        key("ArrowLeft");
        key("ArrowDown");
        assert(/^Row /.test(focused()) && isInViewOf(document.activeElement, listOf()), "down: a row in view, not " + focused());
    });

    test("the arrows and Tab scroll the focused item into view in a list of a screen of the game (never the page)", async function () {
        const ui = attachLayer();
        const listOf = listScreen(ui, "shop", false);
        ui.open("shop");
        for (let i = 1; i < 9; i++) key("ArrowDown");
        equal(focused(), "Row 9", "the focus went down the list");
        assert(isInViewOf(document.activeElement, listOf()), "Row 9 is in view (the list scrolled: " + listOf().scrollTop + ")");
        for (let i = 9; i < 20; i++) key("Tab");
        equal(focused(), "Row 20", "Tab to the last row");
        assert(isInViewOf(document.activeElement, listOf()), "Row 20 is in view");
        for (let i = 1; i < 20; i++) key("ArrowUp");
        equal(listOf().scrollTop, 0, "up again to Row 1: the list is at its top");
        equal(document.scrollingElement.scrollTop + ui.layer.elem.scrollTop + ui.stage.elem.scrollTop, 0, "the page and the layer never scroll");
    });

    test("a Slider keeps left / right; up / down leave it, and Down on the last slider is used up (the volume stays)", function () {
        const ui = attachLayer();
        let volume = null;
        ui.screen("sound", function () {
            makeButton("Play");
            volume = GameUI.kit.Slider({ width: 300, styleName: "roundDark", value: 50, ariaLabel: "Music" });
        });
        ui.open("sound");
        key("ArrowDown");
        equal(document.activeElement.getAttribute("role"), "slider", "down: the slider");
        key("ArrowDown");
        equal(volume.value, 50, "Down on the last slider did not lower the volume");
        equal(document.activeElement.getAttribute("role"), "slider", "the focus stays");
        key("ArrowRight");
        equal(volume.value, 51, "right: the slider took it");
        key("ArrowUp");
        equal(focused(), "Play", "up: out of the slider");
        equal(volume.value, 51, "up did not change it");
    });

    test("left / right turn a Toggle of the kit off / on", function () {
        const ui = attachLayer();
        const values = [];
        ui.screen("effects", function () {
            makeButton("Play");
            GameUI.kit.Toggle({ styleName: "dark", value: 1, aria: { label: "Effects" }, onChange: function (self) { values.push(self.value); } });
        });
        ui.open("effects");
        key("ArrowDown");
        equal(document.activeElement.getAttribute("role"), "switch", "the toggle");
        key("ArrowLeft");
        key("ArrowLeft");
        key("ArrowRight");
        deepEqual(values, [0, 1], "left: off (once), right: on");
        equal(document.activeElement.getAttribute("role"), "switch", "the focus stays on it");
    });

    test("Tab and Shift+Tab go round the items of the top screen", function () {
        const ui = attachLayer();
        buttonScreen(ui, "menu", ["X1", "X2", "X3"]);
        ui.open("menu");
        key("Tab");
        equal(focused(), "X2", "Tab");
        key("Tab");
        key("Tab");
        equal(focused(), "X1", "Tab goes round");
        key("Tab", { shift: true });
        equal(focused(), "X3", "Shift+Tab goes round back");
        equal(gameKeys.down, 0, "the game got no Tab");
    });

    test("Escape in a field to write in, or on a control with an open list, stays with it; up leaves a line field", function () {
        const ui = attachLayer();
        let field = null;
        let listButton = null;
        ui.screen("name", function () {
            listButton = makeButton("Choose");
            field = GameUI.kit.Input({ width: 300, height: 40 });
        });
        ui.open("name");
        coreOf(ui).focus(field);
        equal(document.activeElement.tagName, "INPUT", "the field has the focus");
        key("Escape");
        assert(ui.isOpen("name"), "Escape stayed with the field");
        key("ArrowUp");
        equal(focused(), "Choose", "up left the field");
        listButton.aria = { expanded: true };
        key("Escape");
        assert(ui.isOpen("name"), "Escape stayed with the open list");
        listButton.aria = { expanded: null };
        key("Escape");
        assert(!ui.isOpen(), "Escape went back");
    });

    // *** THE FOCUS RING:

    test("one ring: the layer's (3 px, the accent, outside), never SmartButton's own one or a second one on a Slider", function () {
        const ui = attachLayer();
        ui.screen("sound", function () {
            makeButton("Play");
            GameUI.kit.Slider({ width: 300, styleName: "roundDark", value: 50, ariaLabel: "Music" });
        });
        ui.open("sound");
        key("ArrowUp");
        const button = document.activeElement;
        const ringOf = function (node) {
            const style = getComputedStyle(node);
            return (style.outlineStyle === "none" || style.outlineWidth === "0px") ? "" : style.outlineWidth + " " + style.outlineStyle + " " + style.outlineColor + " " + style.outlineOffset;
        };
        const ringed = function () {
            return Array.from(ui.layer.elem.querySelectorAll("*")).filter(function (node) { return ringOf(node) !== ""; });
        };
        equal(ringOf(button), "3px solid " + ACCENT_RGB + " 3px", "the ring of the button");
        deepEqual(ringed(), [button], "only the focused button has a ring");
        key("ArrowDown");
        key("ArrowRight");
        const slider = document.activeElement;
        equal(ringOf(slider), "3px solid " + ACCENT_RGB + " 3px", "the ring of the slider");
        deepEqual(ringed(), [slider], "the thumb has no ring of its own");
        assert(ui.layer.elem.classList.contains("game-ui-ring") && !document.documentElement.classList.contains("game-ui-ring"), "the class is on the layer");
        click(emptyPlaceOf(gameCanvas()));
        deepEqual(ringed(), [], "a pointer press hides the ring");
    });

    test("the input mode: mouse, touch, keys, pad (also while the game plays), with the \"input\" event", async function () {
        const ui = attachLayer();
        const modes = [];
        ui.on("input", function (mode) { modes.push(mode); });
        equal(ui.inputMode, "mouse", "the first mode");
        key("x");
        equal(ui.inputMode, "keys", "a key");
        click(emptyPlaceOf(gameCanvas()));
        equal(ui.inputMode, "mouse", "the mouse");
        gameCanvas().dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true }));
        equal(ui.inputMode, "touch", "a finger");
        pad.connect(0);
        await pad.tap("x");
        equal(ui.inputMode, "pad", "a pad button while the game plays");
        deepEqual(modes, ["keys", "mouse", "touch", "pad"], "the input events");
        assert(ui.layer.elem.classList.contains("game-ui-pad"), "the class of the mode");
    });

    test("the \"focus\" event: when the focus moves by a key or the pad, not when a screen opens", async function () {
        const ui = attachLayer();
        const moves = [];
        ui.on("focus", function (item) { moves.push(item.textContent.trim()); });
        buttonScreen(ui, "menu", ["One", "Two", "Three"]);
        ui.open("menu");
        equal(moves.length, 0, "not at the open");
        key("ArrowDown");
        pad.connect(0);
        await pad.tap("down");
        deepEqual(moves, ["Two", "Three"], "a key and the pad");
    });

    // *** THE POINTER:

    test("a click on an empty place reaches the canvas; a click on a HUD button stays in the UI", function () {
        const ui = pauseLayer();
        let menuPresses = 0;
        GameUI.kit.createIn(ui.hud, function () {
            makeButton("Menu", function () {
                menuPresses++;
                ui.open("pause");
            }, { left: 1100, top: 20, width: 140 });
        });
        const canvas = gameCanvas();
        click(emptyPlaceOf(canvas));
        equal(canvas.hits.pointerdown, 1, "pointerdowns on the canvas");
        equal(canvas.hits.click, 1, "clicks on the canvas");
        click("Menu");
        equal(menuPresses, 1, "presses of the Menu button");
        equal(canvas.hits.click, 1, "the click on the button did not reach the canvas");
        assert(ui.isOpen("pause"), "the Menu button opened the pause screen");
        click(emptyPlaceOf(canvas));
        equal(canvas.hits.click, 1, "a click on the cover did not reach the canvas");
    });

    test("a press on the UI stops at the root of the layer; the moves and the releases go on", function () {
        const ui = attachLayer();
        buttonScreen(ui, "menu", ["Play"]);
        const cover = screenElementOf(ui.open("menu")).children[0];
        const heard = [];
        const listen = function (event) { heard.push(event.type); };
        const types = GameUI.PRESS_EVENTS.concat(["pointermove", "pointerup", "mouseup"]);
        types.forEach(function (type) {
            window.addEventListener(type, listen);
            document.addEventListener(type, listen);
        });
        try {
            types.forEach(function (type) { cover.dispatchEvent(new Event(type, { bubbles: true, cancelable: true })); });
        } finally {
            types.forEach(function (type) {
                window.removeEventListener(type, listen);
                document.removeEventListener(type, listen);
            });
        }
        deepEqual(heard, ["pointermove", "pointermove", "pointerup", "pointerup", "mouseup", "mouseup"], "what reached document and window");
    });

    // *** THE GAMEPAD:

    test("the gamepad: Start opens the pause screen, the D-pad and the stick move, A presses, B goes back, Start closes", async function () {
        const ui = pauseLayer();
        pad.connect(0);
        await pad.tap("start");
        assert(ui.isOpen("pause"), "Start opened the pause screen");
        equal(focused(), "Resume", "the focus is on the first item");
        await pad.tap("down");
        equal(focused(), "Settings", "the D-pad moved the focus");
        await pad.flick(0, STICK_DOWN);
        equal(focused(), "Quit", "the stick moved the focus");
        await pad.tap("up");
        await settle();
        await pad.tap("a");
        assert(ui.isOpen("settings"), "A pressed Settings");
        await pad.tap("b");
        assert(!ui.isOpen("settings") && ui.isOpen("pause"), "B went back to the pause screen");
        equal(focused(), "Settings", "the focus came back to the button that opened the settings");
        await pad.tap("start");
        assert(!ui.isOpen(), "Start closed the pause screen");
        equal(gameKeys.down, 0, "the pad sent no keydown to the game");
        equal(gameKeys.up, 0, "and no keyup");
    });

    test("a held direction of the pad repeats after 400 ms, every 120 ms", async function () {
        const ui = attachLayer();
        let moves = 0;
        ui.on("focus", function () { moves++; });
        ui.screen("list", function () {
            for (let i = 1; i <= 9; i++) makeButton("Item " + i, null, { height: 40 });
        });
        ui.open("list");
        pad.connect(0);
        pad.press("down");
        await wait(GameUI.REPEAT_DELAY_MS - 100);
        equal(moves, 1, "one move before the repeat");
        await wait(100 + GameUI.REPEAT_EVERY_MS * 2 + 60);
        pad.release("down");
        assert(moves >= 3 && moves <= 5, "repeats while held: " + moves);
    });

    test("a direction of the pad held in the game does not repeat in the screen that opens (the stick held when Start opens the pause)", async function () {
        const ui = pauseLayer();
        let moves = 0;
        ui.on("focus", function () { moves++; });
        pad.connect(0);
        pad.stick(0, STICK_DOWN); // the ship goes down
        await wait(GameUI.REPEAT_DELAY_MS + 50);
        await pad.tap("start");
        assert(ui.isOpen("pause"), "Start opened the pause screen");
        await wait(GameUI.REPEAT_DELAY_MS + GameUI.REPEAT_EVERY_MS * 3);
        equal(moves, 0, "no move while the stick stays held from the game");
        equal(focused(), "Resume", "the focus stays on the first item");
        pad.stick(0, 0);
        await frames(2);
        await pad.flick(0, STICK_DOWN);
        equal(focused(), "Settings", "a new push moves it");
    });

    test("the key repeat of an arrow held in the game does not move the focus of a screen opened over it (a game over)", function () {
        const ui = attachLayer();
        buttonScreen(ui, "over", ["Try again", "Title", "Quit"], { root: true });
        keyDown("ArrowDown"); // held in the game
        keyDown("ArrowDown", { repeat: true });
        ui.open("over");
        gameKeys.reset();
        for (let i = 0; i < 5; i++) keyDown("ArrowDown", { repeat: true });
        equal(focused(), "Try again", "the focus stays on the first item");
        equal(gameKeys.down, 0, "and the game gets no key while the screen is open");
        keyUp("ArrowDown");
        keyDown("ArrowDown");
        keyDown("ArrowDown", { repeat: true });
        equal(focused(), "Quit", "an arrow pressed in the screen moves and repeats");
        keyUp("ArrowDown");
    });

    test("A presses a native button that did not take the synthetic Enter", async function () {
        const ui = attachLayer();
        let clicks = 0;
        ui.screen("native", function (box) {
            const button = document.createElement("button");
            button.textContent = "Native";
            button.addEventListener("click", function () { clicks++; });
            box.elem.appendChild(button);
        });
        ui.open("native");
        equal(focused(), "Native", "the focus is on it");
        await settle();
        pad.connect(0);
        await pad.tap("a");
        equal(clicks, 1, "A clicked it");
    });

    test("while the game plays the layer uses only Start of the pad", async function () {
        const ui = pauseLayer();
        pad.connect(0);
        await pad.tap("a");
        await pad.tap("b");
        await pad.tap("down");
        assert(!ui.isOpen(), "nothing opened");
        equal(gameKeys.down, 0, "no key for the game either");
        assert(!ui.layer.elem.contains(document.activeElement), "no focus in the layer");
        await pad.tap("start");
        assert(ui.isOpen("pause"), "Start opened the pause screen");
    });

    test("\"padconnect\" and \"paddisconnect\": also a pad that vanishes from getGamepads() without its event", async function () {
        const ui = attachLayer({ pauseWhenPadLost: false });
        const events = [];
        ui.on("padconnect", function (gamepad) { events.push("connect " + gamepad.index); });
        ui.on("paddisconnect", function (gamepad) { events.push("disconnect " + gamepad.index); });
        pad.connect(0);
        const second = pad.connect(1);
        await frames(2);
        second.connected = false;
        await frames(2);
        pad.disconnect(0);
        deepEqual(events, ["connect 0", "connect 1", "disconnect 1", "disconnect 0"], "the events");
    });

    test("gamepad: false: the layer never reads a pad", async function () {
        let reads = 0;
        await withProperty(navigator, "getGamepads", { value: function () { reads++; return []; } }, async function () {
            const ui = pauseLayer({ gamepad: false });
            await frames(3);
            equal(reads, 0, "no read");
            assert(!ui.isOpen(), "nothing opened");
        });
    });

    test("the \"screen\" reason waits until the A that pressed Resume is released", async function () {
        const ui = pauseLayer();
        let resumes = 0;
        ui.onResume(function () { resumes++; });
        pad.connect(0);
        ui.open("pause");
        await settle();
        pad.press("a");
        await frames(4);
        assert(!ui.isOpen(), "A pressed Resume");
        equal(resumes, 0, "still paused while A is down");
        pad.release("a");
        await frames(3);
        equal(resumes, 1, "resumed after the release");
    });

    // *** FULL SCREEN:

    test("full screen: not available: set(true) gives false; refused: the notice; isOn and toggle", async function () {
        const ui = attachLayer();
        equal(ui.fullscreen.isOn(), false, "off");
        equal(coreOf(ui).fullscreen, ui.fullscreen, "core.fullscreen");
        await withProperty(document, "fullscreenEnabled", { value: false }, async function () {
            equal(ui.fullscreen.isAvailable(), false, "not available");
            equal(await ui.fullscreen.set(true), false, "set(true)");
        });
        const notices = [];
        ui.hud.notice = function (text) { notices.push(text); };
        await withProperty(document, "fullscreenEnabled", { value: true }, async function () {
            await withProperty(document.documentElement, "requestFullscreen", { value: function () { return Promise.reject(new TypeError("Permissions check failed")); } }, async function () {
                equal(await ui.fullscreen.toggle(), false, "refused");
            });
        });
        deepEqual(notices, [ui.texts.fullscreenRefused], "the notice of the refusal");
    });

    test("full screen of another element: the layer goes into it and back to body; a canvas can not hold it (a warning)", async function () {
        let fullscreenElement = null;
        await withProperty(document, "fullscreenElement", { get: function () { return fullscreenElement; } }, function () {
            const ui = attachLayer();
            const changes = [];
            coreOf(ui).fullscreen.onChange(function (isOn) { changes.push(isOn); });
            const holder = document.createElement("div");
            document.body.appendChild(holder);
            try {
                fullscreenElement = holder;
                document.dispatchEvent(new Event("fullscreenchange"));
                equal(ui.layer.elem.parentElement, holder, "the layer is in the element in full screen");
                fullscreenElement = null;
                document.dispatchEvent(new Event("fullscreenchange"));
                equal(ui.layer.elem.parentElement, document.body, "back to body");
                expectWarning(/the canvas in full screen can not hold the layer/);
                fullscreenElement = gameCanvas();
                document.dispatchEvent(new Event("fullscreenchange"));
                equal(ui.layer.elem.parentElement, document.body, "a canvas can not hold it");
                fullscreenElement = null;
                document.dispatchEvent(new Event("fullscreenchange"));
                deepEqual(changes, [true, false, true, false], "core.fullscreen.onChange");
            } finally {
                holder.remove();
            }
        });
    });

    // *** DETACH:

    test("detach() removes every listener, frame, timer and the layer; the game gets its keys again", async function () {
        const ui = pauseLayer();
        const core = coreOf(ui);
        const calls = { detach: 0, after: 0, every: 0 };
        core.onDetach(function () { calls.detach++; });
        core.after(30, function () { calls.after++; });
        core.every(10, function () { calls.every++; });
        ui.open("pause");
        ui.detach();
        ui.detach();
        equal(calls.detach, 1, "core.onDetach, once");
        assert(!ui.layer.elem.isConnected, "the layer is gone");
        assert(!adoptedCss().includes("game-ui-focused"), "the CSS of the layer is gone");
        key("x");
        key("Escape");
        equal(gameKeys.down, 2, "the game gets the keys again");
        const nativeFrame = window.requestAnimationFrame;
        let frameCalls = 0;
        let reads = 0;
        window.requestAnimationFrame = function (callback) {
            frameCalls++;
            return nativeFrame.call(window, callback);
        };
        try {
            await withProperty(navigator, "getGamepads", { value: function () { reads++; return []; } }, async function () {
                await frames(3);
            });
        } finally {
            window.requestAnimationFrame = nativeFrame;
        }
        equal(frameCalls, 3, "only the frames of the test: no frame of the layer");
        equal(reads, 0, "no read of the pads");
        await wait(60);
        deepEqual([calls.after, calls.every], [0, 0], "the timers were cleaned");
    });

    // *** EVENTS AND THE CORE:

    test("ui.on(): an unknown event warns; the remover; an error in a listener is a console.error", function () {
        const ui = attachLayer();
        expectWarning(/ui\.on\(\): "pasue" is not an event \(pause\?\)/);
        ui.on("pasue", function () {});
        let opens = 0;
        const remove = ui.on("open", function () { opens++; });
        expectWarning(/the "open" event: the sound is missing/);
        ui.on("open", function () { throw new Error("the sound is missing"); });
        buttonScreen(ui, "menu", ["Play"]);
        ui.open("menu");
        remove();
        ui.close();
        ui.open("menu");
        equal(opens, 1, "the removed listener was called once");
        throws(function () { ui.on("open", "soon"); }, "the listener must be a function");
    });

    test("core.check warns once per name and place, with the name it may be; core.fail, core.value, core.warn", function () {
        const ui = attachLayer();
        const core = coreOf(ui);
        expectWarning(/GameUI: ui\.menu\(\): "titel" is not an option \(title\?\)/);
        expectWarning(/GameUI: ui\.menu\(\): "zzz" is not an option$/);
        expectWarning(/GameUI: ui\.hud: a part is made twice/);
        const given = { titel: "Paused", zzz: 1, items: [] };
        const warnings = countWarnings(function () {
            equal(core.check("ui.menu()", given, ["title", "items", "text"]), given, "returns what it was given");
            core.check("ui.menu()", given, { title: "", items: [], text: "" });
            core.warn("ui.hud", "a part is made twice");
            core.warn("ui.hud", "a part is made twice");
        });
        equal(warnings, 3, "once per name and place");
        throws(function () { core.fail("ui.menu()", "items must be an array, not 5"); }, "^GameUI: ui\\.menu\\(\\): items must be an array, not 5$");
        equal(core.value(function (data) { return data.score * 2; }, { score: 4 }), 8, "a function of data");
        equal(core.value("Play", {}), "Play", "a value");
        expectWarning(/ui\.menu\(\): text: no score/);
        equal(core.value(function () { throw new Error("no score"); }, {}, "ui.menu(): text"), undefined, "an error gives undefined");
        equal(core.call("x", function (a, b) { return a + b; }, 2, 3), 5, "core.call");
    });

    test("core.make checks the params of a component against its Defaults; core.focus and core.focusFirst", function () {
        const ui = attachLayer();
        const core = coreOf(ui);
        expectWarning(/SmartButton\(\): "labelTxt" is not an option \(labelText\?\)/);
        let made = null;
        ui.screen("menu", function () {
            made = core.make(GameUI.kit.SmartButton, GameUI.kit.SmartButtonDefaults, { labelTxt: "Play", labelText: "Go", width: 200, left: 0 });
            core.make(GameUI.kit.SmartButton, GameUI.kit.SmartButtonDefaults, { labelText: "Two", width: 200 });
        });
        ui.open("menu");
        equal(made.labelText, "Go", "it was made");
        equal(core.focus(GameUI.kit.Label({ text: "no item" })), null, "nothing to focus in a label");
        key("ArrowDown");
        equal(core.focusFirst(ui.top().box), made.elem, "core.focusFirst");
        equal(focused(), "Go", "the focus");
        assert(made.elem.classList.contains("game-ui-focused"), "with the ring class");
    });

    test("core.buttonParams: the template of the theme; the main action in the accent, danger in the bad color", function () {
        let ui = attachLayer();
        let core = coreOf(ui);
        const plain = core.buttonParams({ text: "Back", width: 200 });
        equal(plain.styleName, "ozdenDark", "dark: ozdenDark");
        equal(plain.labelText, "Back", "the text");
        equal(plain.style.box.color, ui.theme.button, "a plain button");
        equal(core.buttonParams({ text: "Quit", danger: true }).style.box.color, ui.theme.bad, "danger");
        equal(core.buttonParams({ text: "Quit", style: { label: { fontSize: 18 } } }).style.label.fontSize, 18, "a style key of the caller stays");
        let main = null;
        let presses = 0;
        expectWarning(/the button "Play": no level/);
        GameUI.kit.createIn(ui.hud, function () {
            main = core.make(GameUI.kit.SmartButton, GameUI.kit.SmartButtonDefaults, core.buttonParams({ text: "Play", main: true, left: 20, top: 20, width: 200, onClick: function () {
                presses++;
                throw new Error("no level");
            } }));
        });
        equal(getComputedStyle(main.elem).backgroundColor, ACCENT_RGB, "the main button in the accent");
        click("Play");
        equal(presses, 1, "its onClick ran (its error is a console.error)");
        ui.detach();
        ui = attachLayer({ theme: "light", colors: { accent: "#3366CC" } });
        core = coreOf(ui);
        equal(core.buttonParams({ text: "Play" }).styleName, "ozden", "light: ozden");
        equal(core.buttonParams({ text: "Play", main: true }).style.box.color, "#3366CC", "colors.accent changes the main button");
    });

    test("the CSS is in adopted style sheets (no <style>); a <style nonce> only where they are missing", async function () {
        let ui = attachLayer();
        assert(adoptedCss().includes("game-ui-focused"), "the rules of the layer are adopted");
        equal(document.getElementById("game-ui-css"), null, "no <style> of the layer");
        ui.detach();
        await withProperty(document, "adoptedStyleSheets", { value: undefined, writable: true }, function () {
            ui = attachLayer({ nonce: "n0nce" });
            const style = document.getElementById("game-ui-css");
            assert(style, "the fallback <style>");
            equal(style.nonce, "n0nce", "with the nonce");
            ui.detach();
            equal(document.getElementById("game-ui-css"), null, "removed by detach");
        });
    });

    test("GameUI.extend: the extensions run in their order with (ui, core), after the core is ready", function () {
        const seen = [];
        let isRecording = true;
        GameUI.extend(function (ui, core) { if (isRecording) seen.push(["first", !!ui.layer, typeof core.focus, core.options.width]); });
        GameUI.extend(function (ui) { if (isRecording) seen.push(["second", typeof ui.open]); });
        try {
            attachLayer();
        } finally {
            isRecording = false;
        }
        deepEqual(seen, [["first", true, "function", DESIGN_WIDTH], ["second", "function"]], "the calls");
        throws(function () { GameUI.extend(5); }, "give a function");
    });

})();
