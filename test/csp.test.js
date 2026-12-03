/* Bismillah */

/*

csp.test.js - OzdenUI Game v0.1 (the tests of test/csp.html: the bundle under default-src 'self')

Loaded before the bundle: it listens for the violations of the policy first, places the canvas (no inline style on
this page: CSSOM is allowed), registers the tests and starts them (runTests waits for the "load" event, after the
bundle).

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-game/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// WHY a function: the test files share the global scope of the page; their own names stay inside
(function () {

    const ACCENT_RGB = "rgb(241, 199, 74)";
    const violations = [];

    document.addEventListener("securitypolicyviolation", function (event) {
        violations.push(event.violatedDirective + " " + (event.blockedURI || "inline") + " (" + (event.sourceFile || "") + ":" + event.lineNumber + ")");
    });

    const gameCanvas = function () {
        return document.getElementById("game");
    };

    gameCanvas().style.cssText = "position: absolute; left: 40px; top: 30px; width: 960px; height: 540px; background: #1B2330;";

    test("the bundle styles its layer under default-src 'self': adopted sheets, no <style>", function () {
        const ui = GameUI.attach(gameCanvas(), { width: 1280, height: 720 });
        equal(document.querySelectorAll("style").length, 0, "no <style> element");
        assert(document.adoptedStyleSheets.length >= 2, "the sheets of the kit and of the layer are adopted");
        equal(getComputedStyle(ui.layer.elem).position, "fixed", "the layer is fixed");
        equal(getComputedStyle(ui.layer.elem).pointerEvents, "none", "and lets the pointer through");
        let box = null;
        GameUI.kit.createIn(ui.hud, function () {
            box = GameUI.kit.Box(10, 10, 100, 50, { color: "transparent" });
        });
        equal(getComputedStyle(box.elem).position, "absolute", "a Box of the layer is absolute (basic.css of the kit)");
        equal(getComputedStyle(ui.layer.elem).userSelect, "none", "the root CSS of the layer");
    });

    test("the layer works under the policy: keys, the focus ring, a press, Escape, a click through to the canvas", async function () {
        const ui = GameUI.attach(gameCanvas(), { width: 1280, height: 720 });
        let plays = 0;
        ui.screen("menu", function () {
            GameUI.kit.SmartButton({ width: 300, styleName: "ozdenDark", labelText: "Play", onClick: function () { plays++; } });
            GameUI.kit.SmartButton({ width: 300, styleName: "ozdenDark", labelText: "Quit" });
        });
        ui.open("menu");
        equal(focused(), "Play", "the focus is in the screen");
        key("ArrowDown");
        equal(focused(), "Quit", "down");
        const style = getComputedStyle(document.activeElement);
        equal(style.outlineStyle + " " + style.outlineWidth + " " + style.outlineColor, "solid 3px " + ACCENT_RGB, "the ring of the layer");
        key("ArrowUp");
        await wait(GameUI.PRESS_GUARD_MS + 30);
        key("Enter");
        equal(plays, 1, "Enter pressed Play");
        key("Escape");
        assert(!ui.isOpen(), "Escape closed the screen");
        const rect = gameCanvas().getBoundingClientRect();
        click({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
        equal(gameCanvas().hits.click, 1, "a click on an empty place reached the canvas");
        equal(gameKeys.down, 0, "the game got no key while the menu was open");
    });

    test("no violation of the policy (the bundle, the layer, the kit)", function () {
        deepEqual(violations, [], "the violations");
    });

    runTests();

})();
