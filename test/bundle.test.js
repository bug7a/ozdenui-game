/* Bismillah */

/*

bundle.test.js - OzdenUI Game v0.1 (what only the bundle does: GameUI.kit, the CSS of the kit, basic.js started once)

Runs on test/index.html (dist/game-ui.js, .min.js and .mjs), not on the page of game-ui-layer.js.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// WHY a function: the test files share the global scope of the page; their own names stay inside
(function () {

    const KIT_NAMES = ["Box", "Label", "Button", "Icon", "Input", "HGroup", "VGroup", "endGroup", "startBox", "endBox",
        "createIn", "Black", "White", "Alpha", "basic", "SmartButton", "SmartButtonDefaults", "Slider", "SliderDefaults",
        "Toggle", "ToggleDefaults"];
    const BOLD = "700";
    const NORMAL = "400";

    const gameCanvas = function () {
        return document.getElementById("game");
    };

    const attachLayer = function () {
        return GameUI.attach(gameCanvas(), { width: 1280, height: 720 });
    };

    test("the bundle: GameUI.bundled, the version of package.json, GameUI.kit", async function () {
        equal(GameUI.bundled, true, "GameUI.bundled");
        const packageInfo = await (await fetch("../package.json", { cache: "no-store" })).json();
        equal(GameUI.version, packageInfo.version, "GameUI.version");
        KIT_NAMES.forEach(function (name) {
            assert(GameUI.kit[name], "GameUI.kit." + name);
        });
        equal(typeof GameUI.kit.Box, "function", "GameUI.kit.Box");
        equal(GameUI.kit.Black(0.5), "rgba(0,0,0,0.5)", "GameUI.kit.Black(0.5)");
        assert(GameUI.kit.basic.isReady, "basic.js was started at the load event");
    });

    // The text of the adopted style sheets (the bundle puts its CSS there, not in a <style>)
    const adoptedCss = function () {
        return Array.from(document.adoptedStyleSheets).map(function (sheet) {
            return Array.from(sheet.cssRules).map(function (rule) { return rule.cssText; }).join("\n");
        }).join("\n");
    };

    test("the CSS of the kit styles only the layer (every selector under .game-ui-root), in adopted style sheets", function () {
        const ui = attachLayer();
        const css = adoptedCss();
        equal(document.querySelectorAll("style").length, document.querySelectorAll("head > style").length, "no <style> in body");
        equal(document.getElementById("game-ui-css"), null, "no <style id=\"game-ui-css\">");
        assert(css.includes(".game-ui-root .basic_box"), "the scoped rules of basic.css are adopted");
        assert(!/(^|[\s,}])body\s*\{/.test(css), "no body rule");
        assert(!css.includes("@font-face"), "no @font-face");
        const outside = document.createElement("div");
        outside.className = "basic_box";
        document.body.appendChild(outside);
        try {
            equal(getComputedStyle(outside).position, "static", "a .basic_box of the page keeps its own position");
            equal(getComputedStyle(outside).pointerEvents, "auto", "and takes the pointer");
        } finally {
            outside.remove();
        }
        let inside = null;
        GameUI.kit.createIn(ui.hud, function () {
            inside = GameUI.kit.Box(10, 10, 100, 50, { color: "transparent" });
        });
        equal(getComputedStyle(inside.elem).position, "absolute", "a Box of the layer is absolute");
        equal(getComputedStyle(inside.elem).pointerEvents, "none", "and lets the pointer through");
        equal(getComputedStyle(ui.layer.elem).pointerEvents, "none", "the layer itself lets the pointer through");
    });

    test("the font of the layer: never opensans (no font file is shipped); bold stays bold", function () {
        const ui = attachLayer();
        let plain = null;
        let bold = null;
        GameUI.kit.createIn(ui.hud, function () {
            plain = GameUI.kit.Label({ left: 10, top: 10, text: "Plain" });
            bold = GameUI.kit.Label({ left: 10, top: 60, text: "Bold", bold: 1 });
        });
        assert(bold.elem.getAttribute("style").includes("opensans-bold"), "basic.js wrote font-family: opensans-bold inline");
        [plain, bold].forEach(function (label) {
            const family = getComputedStyle(label.elem).fontFamily;
            assert(!family.includes("opensans"), "the font of \"" + label.text + "\" is not opensans: " + family);
            assert(family.includes("system-ui"), "it is the font of the layer: " + family);
        });
        equal(getComputedStyle(bold.elem).fontWeight, BOLD, "the bold label");
        equal(getComputedStyle(plain.elem).fontWeight, NORMAL, "the plain label");
        ui.layer.elem.style.setProperty("--game-ui-font", "Georgia, serif");
        assert(getComputedStyle(bold.elem).fontFamily.includes("Georgia"), "--game-ui-font on the layer changes it");
    });

    test("the main box of basic.js lets the clicks of the page through; basic.start() runs once", function () {
        const before = Array.from(document.body.children);
        const ui = attachLayer();
        const boxes = Array.from(document.body.children).filter(function (element) {
            return element !== ui.layer.elem && element.classList.contains("basic_box") && getComputedStyle(element).position === "fixed";
        });
        equal(boxes.length, 1, "one main box of basic.js in body");
        const mainBox = boxes[0];
        assert(mainBox.classList.contains("game-ui-root"), "the main box has the class game-ui-root");
        equal(getComputedStyle(mainBox).pointerEvents, "none", "the main box lets the pointer through");
        GameUI.kit.basic.start();
        GameUI.kit.basic.start();
        const after = Array.from(document.body.children).filter(function (element) {
            return !before.includes(element) && element !== ui.layer.elem;
        });
        deepEqual(after.map(function (element) { return element.className; }), [], "a second basic.start() made nothing");
    });

})();
